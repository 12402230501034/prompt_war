import { useState } from 'react';
import { useZones } from '../../context/ZoneContext';
import { updateZoneOccupancy } from '../../services/api';
import StatusBadge from '../shared/StatusBadge';
import { getOccupancyPercent } from '../../utils/status';
import { formatWaitTime } from '../../utils/formatters';
import type { Zone } from '../../types';

/**
 * CrowdShield — Zone Control (MD3)
 * Telemetry adjustment center for venue staff.
 */
export default function ZoneControl() {
  const { zones, loading } = useZones();
  const [updating, setUpdating] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleOccupancyChange = async (zone: Zone, newOccupancy: number) => {
    setUpdating(zone.id);
    setError(null);
    try {
      await updateZoneOccupancy(zone.id, newOccupancy);
    } catch (err: any) {
      setError(err.message || 'Update failed');
    } finally {
      setUpdating(null);
    }
  };

  if (loading) return null;

  const symbolMap: Record<string, string> = {
    gate: 'door_open',
    food: 'restaurant',
    restroom: 'wc',
    stand: 'stadium',
    security: 'security',
    exit: 'logout'
  };

  return (
    <div className="zone-control">
      <div className="section-header">
        <h3 className="section-title">Manual Telemetry Override</h3>
        <p className="section-subtitle">Adjust zone occupancy levels in real-time. Changes sync to all modules.</p>
      </div>

      {error && (
        <div className="login-error" style={{ marginBottom: '20px' }}>
          <span className="material-symbols-outlined">warning</span> {error}
        </div>
      )}

      <div className="zone-grid">
        {zones.map(zone => {
          const pct = getOccupancyPercent(zone.currentOccupancy, zone.capacity);
          const isUpdating = updating === zone.id;

          return (
            <div key={zone.id} className="md-card" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <span className="material-symbols-outlined" style={{ color: 'var(--md-primary)' }}>{symbolMap[zone.type] || 'location_on'}</span>
                  <div style={{ font: 'var(--md-title-sm)' }}>{zone.name}</div>
                </div>
                <StatusBadge status={zone.status} size="sm" />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', font: 'var(--md-label-sm)', color: 'var(--md-on-surface-variant)' }}>
                <span>Occupancy</span>
                <span>{zone.currentOccupancy.toLocaleString()} / {zone.capacity.toLocaleString()}</span>
              </div>

              {/* MD3 Range Input Style Override */}
              <div style={{ marginBottom: '16px' }}>
                <input
                  type="range"
                  style={{ width: '100%', accentColor: 'var(--md-primary)', height: '4px' }}
                  min={0}
                  max={zone.capacity}
                  value={zone.currentOccupancy}
                  onChange={e => handleOccupancyChange(zone, parseInt(e.target.value, 10))}
                  disabled={isUpdating}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ font: 'var(--md-label-lg)', color: 'var(--md-primary)' }}>
                   {pct}% <span style={{ font: 'var(--md-body-sm)', color: 'var(--md-on-surface-variant)', marginLeft: '4px' }}>Wait: {formatWaitTime(zone.waitTimeMinutes)}</span>
                </div>
                {isUpdating && (
                  <span style={{ font: 'var(--md-label-sm)', color: 'var(--md-primary)', animation: 'pulse 1s infinite' }}>SYNCING...</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
