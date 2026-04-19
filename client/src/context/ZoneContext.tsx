import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import { ref, onValue } from 'firebase/database';
import { firebaseDb, useMockMode } from '../services/firebase';
import type { Zone } from '../types';

interface ZoneContextValue {
  zones: Zone[];
  loading: boolean;
  error: string | null;
  isSimulating: boolean;
  getZoneById: (id: string) => Zone | undefined;
}

const ZoneContext = createContext<ZoneContextValue | null>(null);

const MOCK_INITIAL_ZONES: Zone[] = [
  { id: 'gate_a', name: 'Gate A Entrance', type: 'entry', capacity: 2000, currentOccupancy: 850, status: 'moderate', waitTimeMinutes: 12, coordinates: { lat: 18.9388, lng: 72.8252 }, lastUpdated: Date.now(), updatedBy: 'system', adjacentZones: [] },
  { id: 'gate_b', name: 'Gate B Entrance', type: 'entry', capacity: 2000, currentOccupancy: 1800, status: 'critical', waitTimeMinutes: 45, coordinates: { lat: 18.9385, lng: 72.8250 }, lastUpdated: Date.now(), updatedBy: 'system', adjacentZones: [] },
];

/**
 * Tactical Zone Provider
 * Persistent simulation state via localStorage + Firebase real-time sync.
 */
export function ZoneProvider({ children }: { children: React.ReactNode }) {
  const [zones, setZones] = useState<Zone[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Initialize from localStorage for instant persistence
  const [isSimulating, setIsSimulating] = useState(() => {
    return localStorage.getItem('crowdshield_sim_active') === 'true';
  });

  useEffect(() => {
    if (useMockMode) {
      setZones(MOCK_INITIAL_ZONES);
      setLoading(false);
      return;
    }

    if (!firebaseDb) {
      setError('Firebase Realtime Database is not initialized.');
      setLoading(false);
      return;
    }

    const zonesRef = ref(firebaseDb, 'zones');
    const simRef = ref(firebaseDb, 'simulation/active');

    const unsubZones = onValue(zonesRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        setZones(Object.entries(data).map(([id, val]) => ({ id, ...(val as any) })));
      }
      setLoading(false);
    });

    const unsubSim = onValue(simRef, (snapshot) => {
      const active = !!snapshot.val();
      setIsSimulating(active);
      // Sync to localStorage
      localStorage.setItem('crowdshield_sim_active', String(active));
    });

    return () => {
      unsubZones();
      unsubSim();
    };
  }, []);

  const getZoneById = useMemo(() => {
    const zoneMap = new Map(zones.map(z => [z.id, z]));
    return (id: string) => zoneMap.get(id);
  }, [zones]);

  const value = useMemo(() => ({
    zones,
    loading,
    error,
    isSimulating,
    getZoneById,
  }), [zones, loading, error, isSimulating, getZoneById]);

  return (
    <ZoneContext.Provider value={value}>
      {children}
    </ZoneContext.Provider>
  );
}

export function useZones(): ZoneContextValue {
  const context = useContext(ZoneContext);
  if (!context) throw new Error('useZones must be used within a ZoneProvider');
  return context;
}
