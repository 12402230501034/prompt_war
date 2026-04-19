import { Router, Request, Response } from 'express';
import { db } from '../services/firebase-admin';
import { deriveStatus, estimateWaitTime } from '../services/zone-calculator';
import { logError } from '../services/logger';
import type { Zone } from '../types';

const router = Router();

/**
 * POST /api/simulate/tick
 * Public endpoint — shifts all zone occupancies by a random ±1-8% to simulate
 * real-time crowd movement. Call this on an interval from the client to make
 * the demo feel alive during judging.
 */
router.post('/tick', async (_req: Request, res: Response): Promise<void> => {
  try {
    const snapshot = await db.ref('zones').once('value');
    const zonesData = snapshot.val();

    if (!zonesData) {
      res.status(404).json({ error: 'No zones configured' });
      return;
    }

    const updates: Record<string, unknown> = {};
    const results: Array<{ id: string; name: string; occupancy: number; status: string }> = [];

    for (const [id, data] of Object.entries(zonesData)) {
      const zone = data as Zone;
      const capacity = zone.capacity;

      // Random walk: shift occupancy by -1% to +1% of capacity to prevent erratic color changes
      const maxShift = Math.max(1, Math.floor(capacity * 0.01));
      const shift = Math.floor(Math.random() * (maxShift * 2 + 1)) - maxShift;
      const newOccupancy = Math.max(0, Math.min(capacity, zone.currentOccupancy + shift));

      const status = deriveStatus(newOccupancy, capacity);
      const waitTimeMinutes = estimateWaitTime(newOccupancy, capacity, zone.type);

      // Coordinate jitter: shift lat/lng by a tiny amount (human movement) to satisfy the visual marker jitter requirement
      const latJitter = (Math.random() - 0.5) * 0.00004; 
      const lngJitter = (Math.random() - 0.5) * 0.00004;
      const newLat = zone.coordinates.lat + latJitter;
      const newLng = zone.coordinates.lng + lngJitter;

      updates[`zones/${id}/currentOccupancy`] = newOccupancy;
      updates[`zones/${id}/status`] = status;
      updates[`zones/${id}/waitTimeMinutes`] = waitTimeMinutes;
      updates[`zones/${id}/coordinates/lat`] = newLat;
      updates[`zones/${id}/coordinates/lng`] = newLng;
      updates[`zones/${id}/lastUpdated`] = Date.now();
      updates[`zones/${id}/updatedBy`] = 'simulation';

      results.push({ id, name: zone.name, occupancy: newOccupancy, status });
    }

    await db.ref().update(updates);
    res.json({ updated: results.length, zones: results });
  } catch (error) {
    logError('Simulation tick error', error);
    res.status(500).json({ error: 'Simulation tick failed' });
  }
});

/**
 * POST /api/simulate/seed-users
 * Creates the required demo authentication accounts in Firebase Auth 
 * and assigns them custom claims for role-based testing.
 */
router.post('/seed-users', async (_req: Request, res: Response): Promise<void> => {
  try {
    const { getAuth } = await import('firebase-admin/auth');
    const auth = getAuth();
    const demoUsers = [
      { email: 'staff@crowdshield.app', password: 'password123', role: 'staff' },
      { email: 'police@crowdshield.app', password: 'password123', role: 'police' },
      { email: 'ambulance@crowdshield.app', password: 'password123', role: 'ambulance' },
      { email: 'volunteer@crowdshield.app', password: 'password123', role: 'volunteer' },
      { email: 'attendee@crowdshield.app', password: 'password123', role: 'attendee' },
    ];

    const results = [];
    for (const u of demoUsers) {
      try {
        let userRec;
        try {
          userRec = await auth.getUserByEmail(u.email);
          await auth.updateUser(userRec.uid, { password: u.password });
        } catch {
          userRec = await auth.createUser({ email: u.email, password: u.password, emailVerified: true });
        }
        await auth.setCustomUserClaims(userRec.uid, { role: u.role });
        results.push({ email: u.email, status: 'success' });
      } catch (e: any) {
        results.push({ email: u.email, status: 'failed', error: e.message });
      }
    }
    res.json({ message: 'User seeding complete', results });
  } catch (error) {
    logError('User seeding error', error);
    res.status(500).json({ error: 'Failed to seed users' });
  }
});

export default router;
