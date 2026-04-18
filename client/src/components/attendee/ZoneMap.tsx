import { useEffect, useRef, useCallback, useState } from 'react';
import { useZones } from '../../context/ZoneContext';
import LoadingSpinner from '../shared/LoadingSpinner';
import { loadGoogleMaps, mapsLoadError } from '../../utils/loadGoogleMaps';

const STADIUM_CENTER = { lat: 23.0914, lng: 72.5972 };
const MAP_ZOOM = 17.5;

const STATUS_COLORS: Record<string, string> = {
  clear: '#1E8E3E',
  moderate: '#F9AB00',
  crowded: '#E8710A',
  critical: '#D93025',
};

/**
 * CrowdShield — Tactical Overview
 * Refactored to reuse marker instances for smooth, flicker-free updates.
 */
export default function ZoneMap() {
  const { zones, loading } = useZones();
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  
  // Persistent map of markers indexed by zone ID
  const markersRef = useRef<Map<string, google.maps.Marker>>(new Map());
  
  const [mapsReady, setMapsReady] = useState(!!window.google?.maps);
  const [mapInited, setMapInited] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);

  useEffect(() => {
    if (loading || mapsReady) return;
    loadGoogleMaps()
      .then(() => {
        setMapsReady(true);
        setMapError(null);
      })
      .catch((err: Error) => {
        setMapError(err.message || mapsLoadError || 'Failed to load Google Maps');
      });
  }, [loading, mapsReady]);

  const initMap = useCallback(() => {
    if (!mapRef.current || mapInstanceRef.current || !window.google?.maps) return;
    mapInstanceRef.current = new google.maps.Map(mapRef.current, {
      center: STADIUM_CENTER,
      zoom: MAP_ZOOM,
      mapTypeId: 'satellite',
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: true,
      zoomControl: true,
      tilt: 45,
    });
  }, []);

  useEffect(() => {
    if (mapsReady && !mapInstanceRef.current) {
      initMap();
      setMapInited(true);
    }
  }, [mapsReady, initMap]);

  // Sync markers with zone data
  useEffect(() => {
    if (!mapInstanceRef.current || zones.length === 0) return;

    const currentZoneIds = new Set(zones.map(z => z.id));
    const activeMarkers = markersRef.current;

    // 1. Remove markers for zones that no longer exist
    activeMarkers.forEach((marker, id) => {
      if (!currentZoneIds.has(id)) {
        marker.setMap(null);
        activeMarkers.delete(id);
      }
    });

    // 2. Add or Update markers
    zones.forEach(zone => {
      const color = STATUS_COLORS[zone.status] ?? '#5F6368';
      const pct = zone.capacity > 0 ? Math.round((zone.currentOccupancy / zone.capacity) * 100) : 0;
      
      const icon = {
        path: 'M12 21l-1.45-1.45c-5.15-4.65-8.55-7.75-8.55-11.55 0-3.1 2.4-5.5 5.5-5.5 1.75 0 3.4 0.8 4.5 2.1 1.1-1.3 2.75-2.1 4.5-2.1 3.1 0 5.5 2.4 5.5 5.5 0 3.8-3.4 6.9-8.55 11.55l-1.45 1.45z',
        fillColor: color,
        fillOpacity: 1,
        strokeWeight: 2,
        strokeColor: '#FFFFFF',
        scale: 1.6,
        anchor: new google.maps.Point(12, 21),
      };

      if (activeMarkers.has(zone.id)) {
        // Update existing marker (no DROP animation)
        const marker = activeMarkers.get(zone.id)!;
        marker.setIcon(icon);
        marker.setTitle(zone.name);
        // Note: Coordinates usually don't move in simulation, but setPosition would be smooth if they did
        marker.setPosition(zone.coordinates); 
      } else {
        // Create new marker (DROP animation only on first appearance)
        const marker = new google.maps.Marker({
          map: mapInstanceRef.current!,
          position: zone.coordinates,
          title: zone.name,
          animation: google.maps.Animation.DROP,
          icon: icon
        });

        marker.addListener('click', () => {
          const infoWindow = new google.maps.InfoWindow({
            content: `
              <div style="font-family: Roboto, sans-serif; padding: 4px; color: #202124; min-width: 150px;">
                <div style="font-weight: 500; font-size: 14px; margin-bottom: 4px;">${zone.name}</div>
                <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 8px;">
                  <span style="width: 8px; height: 8px; border-radius: 50%; background: ${color};"></span>
                  <span style="font-size: 12px; color: ${color}; font-weight: 700;">${zone.status.toUpperCase()}</span>
                </div>
                <div style="font-size: 12px; color: #5f6368;">
                  Wait: <strong>${zone.waitTimeMinutes} min</strong><br/>
                  Occupancy: <strong>${pct}%</strong>
                </div>
              </div>
            `
          });
          infoWindow.open(mapInstanceRef.current!, marker);
        });

        activeMarkers.set(zone.id, marker);
      }
    });
  }, [zones, mapInited]);

  return (
    <section className="zone-map-container" aria-label="Narendra Modi Stadium venue map">
      <div className="section-header">
        <h2 className="section-title">Tactical Overview</h2>
        <p className="section-subtitle">Real-time telemetry synchronized with Ahmedabad satellite terrain.</p>
      </div>

      <div ref={mapRef} className="zone-map" style={{ height: '500px', borderRadius: '24px' }} />
      
      <div className="map-legend">
        {Object.entries(STATUS_COLORS).map(([status, color]) => (
          <div key={status} className="map-legend__item">
            <span className="map-legend__dot" style={{ background: color }} />
            <span className="map-legend__label">{status.charAt(0).toUpperCase() + status.slice(1)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
