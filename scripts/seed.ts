/**
 * CrowdShield Seed Script — Narendra Modi Stadium (Tactical Graph)
 * Defines a realistic walking graph around the stadium walkways.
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
 * Realistic Tactical Graph for Narendra Modi Stadium
 * We add waypoints (wp-) to force navigation around the bowl rather than through it.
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
  // --- Main Destinations ---
  'zone-north-entry': {
    name: 'North West Entry (Gate 1)',
    type: 'gate',
    capacity: 12000,
    currentOccupancy: 3200,
    coordinates: { lat: 23.0927, lng: 72.5955 },
    adjacentZones: ['wp-north-concourse', 'wp-west-concourse'],
  },
  'zone-south-entry': {
    name: 'South East Entry (Gate 2)',
    type: 'gate',
    capacity: 15000,
    currentOccupancy: 8100,
    coordinates: { lat: 23.0898, lng: 72.5992 },
    adjacentZones: ['wp-south-concourse', 'wp-east-concourse'],
  },
  'zone-east-food': {
    name: 'East Stand Food Court',
    type: 'food',
    capacity: 5000,
    currentOccupancy: 1500,
    coordinates: { lat: 23.0915, lng: 72.6000 },
    adjacentZones: ['wp-east-concourse'],
  },
  'zone-west-food': {
    name: 'West Stand Food Court',
    type: 'food',
    capacity: 4500,
    currentOccupancy: 3600,
    coordinates: { lat: 23.0912, lng: 72.5945 },
    adjacentZones: ['wp-west-concourse'],
  },
  'zone-north-restroom': {
    name: 'North Pavilion Restrooms',
    type: 'restroom',
    capacity: 2000,
    currentOccupancy: 400,
    coordinates: { lat: 23.0930, lng: 72.5975 },
    adjacentZones: ['wp-north-concourse'],
  },
  'zone-south-restroom': {
    name: 'South Pavilion Restrooms',
    type: 'restroom',
    capacity: 2200,
    currentOccupancy: 1800,
    coordinates: { lat: 23.0895, lng: 72.5975 },
    adjacentZones: ['wp-south-concourse'],
  },

  // --- Tactical Waypoints (Walking Paths) ---
  'wp-north-concourse': {
    name: 'North Walkway WP',
    type: 'waypoint',
    capacity: 100000, // Effectively infinite for routing
    currentOccupancy: 10,
    coordinates: { lat: 23.0922, lng: 72.5975 },
    adjacentZones: ['zone-north-entry', 'zone-north-restroom', 'wp-east-concourse', 'wp-west-concourse'],
  },
  'wp-south-concourse': {
    name: 'South Walkway WP',
    type: 'waypoint',
    capacity: 100000,
    currentOccupancy: 20,
    coordinates: { lat: 23.0903, lng: 72.5975 },
    adjacentZones: ['zone-south-entry', 'zone-south-restroom', 'wp-east-concourse', 'wp-west-concourse'],
  },
  'wp-east-concourse': {
    name: 'East Perimeter Path',
    type: 'waypoint',
    capacity: 100000,
    currentOccupancy: 50,
    coordinates: { lat: 23.0913, lng: 72.5992 },
    adjacentZones: ['zone-south-entry', 'zone-east-food', 'wp-north-concourse', 'wp-south-concourse'],
  },
  'wp-west-concourse': {
    name: 'West Perimeter Path',
    type: 'waypoint',
    capacity: 100000,
    currentOccupancy: 40,
    coordinates: { lat: 23.0913, lng: 72.5956 },
    adjacentZones: ['zone-north-entry', 'zone-west-food', 'wp-north-concourse', 'wp-south-concourse'],
  },
};

function deriveStatus(occ: number, cap: number): string {
  const ratio = occ / cap;
  if (ratio < 0.4) return 'clear';
  if (ratio < 0.65) return 'moderate';
  if (ratio < 0.85) return 'crowded';
  return 'critical';
}

async function seed() {
  console.log('🏟️  Seeding Tactical Graph (Ahmedabad)...\n');
  const updates: Record<string, unknown> = {};
  const now = Date.now();

  for (const [id, zone] of Object.entries(zones)) {
    const status = deriveStatus(zone.currentOccupancy, zone.capacity);
    updates[`zones/${id}`] = {
      ...zone,
      status,
      waitTimeMinutes: Math.round(Math.random() * 5),
      lastUpdated: now,
      updatedBy: 'tactical-seed',
    };
    console.log(`  Added: ${zone.name}`);
  }

  await db.ref().update(updates);
  console.log('\n✅ Tactical Graph seeded! Navigation will now follow perimeter walkways.');
  process.exit(0);
}

seed().catch(err => { console.error(err); process.exit(1); });
