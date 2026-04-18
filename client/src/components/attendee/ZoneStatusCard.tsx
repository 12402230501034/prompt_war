import type { Zone } from '../../types';
import StatusBadge from '../shared/StatusBadge';
import { ZONE_TYPE_ICONS, ZONE_TYPE_LABELS, getOccupancyPercent } from '../../utils/status';
import { formatWaitTime, formatRelativeTime } from '../../utils/formatters';

interface ZoneStatusCardProps {
  zone: Zone;
}

/**
 * CrowdShield — Zone Status Card (Material Design 3)
 * High-performance card with clear hierarchy and Google-quality polish.
 */
export default function ZoneStatusCard({ zone }: ZoneStatusCardProps) {
  const occupancyPct = getOccupancyPercent(zone.currentOccupancy, zone.capacity);

  // Map zone type to Material Symbol names
  const symbolMap: Record<string, string> = {
    gate: 'door_open',
    food: 'restaurant',
    restroom: 'wc',
    stand: 'stadium',
    security: 'security',
    exit: 'logout'
  };

  const symbolName = symbolMap[zone.type] || 'location_on';

  return (
    <article
      className={`zone-card zone-card--${zone.status}`}
      aria-label={`${zone.name}: ${zone.status}, ${formatWaitTime(zone.waitTimeMinutes)} wait`}
      tabIndex={0}
      id={`zone-card-${zone.id}`}
    >
      <div className="zone-card__header">
        <div className="zone-card__type-icon" aria-hidden="true">
          <span className="material-symbols-outlined">{symbolName}</span>
        </div>
        <div className="zone-card__title-group">
          <h3 className="zone-card__name">{zone.name}</h3>
          <span className="zone-card__type-label">{ZONE_TYPE_LABELS[zone.type]}</span>
        </div>
        <StatusBadge status={zone.status} size="sm" />
      </div>

      <div className="zone-card__stats">
        <div className="zone-card__stat">
          <span className="zone-card__stat-label">Wait Time</span>
          <span className="zone-card__stat-value zone-card__stat-value--wait">
            {formatWaitTime(zone.waitTimeMinutes)}
          </span>
        </div>
        <div className="zone-card__stat">
          <span className="zone-card__stat-label">Occupancy</span>
          <span className="zone-card__stat-value">
            {zone.currentOccupancy.toLocaleString()} / {zone.capacity.toLocaleString()}
          </span>
        </div>
      </div>

      {/* MD3-style progress bar */}
      <div
        className="zone-card__occupancy-bar"
        role="progressbar"
        aria-valuenow={occupancyPct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Occupancy: ${occupancyPct}%`}
      >
        <div
          className={`zone-card__occupancy-fill zone-card__occupancy-fill--${zone.status}`}
          style={{ width: `${occupancyPct}%` }}
        />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px' }}>
        <span className="zone-card__occupancy-pct">{occupancyPct}% full</span>
        <span className="zone-card__updated" style={{ fontSize: '0.7rem' }}>
          {formatRelativeTime(zone.lastUpdated)}
        </span>
      </div>
    </article>
  );
}
