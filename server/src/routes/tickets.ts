import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { db } from '../services/firebase-admin';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validation';
import { logError } from '../services/logger';
import { GoogleGenerativeAI } from '@google/generative-ai';

const router = Router();

const ROLES = ['ambulance', 'police', 'volunteer'] as const;
type ResponderRole = typeof ROLES[number];

const HARDCODED_TICKETS: Record<string, any> = {
  'CS101': { id: 'CS101', holderName: 'Prince Tagadiya', seatSection: 'L-1', seatRow: '12', seatNumber: '42', gate: 'Gate 1 – North' },
  'CS102': { id: 'CS102', holderName: 'Demo Guest', seatSection: 'K-2', seatRow: '08', seatNumber: '11', gate: 'Gate 2 – South' },
  'CS103': { id: 'CS103', holderName: 'VIP Supporter', seatSection: 'VIP-A', seatRow: '01', seatNumber: '05', gate: 'Gate 1 – North' },
  'CS104': { id: 'CS104', holderName: 'Staff Member', seatSection: 'S-4', seatRow: '20', seatNumber: '88', gate: 'Gate 3 – East' },
};

const complaintSchema = z.object({
  ticketId: z.string().regex(/^[A-Z0-9]{4,5}$/i, 'Ticket must be 4-5 alphanumeric characters'),
  message: z.string().min(5).max(1000),
  category: z.enum(['medical', 'security', 'lost', 'facilities', 'other']).optional(),
});

const bulkTicketSchema = z.object({
  tickets: z.array(z.object({
    id: z.string().min(4).max(5),
    seatSection: z.string().min(1),
    seatRow: z.string().min(1),
    seatNumber: z.string().min(1),
    holderName: z.string().min(1),
    gate: z.string().min(1),
  })).min(1).max(50),
});

/** GET /api/tickets/:id — validate a ticket and return seat info */
router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const id = req.params.id.toUpperCase();
    
    // Check hardcoded first
    if (HARDCODED_TICKETS[id]) {
      res.json(HARDCODED_TICKETS[id]);
      return;
    }

    if (!/^[A-Z0-9]{4,5}$/.test(id)) {
      res.status(400).json({ error: 'Ticket ID must be 4-5 alphanumeric characters' });
      return;
    }
    const snap = await db.ref(`tickets/${id}`).once('value');
    if (!snap.exists()) {
      res.status(404).json({ error: 'Ticket not found. Please check your ticket code.' });
      return;
    }
    res.json({ id, ...snap.val() });
  } catch (err) {
    logError('Ticket lookup error', err);
    res.status(500).json({ error: 'Failed to validate ticket' });
  }
});

/** POST /api/tickets/bulk — seed mock tickets (staff only) */
router.post('/bulk', requireAuth, validate(bulkTicketSchema), async (req: Request, res: Response): Promise<void> => {
  try {
    const { tickets } = req.body as { tickets: Array<{ id: string; seatSection: string; seatRow: string; seatNumber: string; holderName: string; gate: string }> };
    const updates: Record<string, unknown> = {};
    for (const t of tickets) {
      updates[`tickets/${t.id}`] = {
        seatSection: t.seatSection,
        seatRow: t.seatRow,
        seatNumber: t.seatNumber,
        holderName: t.holderName,
        gate: t.gate,
        createdAt: Date.now(),
      };
    }
    await db.ref().update(updates);
    res.status(201).json({ seeded: tickets.length });
  } catch (err) {
    logError('Bulk ticket seed error', err);
    res.status(500).json({ error: 'Failed to seed tickets' });
  }
});

/** POST /api/tickets/complaint — submit attendee complaint with AI triage */
router.post('/complaint', validate(complaintSchema), async (req: Request, res: Response): Promise<void> => {
  try {
    const { ticketId, message, category } = req.body as { ticketId: string; message: string; category?: string };

    // Validate ticket exists
    const ticketSnap = await db.ref(`tickets/${ticketId}`).once('value');
    if (!ticketSnap.exists()) {
      res.status(404).json({ error: 'Ticket not found' });
      return;
    }
    const ticket = ticketSnap.val() as { seatSection: string; seatRow: string; seatNumber: string; gate: string };

    // AI triage to decide which responders to notify
    let assignedRoles: ResponderRole[] = ['volunteer'];
    let triageSummary = 'Assigned to volunteer for general assistance.';

    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      try {
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
        const prompt = `You are a crowd management triage system for Narendra Modi Stadium, Ahmedabad.
A stadium attendee submitted this complaint: "${message}"
Category hint: ${category ?? 'not specified'}
Seat: Section ${ticket.seatSection}, Row ${ticket.seatRow}, Seat ${ticket.seatNumber}, Gate ${ticket.gate}

Decide which response teams to notify. Respond ONLY with a valid JSON object:
{
  "roles": ["ambulance"|"police"|"volunteer"],
  "summary": "one sentence explanation"
}
Rules: use multiple roles if needed (e.g. medical+police), "volunteer" for lost items/facilities.`;

        const result = await model.generateContent(prompt);
        const text = result.response.text().trim();
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]) as { roles: string[]; summary: string };
          assignedRoles = (parsed.roles as string[]).filter((r): r is ResponderRole => ROLES.includes(r as ResponderRole));
          if (assignedRoles.length === 0) assignedRoles = ['volunteer'];
          triageSummary = parsed.summary ?? triageSummary;
        }
      } catch {
        // Fallback: keyword-based triage
        const lower = message.toLowerCase();
        if (lower.includes('medical') || lower.includes('hurt') || lower.includes('ambulance') || lower.includes('faint')) {
          assignedRoles = ['ambulance'];
        } else if (lower.includes('fight') || lower.includes('security') || lower.includes('police') || lower.includes('theft')) {
          assignedRoles = ['police'];
        } else if (lower.includes('medical') && (lower.includes('fight') || lower.includes('assault'))) {
          assignedRoles = ['ambulance', 'police'];
        }
      }
    }

    const complaintRef = db.ref('complaints').push();
    const complaintData = {
      ticketId,
      message,
      category: category ?? 'other',
      seatSection: ticket.seatSection,
      seatRow: ticket.seatRow,
      seatNumber: ticket.seatNumber,
      gate: ticket.gate,
      assignedRoles,
      triageSummary,
      status: 'open',
      createdAt: Date.now(),
    };
    await complaintRef.set(complaintData);

    // Write notifications for each assigned role
    const notifBase = {
      complaintId: complaintRef.key,
      ticketId,
      message,
      seatSection: ticket.seatSection,
      seatRow: ticket.seatRow,
      seatNumber: ticket.seatNumber,
      gate: ticket.gate,
      triageSummary,
      createdAt: Date.now(),
      read: false,
    };
    for (const role of assignedRoles) {
      await db.ref(`notifications/${role}`).push(notifBase);
    }

    res.status(201).json({
      complaintId: complaintRef.key,
      assignedRoles,
      triageSummary,
    });
  } catch (err) {
    logError('Complaint submission error', err);
    res.status(500).json({ error: 'Failed to submit complaint' });
  }
});

/** GET /api/tickets/complaints/all — admin: all complaints */
router.get('/complaints/all', requireAuth, async (_req: Request, res: Response): Promise<void> => {
  try {
    const snap = await db.ref('complaints').once('value');
    const data = snap.val() as Record<string, object> | null;
    if (!data) { res.json([]); return; }
    const list = Object.entries(data)
      .map(([id, val]) => ({ id, ...(val as object) }))
      .sort((a: any, b: any) => b.createdAt - a.createdAt);
    res.json(list);
  } catch (err) {
    logError('Fetch complaints error', err);
    res.status(500).json({ error: 'Failed to fetch complaints' });
  }
});

/** GET /api/tickets/notifications/:role — role-based notification feed */
router.get('/notifications/:role', requireAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const { role } = req.params;
    if (!ROLES.includes(role as ResponderRole)) {
      res.status(400).json({ error: 'Invalid role' });
      return;
    }
    const snap = await db.ref(`notifications/${role}`).once('value');
    const data = snap.val() as Record<string, object> | null;
    if (!data) { res.json([]); return; }
    const list = Object.entries(data)
      .map(([id, val]) => ({ id, ...(val as object) }))
      .sort((a: any, b: any) => b.createdAt - a.createdAt);
    res.json(list);
  } catch (err) {
    logError('Fetch notifications error', err);
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

export default router;
