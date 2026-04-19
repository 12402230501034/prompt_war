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
      const zone = data as any;
      const capacity = Number(zone.capacity) || 12000;
      const currentOccupancy = Number(zone.currentOccupancy) || 0;

      // Random walk: shift occupancy by -1% to +1% of capacity
      const maxShift = Math.max(1, Math.floor(capacity * 0.01));
      const shift = Math.floor(Math.random() * (maxShift * 2 + 1)) - maxShift;
      const newOccupancy = Math.max(0, Math.min(capacity, currentOccupancy + shift));

      const status = deriveStatus(newOccupancy, capacity);
      const waitTimeMinutes = estimateWaitTime(newOccupancy, capacity, zone.type || 'waypoint');

      // Coordinate jitter with safety defaults
      const coords = zone.coordinates || { lat: 23.09, lng: 72.59 };
      const latJitter = (Math.random() - 0.5) * 0.00004; 
      const lngJitter = (Math.random() - 0.5) * 0.00004;
      const newLat = (Number(coords.lat) || 23.09) + latJitter;
      const newLng = (Number(coords.lng) || 72.59) + lngJitter;

      updates[`zones/${id}/currentOccupancy`] = newOccupancy;
      updates[`zones/${id}/status`] = status;
      updates[`zones/${id}/waitTimeMinutes`] = waitTimeMinutes;
      updates[`zones/${id}/coordinates/lat`] = newLat;
      updates[`zones/${id}/coordinates/lng`] = newLng;
      updates[`zones/${id}/lastUpdated`] = Date.now();
      updates[`zones/${id}/updatedBy`] = 'simulation';

      results.push({ id, name: zone.name || id, occupancy: newOccupancy, status });
    }

    await db.ref().update(updates);
    res.json({ updated: results.length, zones: results });
  } catch (error) {
    logError('Simulation tick error', error);
    res.status(500).json({ error: 'Simulation tick failed' });
  }
});

/**
 * POST /api/simulate/init
 * Resets the stadium environment by clearing old alerts, complaints, and re-seeding the zones.
 */
router.post('/init', async (_req: Request, res: Response): Promise<void> => {
  console.log('[SIMULATE] /init request received');
  try {
    // 1. Clear transactional data
    console.log('[SIMULATE] Clearing old data...');
    await db.ref('alerts').remove();
    await db.ref('complaints').remove();
    await db.ref('tickets').remove();
    await db.ref('notifications').remove();

    // 2. Re-seed base stadium zones (Ahmedabad - Narendra Modi Stadium)
    console.log('[SIMULATE] Seeding zones...');
    const initialZones = {
      'zone-north-entry': { name: 'North West Entry (Gate 1)', type: 'gate', capacity: 12000, currentOccupancy: 3200, coordinates: { lat: 23.0927, lng: 72.5955 }, adjacentZones: ['wp-north-concourse', 'wp-west-concourse'] },
      'zone-south-entry': { name: 'South East Entry (Gate 2)', type: 'gate', capacity: 15000, currentOccupancy: 8100, coordinates: { lat: 23.0898, lng: 72.5992 }, adjacentZones: ['wp-south-concourse', 'wp-east-concourse'] },
      'zone-east-food': { name: 'East Stand Food Court', type: 'food', capacity: 5000, currentOccupancy: 1500, coordinates: { lat: 23.0915, lng: 72.6000 }, adjacentZones: ['wp-east-concourse'] },
      'zone-west-food': { name: 'West Stand Food Court', type: 'food', capacity: 4500, currentOccupancy: 3600, coordinates: { lat: 23.0912, lng: 72.5945 }, adjacentZones: ['wp-west-concourse'] },
      'zone-north-restroom': { name: 'North Pavilion Restrooms', type: 'restroom', capacity: 2000, currentOccupancy: 400, coordinates: { lat: 23.0930, lng: 72.5975 }, adjacentZones: ['wp-north-concourse'] },
      'zone-south-restroom': { name: 'South Pavilion Restrooms', type: 'restroom', capacity: 2200, currentOccupancy: 1800, coordinates: { lat: 23.0895, lng: 72.5975 }, adjacentZones: ['wp-south-concourse'] },
      'wp-north-concourse': { name: 'North Walkway WP', type: 'waypoint', capacity: 100000, currentOccupancy: 10, coordinates: { lat: 23.0922, lng: 72.5975 }, adjacentZones: ['zone-north-entry', 'zone-north-restroom', 'wp-east-concourse', 'wp-west-concourse'] },
      'wp-south-concourse': { name: 'South Walkway WP', type: 'waypoint', capacity: 100000, currentOccupancy: 20, coordinates: { lat: 23.0903, lng: 72.5975 }, adjacentZones: ['zone-south-entry', 'zone-south-restroom', 'wp-east-concourse', 'wp-west-concourse'] },
      'wp-east-concourse': { name: 'East Perimeter Path', type: 'waypoint', capacity: 100000, currentOccupancy: 50, coordinates: { lat: 23.0913, lng: 72.5992 }, adjacentZones: ['zone-south-entry', 'zone-east-food', 'wp-north-concourse', 'wp-south-concourse'] },
      'wp-west-concourse': { name: 'West Perimeter Path', type: 'waypoint', capacity: 100000, currentOccupancy: 40, coordinates: { lat: 23.0913, lng: 72.5956 }, adjacentZones: ['zone-north-entry', 'zone-west-food', 'wp-north-concourse', 'wp-south-concourse'] },
    };

    const zoneUpdates: Record<string, unknown> = {};
    for (const [id, z] of Object.entries(initialZones)) {
      zoneUpdates[`zones/${id}`] = {
        ...z,
        status: deriveStatus(z.currentOccupancy, z.capacity),
        waitTimeMinutes: Math.round(Math.random() * 5),
        lastUpdated: Date.now(),
        updatedBy: 'simulation-init'
      };
    }
    await db.ref().update(zoneUpdates);

    // 3. Seed demo tickets for the dashboard (1234, 5678, 9012, 3456)
    console.log('[SIMULATE] Seeding tickets...');
    const demoTickets: Record<string, unknown> = {
      '1234': { id: '1234', holderName: 'Prince Tagadiya', seatSection: 'L-1', seatRow: '12', seatNumber: '42', gate: 'Gate 1 – North' },
      '5678': { id: '5678', holderName: 'Demo Guest', seatSection: 'K-2', seatRow: '08', seatNumber: '11', gate: 'Gate 2 – South' },
      '9012': { id: '9012', holderName: 'VIP Supporter', seatSection: 'VIP-A', seatRow: '01', seatNumber: '05', gate: 'Gate 1 – North' },
      '3456': { id: '3456', holderName: 'Staff Member', seatSection: 'S-4', seatRow: '20', seatNumber: '88', gate: 'Gate 3 – East' },
    };

    const ticketUpdates: Record<string, unknown> = {};
    for (const [id, t] of Object.entries(demoTickets)) {
      ticketUpdates[`tickets/${id}`] = { ...t, createdAt: Date.now() };
    }
    await db.ref().update(ticketUpdates);

    console.log('[SIMULATE] /init success');
    res.json({ message: 'Simulation environment initialized successfully with demo tickets.' });
  } catch (error) {
    console.error('[SIMULATE] /init failure:', error);
    logError('Simulation init error', error);
    res.status(500).json({ error: 'Failed to initialize simulation.' });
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
