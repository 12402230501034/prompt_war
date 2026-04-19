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

/**
 * CrowdShield — Technical Tactical Routing
 * Pathfinding follows realistic concourse waypoints around Narendra Modi Stadium.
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

  // Filter out wayports from selection menus - users only navigate to real destinations
  const selectableZones = useMemo(() =>
    zones.filter(z => z.type !== 'waypoint').sort((a, b) => a.name.localeCompare(b.name)),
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
      tilt: 45,
      heading: 15,
      styles: [{ featureType: 'all', elementType: 'all', stylers: [{ saturation: -100 }, { lightness: -20 }] }]
    });
  }, []);

  useEffect(() => {
    if (mapsReady && !mapInstanceRef.current) initMap();
  }, [mapsReady, initMap]);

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

    result.path.forEach((step, index) => {
      const coords = zoneMap.get(step.zoneId);
      if (!coords) return;
      pathCoords.push({ lat: coords.lat, lng: coords.lng });

      const isTerminal = index === 0 || index === result.path.length - 1;
      
      // Technical dot style for markers
      const icon = {
        path: google.maps.SymbolPath.CIRCLE,
        fillColor: isTerminal ? '#FFFFFF' : '#1A73E8',
        fillOpacity: 1,
        strokeWeight: 2,
        strokeColor: '#1A73E8',
        scale: isTerminal ? 8 : 4,
      };

      if (activeMarkers.has(index)) {
        const marker = activeMarkers.get(index)!;
        marker.setPosition({ lat: coords.lat, lng: coords.lng });
        marker.setIcon(icon);
      } else {
        const marker = new google.maps.Marker({
          map: mapInstanceRef.current!,
          position: { lat: coords.lat, lng: coords.lng },
          icon: icon,
          zIndex: isTerminal ? 100 : 50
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
          strokeColor: '#00E5FF', // Technical neon cyan
          strokeOpacity: 1,
          strokeWeight: 5,
          map: mapInstanceRef.current!,
          geodesic: true,
          zIndex: 75
        });
      }
      
      const bounds = new google.maps.LatLngBounds();
      pathCoords.forEach(c => bounds.extend(c));
      mapInstanceRef.current!.fitBounds(bounds, 80);
    }
  }, [result, zoneMap]);

  const handleNavigate = async (e: FormEvent) => {
    e.preventDefault();
    if (!startZone || !endZone) return;
    setNavLoading(true); setError(null);
    try {
      const navResult = await navigateZones(startZone, endZone);
      setResult(navResult);
    } catch (err: any) {
      setError(err.message || 'Routing error');
    } finally { setNavLoading(false); }
  };

  if (zonesLoading) return <LoadingSpinner label="Calibrating venue graph..." />;

  return (
    <section className="navigation-panel" aria-label="CrowdShield navigation">
      <div className="section-header">
        <h2 className="section-title">Tactical Ground Logic</h2>
        <p className="section-subtitle">Dijkstra-optimized paths following Narendra Modi Stadium concourses.</p>
      </div>

      <div className="md-card nav-form" style={{ borderRadius: '24px' }}>
        <form onSubmit={handleNavigate} className="navigator">
          <div className="nav-form__fields">
            <div className="nav-form__field">
              <label htmlFor="nav-start" className="nav-form__label">Origin</label>
              <select id="nav-start" className="nav-form__select" value={startZone} onChange={e => setStartZone(e.target.value)} required>
                <option value="">Choose entrance</option>
                {selectableZones.map(z => (<option key={z.id} value={z.id}>{z.name}</option>))}
              </select>
            </div>
            <div className="nav-form__field">
              <label htmlFor="nav-end" className="nav-form__label">Target</label>
              <select id="nav-end" className="nav-form__select" value={endZone} onChange={e => setEndZone(e.target.value)} required>
                <option value="">Choose destination</option>
                {selectableZones.map(z => (<option key={z.id} value={z.id}>{z.name}</option>))}
              </select>
            </div>
          </div>
          <div className="nav-form__submit-row">
            <button type="submit" className="btn-filled" style={{ minWidth: '200px' }} disabled={navLoading || !startZone || !endZone}>
              <span className="material-symbols-outlined">analytics</span>
              {navLoading ? 'Computing Flow...' : 'Optimize Route'}
            </button>
          </div>
        </form>
      </div>

      <div className="nav-map-container" style={{ height: '500px', borderRadius: '24px', position: 'relative shadow' }}>
        <div ref={mapRef} className="nav-map" />
        <div style={{ position: 'absolute', top: '12px', right: '12px', background: 'rgba(0,0,0,0.6)', padding: '8px 12px', borderRadius: '8px', color: '#00E5FF', fontSize: '12px', fontFamily: 'monospace', backdropFilter: 'blur(4px)' }}>
          SECURE TACTICAL OVERLAY v4.0
        </div>
      </div>

      {result && (
        <div className="nav-path-list" style={{ marginTop: '24px' }}>
          {result.path.filter(s => zones.find(z => z.id === s.zoneId)?.type !== 'waypoint').map((step, index) => (
            <div key={step.zoneId} style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '16px', borderBottom: '1px solid var(--md-outline-variant)' }}>
               <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: 'var(--md-primary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: '700' }}>
                 {index + 1}
               </div>
               <div style={{ flex: 1 }}>
                 <div style={{ fontWeight: '500', color: 'var(--md-on-surface)' }}>{step.zoneName}</div>
                 <div style={{ fontSize: '12px', opacity: 0.7 }}>{formatWaitTime(step.waitTimeMinutes)} wait</div>
               </div>
               <StatusBadge status={step.status} size="sm" />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
