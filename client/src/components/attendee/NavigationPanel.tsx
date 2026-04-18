import { useState, useMemo, useEffect, useRef, useCallback, type FormEvent } from 'react';
import { useZones } from '../../context/ZoneContext';
import { navigateZones } from '../../services/api';
import StatusBadge from '../shared/StatusBadge';
import LoadingSpinner from '../shared/LoadingSpinner';
import { ZONE_TYPE_LABELS } from '../../utils/status';
import { formatWaitTime } from '../../utils/formatters';
import { loadGoogleMaps } from '../../utils/loadGoogleMaps';
import type { NavigationResult } from '../../types';

const STADIUM_CENTER = { lat: 23.0914, lng: 72.5972 };

const STATUS_COLORS: Record<string, string> = {
  clear: '#1E8E3E',
  moderate: '#F9AB00',
  crowded: '#E8710A',
  critical: '#D93025',
};

/**
 * CrowdShield — Tactical Navigation
 * Refactored to reuse marker instances for flicker-free routing.
 */
export default function NavigationPanel() {
  const { zones, loading: zonesLoading } = useZones();
  const [startZone, setStartZone] = useState('');
  const [endZone, setEndZone] = useState('');
  const [result, setResult] = useState<NavigationResult | null>(null);
  const [navLoading, setNavLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mapsReady, setMapsReady] = useState(!!window.google?.maps);

  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<Map<number, google.maps.Marker>>(new Map());
  const polylineRef = useRef<google.maps.Polyline | null>(null);

  const sortedZones = useMemo(() =>
    [...zones].sort((a, b) => a.name.localeCompare(b.name)),
    [zones]
  );

  const zoneMap = useMemo(() => {
    const m = new Map<string, { lat: number; lng: number; status: string; name: string }>();
    zones.forEach(z => m.set(z.id, { lat: z.coordinates.lat, lng: z.coordinates.lng, status: z.status, name: z.name }));
    return m;
  }, [zones]);

  useEffect(() => {
    if (mapsReady) return;
    loadGoogleMaps().then(() => setMapsReady(true)).catch(() => {});
  }, [mapsReady]);

  const initMap = useCallback(() => {
    if (!mapRef.current || mapInstanceRef.current || !window.google?.maps) return;
    mapInstanceRef.current = new google.maps.Map(mapRef.current, {
      center: STADIUM_CENTER,
      zoom: 17,
      mapTypeId: 'satellite',
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false,
      zoomControl: true,
      tilt: 45
    });
  }, []);

  useEffect(() => {
    if (mapsReady && !mapInstanceRef.current) initMap();
  }, [mapsReady, initMap]);

  // Sync route visualization
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    if (!result || result.path.length === 0) {
      markersRef.current.forEach(m => m.setMap(null));
      markersRef.current.clear();
      if (polylineRef.current) { polylineRef.current.setMap(null); polylineRef.current = null; }
      return;
    }

    const pathCoords: google.maps.LatLngLiteral[] = [];
    const activeMarkers = markersRef.current;

    // Remove stale markers (if indices changed)
    activeMarkers.forEach((m, idx) => {
      if (idx >= result.path.length) {
        m.setMap(null);
        activeMarkers.delete(idx);
      }
    });

    result.path.forEach((step, index) => {
      const coords = zoneMap.get(step.zoneId);
      if (!coords) return;
      pathCoords.push({ lat: coords.lat, lng: coords.lng });

      const isStart = index === 0;
      const isEnd = index === result.path.length - 1;
      const color = STATUS_COLORS[step.status] ?? '#5F6368';

      const icon = {
        path: google.maps.SymbolPath.CIRCLE,
        fillColor: isStart ? '#1A73E8' : isEnd ? '#D93025' : color,
        fillOpacity: 1,
        strokeWeight: 2,
        strokeColor: '#FFFFFF',
        scale: 14
      };

      if (activeMarkers.has(index)) {
        const marker = activeMarkers.get(index)!;
        marker.setPosition({ lat: coords.lat, lng: coords.lng });
        marker.setIcon(icon);
      } else {
        const marker = new google.maps.Marker({
          map: mapInstanceRef.current!,
          position: { lat: coords.lat, lng: coords.lng },
          label: {
            text: isStart ? 'A' : isEnd ? 'B' : (index + 1).toString(),
            color: '#FFFFFF',
            fontWeight: '700'
          },
          icon: icon
        });
        activeMarkers.set(index, marker);
      }
    });

    if (pathCoords.length >= 2) {
      if (polylineRef.current) {
        polylineRef.current.setPath(pathCoords);
      } else {
        polylineRef.current = new google.maps.Polyline({
          path: pathCoords,
          strokeColor: '#FFFFFF',
          strokeOpacity: 0.8,
          strokeWeight: 6,
          map: mapInstanceRef.current!,
          icons: [{
            icon: { path: google.maps.SymbolPath.FORWARD_CLOSED_ARROW, scale: 3, strokeColor: '#1A73E8', fillOpacity: 1, fillColor: '#FFFFFF' },
            offset: '50%'
          }]
        } as any);
      }
    }
  }, [result, zoneMap]);

  const handleNavigate = async (e: FormEvent) => {
    e.preventDefault();
    if (!startZone || !endZone) return;
    if (startZone === endZone) { setError('Select different points.'); return; }
    setNavLoading(true); setError(null);
    try {
      const navResult = await navigateZones(startZone, endZone);
      setResult(navResult);
    } catch (err: any) {
      setError(err.message || 'Navigation failed');
    } finally { setNavLoading(false); }
  };

  if (zonesLoading) return <LoadingSpinner label="Loading zones..." />;

  return (
    <section className="navigation-panel" aria-label="CrowdShield navigation">
      <div className="section-header">
        <h2 className="section-title">Tactical Routing</h2>
        <p className="section-subtitle">Real-time pathfinding across the stadium grounds.</p>
      </div>

      <div className="md-card nav-form" style={{ borderRadius: '24px' }}>
        <form onSubmit={handleNavigate} className="navigator">
          {/* ... existing form interior ... */}
          <div className="nav-form__fields">
            <div className="nav-form__field">
              <label htmlFor="nav-start" className="nav-form__label">Start</label>
              <select id="nav-start" className="nav-form__select" value={startZone} onChange={e => setStartZone(e.target.value)} required>
                <option value="">Select</option>
                {sortedZones.map(z => (<option key={z.id} value={z.id}>{z.name}</option>))}
              </select>
            </div>
            <div className="nav-form__field">
              <label htmlFor="nav-end" className="nav-form__label">End</label>
              <select id="nav-end" className="nav-form__select" value={endZone} onChange={e => setEndZone(e.target.value)} required>
                <option value="">Select</option>
                {sortedZones.map(z => (<option key={z.id} value={z.id}>{z.name}</option>))}
              </select>
            </div>
          </div>
          <div className="nav-form__submit-row">
            <button type="submit" className="btn-filled" disabled={navLoading}>Find Route</button>
          </div>
        </form>
      </div>

      <div className="nav-map-container" style={{ height: '450px', borderRadius: '24px', overflow: 'hidden' }}>
        <div ref={mapRef} className="nav-map" />
      </div>

      {result && (
        <div className="nav-path-list" style={{ marginTop: '24px' }}>
          {result.path.map((step, index) => (
            <div key={step.zoneId} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', borderBottom: '1px solid var(--md-outline-variant)' }}>
               <StatusBadge status={step.status} size="sm" />
               <span style={{ font: 'var(--md-body-lg)' }}>{step.zoneName}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
