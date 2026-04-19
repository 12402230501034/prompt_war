import { useState, useMemo, useEffect, useRef, type FormEvent } from 'react';
import { loadGoogleMaps } from '../../utils/loadGoogleMaps';

const STADIUM_CENTER = { lat: 23.0914, lng: 72.5972 };

// Graph coordinates around Narendra Modi Stadium
const NODES: Record<string, { lat: number; lng: number }> = {
  gate_north: { lat: 23.0927, lng: 72.5972 },
  gate_south: { lat: 23.0901, lng: 72.5972 },
  gate_east: { lat: 23.0914, lng: 72.5985 },
  gate_west: { lat: 23.0914, lng: 72.5959 },
  medical_center: { lat: 23.0922, lng: 72.5963 },

  n_conc: { lat: 23.0923, lng: 72.5972 },
  ne_conc: { lat: 23.0920, lng: 72.5980 },
  e_conc: { lat: 23.0914, lng: 72.5982 },
  se_conc: { lat: 23.0908, lng: 72.5980 },
  s_conc: { lat: 23.0905, lng: 72.5972 },
  sw_conc: { lat: 23.0908, lng: 72.5964 },
  w_conc: { lat: 23.0914, lng: 72.5962 },
  nw_conc: { lat: 23.0920, lng: 72.5964 },

  A: { lat: 23.0919, lng: 72.5972 },
  B: { lat: 23.0917, lng: 72.5977 },
  C: { lat: 23.0914, lng: 72.5979 },
  D: { lat: 23.0911, lng: 72.5977 },
  E: { lat: 23.0909, lng: 72.5972 },
  F: { lat: 23.0911, lng: 72.5967 },
  G: { lat: 23.0914, lng: 72.5965 },
  H: { lat: 23.0917, lng: 72.5967 },
};

const GRAPH: Record<string, Record<string, number>> = {
  gate_north: { n_conc: 1 },
  gate_south: { s_conc: 1 },
  gate_east: { e_conc: 1 },
  gate_west: { w_conc: 1 },
  medical_center: { nw_conc: 1 },

  n_conc: { gate_north: 1, ne_conc: 1, nw_conc: 1, A: 2 },
  ne_conc: { n_conc: 1, e_conc: 1, B: 2 },
  e_conc: { gate_east: 1, ne_conc: 1, se_conc: 1, C: 2 },
  se_conc: { e_conc: 1, s_conc: 1, D: 2 },
  s_conc: { gate_south: 1, se_conc: 1, sw_conc: 1, E: 2 },
  sw_conc: { s_conc: 1, w_conc: 1, F: 2 },
  w_conc: { gate_west: 1, sw_conc: 1, nw_conc: 1, G: 2 },
  nw_conc: { w_conc: 1, n_conc: 1, medical_center: 1, H: 2 },

  A: { n_conc: 2 },
  B: { ne_conc: 2 },
  C: { e_conc: 2 },
  D: { se_conc: 2 },
  E: { s_conc: 2 },
  F: { sw_conc: 2 },
  G: { w_conc: 2 },
  H: { nw_conc: 2 },
};

function dijkstra(start: string, end: string): string[] {
  if (!GRAPH[start] || !GRAPH[end]) return [];
  const distances: Record<string, number> = {};
  const previous: Record<string, string | null> = {};
  const unvisited = new Set(Object.keys(GRAPH));

  for (const node of Object.keys(GRAPH)) {
    distances[node] = Infinity;
    previous[node] = null;
  }
  distances[start] = 0;

  while (unvisited.size > 0) {
    let closestNode = '';
    let shortestDistance = Infinity;

    for (const node of unvisited) {
      if (distances[node] < shortestDistance) {
        shortestDistance = distances[node];
        closestNode = node;
      }
    }

    if (closestNode === '' || closestNode === end) break;
    unvisited.delete(closestNode);

    for (const neighbor in GRAPH[closestNode]) {
      const alt = distances[closestNode] + GRAPH[closestNode][neighbor];
      if (alt < distances[neighbor]) {
        distances[neighbor] = alt;
        previous[neighbor] = closestNode;
      }
    }
  }

  const path: string[] = [];
  let curr: string | null = end;
  while (curr) {
    path.unshift(curr);
    curr = previous[curr];
  }
  if (path[0] === start) return path;
  return [];
}

const SECTIONS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const DESTINATIONS = [
  { id: 'gate_north', label: 'Gate 1 – North' },
  { id: 'gate_south', label: 'Gate 2 – South' },
  { id: 'gate_east', label: 'Gate 3 – East' },
  { id: 'gate_west', label: 'Gate 4 – West' },
  { id: 'medical_center', label: 'Medical Center' }
];

export default function NavigationPanel() {
  const [startZone, setStartZone] = useState('A');
  const [endZone, setEndZone] = useState('gate_south');
  const [mapsReady, setMapsReady] = useState(!!window.google?.maps);

  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const polylineRef = useRef<google.maps.Polyline | null>(null);
  const startMarkerRef = useRef<google.maps.Marker | null>(null);
  const endMarkerRef = useRef<google.maps.Marker | null>(null);

  useEffect(() => {
    if (mapsReady) return;
    loadGoogleMaps().then(() => setMapsReady(true)).catch(console.error);
  }, [mapsReady]);

  const pathNodes = useMemo(() => dijkstra(startZone, endZone), [startZone, endZone]);
  const pathCoords = useMemo(() => pathNodes.map(n => NODES[n]), [pathNodes]);

  useEffect(() => {
    if (!mapsReady || !mapRef.current) return;

    if (!mapInstanceRef.current) {
      mapInstanceRef.current = new google.maps.Map(mapRef.current, {
        center: STADIUM_CENTER,
        zoom: 17.5,
        mapTypeId: 'satellite',
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
        tilt: 45,
        heading: 15,
      });
    }

    const map = mapInstanceRef.current;

    if (polylineRef.current) polylineRef.current.setMap(null);
    if (startMarkerRef.current) startMarkerRef.current.setMap(null);
    if (endMarkerRef.current) endMarkerRef.current.setMap(null);

    if (pathCoords.length > 0) {
      polylineRef.current = new google.maps.Polyline({
        path: pathCoords,
        geodesic: true,
        strokeColor: '#00E5FF',
        strokeOpacity: 0.9,
        strokeWeight: 6,
        map: map,
      });

      startMarkerRef.current = new google.maps.Marker({
        position: pathCoords[0],
        map: map,
        title: 'Start',
        icon: 'http://maps.google.com/mapfiles/ms/icons/green-dot.png',
      });

      endMarkerRef.current = new google.maps.Marker({
        position: pathCoords[pathCoords.length - 1],
        map: map,
        title: 'Destination',
        icon: 'http://maps.google.com/mapfiles/ms/icons/red-dot.png',
      });

      const bounds = new google.maps.LatLngBounds();
      pathCoords.forEach(c => bounds.extend(c));
      map.fitBounds(bounds, 80);
    }
  }, [mapsReady, pathCoords]);

  return (
    <section className="navigation-panel" aria-label="CrowdShield navigation">
      <div className="section-header">
        <h2 className="section-title">Tactical Ground Logic</h2>
        <p className="section-subtitle">Dijkstra-optimized paths following Narendra Modi Stadium concourses.</p>
      </div>

      <div className="md-card nav-form" style={{ borderRadius: '24px' }}>
        <div className="navigator">
          <div className="nav-form__fields">
            <div className="nav-form__field">
              <label htmlFor="nav-start" className="nav-form__label">Origin Section</label>
              <select id="nav-start" className="nav-form__select" value={startZone} onChange={e => setStartZone(e.target.value)}>
                {SECTIONS.map(s => (<option key={s} value={s}>Section {s}</option>))}
              </select>
            </div>
            <div className="nav-form__field">
              <label htmlFor="nav-end" className="nav-form__label">Target Destination</label>
              <select id="nav-end" className="nav-form__select" value={endZone} onChange={e => setEndZone(e.target.value)}>
                {DESTINATIONS.map(d => (<option key={d.id} value={d.id}>{d.label}</option>))}
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="nav-map-container" style={{ height: '500px', borderRadius: '24px', position: 'relative', marginTop: '24px', overflow: 'hidden' }}>
        {!mapsReady && (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#e0e0e0' }}>
            Loading tactical map engine...
          </div>
        )}
        <div ref={mapRef} className="nav-map" style={{ width: '100%', height: '100%' }} />
        <div style={{ position: 'absolute', top: '12px', right: '12px', background: 'rgba(0,0,0,0.6)', padding: '8px 12px', borderRadius: '8px', color: '#00E5FF', fontSize: '12px', fontFamily: 'monospace', backdropFilter: 'blur(4px)' }}>
          SECURE TACTICAL OVERLAY v4.0
        </div>
      </div>
    </section>
  );
}
