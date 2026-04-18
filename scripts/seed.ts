/**
 * CrowdShield Seed Script — Narendra Modi Stadium
 * Populates Firebase Realtime Database with 6 realistic zones for
 * Narendra Modi Stadium, Ahmedabad.
 */

import * as admin from 'firebase-admin';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const base64SA = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
const dbURL = process.env.FIREBASE_DATABASE_URL;

if (!base64SA || !dbURL) {
  console.error('❌ Missing env vars.');
  process.exit(1);
}

const serviceAccount = JSON.parse(Buffer.from(base64SA, 'base64').toString('utf-8'));

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: dbURL,
});

const db = admin.database();

/**
 * Narendra Modi Stadium zone layout (Approximate)
 */

interface ZoneData {
  name: string;
  type: string;
  capacity: number;
  currentOccupancy: number;
  coordinates: { lat: number; lng: number };
  adjacentZones: string[];
}

const zones: Record<string, ZoneData> = {
  'zone-north-entry': {
    name: 'North Entry (Gate 1)',
    type: 'gate',
    capacity: 12000,
    currentOccupancy: 4800,
    coordinates: { lat: 23.0927, lng: 72.5955 },
    adjacentZones: ['zone-west-concession', 'zone-north-restroom'],
  },
  'zone-south-entry': {
    name: 'South Entry (Gate 2)',
    type: 'gate',
    capacity: 15000,
    currentOccupancy: 11250,
    coordinates: { lat: 23.0898, lng: 72.5992 },
    adjacentZones: ['zone-east-concession', 'zone-south-restroom'],
  },
  'zone-east-concession': {
    name: 'East Stand Food Court',
    type: 'food',
    capacity: 5000,
    currentOccupancy: 3000,
    coordinates: { lat: 23.0915, lng: 72.6000 },
    adjacentZones: ['zone-south-entry', 'zone-south-restroom'],
  },
  'zone-west-concession': {
    name: 'West Stand Food Court',
    type: 'food',
    capacity: 4500,
    currentOccupancy: 3825,
    coordinates: { lat: 23.0912, lng: 72.5945 },
    adjacentZones: ['zone-north-entry', 'zone-north-restroom'],
  },
  'zone-north-restroom': {
    name: 'North Pavilion Restrooms',
    type: 'restroom',
    capacity: 2000,
    currentOccupancy: 1000,
    coordinates: { lat: 23.0930, lng: 72.5975 },
    adjacentZones: ['zone-north-entry', 'zone-west-concession'],
  },
  'zone-south-restroom': {
    name: 'South Pavilion Restrooms',
    type: 'restroom',
    capacity: 2200,
    currentOccupancy: 1980,
    coordinates: { lat: 23.0895, lng: 72.5975 },
    adjacentZones: ['zone-south-entry', 'zone-east-concession'],
  },
};

function deriveStatus(occ: number, cap: number): string {
  const ratio = occ / cap;
  if (ratio < 0.4) return 'clear';
  if (ratio < 0.65) return 'moderate';
  if (ratio < 0.85) return 'crowded';
  return 'critical';
}

function estimateWait(occ: number, cap: number, type: string): number {
  const baseWaits: Record<string, number> = { gate: 8, food: 12, restroom: 5 };
  const ratio = Math.min(occ / cap, 1);
  return Math.round((baseWaits[type] ?? 5) * Math.pow(ratio, 1.5));
}

async function seed() {
  console.log('🏟️  Seeding Narendra Modi Stadium zones...\n');
  const updates: Record<string, unknown> = {};
  const now = Date.now();

  for (const [id, zone] of Object.entries(zones)) {
    const status = deriveStatus(zone.currentOccupancy, zone.capacity);
    updates[`zones/${id}`] = {
      ...zone,
      status,
      waitTimeMinutes: estimateWait(zone.currentOccupancy, zone.capacity, zone.type),
      lastUpdated: now,
      updatedBy: 'seed-script',
    };
    console.log(`  ${zone.name} -> ${status}`);
  }

  const alertId = 'alert-seed-1';
  updates[`alerts/${alertId}`] = {
    zoneId: 'zone-south-restroom',
    type: 'overcrowding',
    severity: 'high',
    description: 'South Pavilion restrooms at 90% capacity. Slow turnover reported.',
    status: 'active',
    createdBy: 'seed-script',
    createdAt: now,
  };

  await db.ref().update(updates);
  console.log('\n✅ Seed complete! Coordinates moved to Ahmedabad.');
  process.exit(0);
}

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
