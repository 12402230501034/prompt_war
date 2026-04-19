import { useMemo } from 'react';
import { useZones } from '../../context/ZoneContext';

/**
 * CrowdShield Hero Banner — Material Design 3
 * Enhanced with simulation credential transparency.
 */
export default function HeroBanner() {
  const { zones, loading, isSimulating } = useZones();

  const stats = useMemo(() => {
    if (!zones || zones.length === 0) return null;

    const totals = zones.reduce((acc, z) => {
      acc.people   += (z.currentOccupancy || 0);
      acc.capacity += (z.capacity || 0);
      acc.waitSum  += (z.waitTimeMinutes || 0);
      if (z.status === 'critical' || z.status === 'crowded') acc.criticalCount++;
      if (z.status === 'clear'    || z.status === 'moderate') acc.clearCount++;
      return acc;
    }, { people: 0, capacity: 0, waitSum: 0, criticalCount: 0, clearCount: 0 });

    return {
      totalPeople:   totals.people,
      totalCapacity: totals.capacity,
      avgWait:       Math.round(totals.waitSum / zones.length) || 0,
      criticalZones: totals.criticalCount,
      clearZones:    totals.clearCount,
      zoneCount:     zones.length,
    };
  }, [zones]);

  if (loading || !stats) {
    return <section className="hero-banner hero-banner--loading" aria-busy="true" />;
  }

  const overallPct  = Math.min(100, Math.round((stats.totalPeople / stats.totalCapacity) * 100));
  const circumference = 2 * Math.PI * 52; 
  const fillLength    = (overallPct / 100) * circumference;
  const emptyLength   = circumference - fillLength;

  const donutColor =
    overallPct >= 85 ? 'var(--md-critical)' :
    overallPct >= 65 ? 'var(--md-crowded)'  :
    overallPct >= 40 ? 'var(--md-moderate)' : 'var(--md-clear)';

  return (
    <section className="hero-banner" aria-label="Venue overview dashboard">
      <div className="hero-content">
        <div className="hero-top-row">
          <div className="hero-text">
            <h1 className="hero-title">
              <span className="hero-title__venue">Narendra Modi Stadium</span>
              <span className="hero-title__tagline">Live Crowd Intelligence</span>
            </h1>
            <p className="hero-description">
              Real-time occupancy tracking and AI-powered navigation for
              high-capacity venues — eliminating blind spots in the fan experience.
            </p>

            {/* Simulated Credentials Card */}
            {isSimulating && (
              <div className="md-card" style={{ 
                marginTop: '24px', 
                background: 'rgba(255, 255, 255, 0.95)', 
                backdropFilter: 'blur(8px)',
                padding: '20px', 
                borderRadius: '16px',
                border: '1px solid var(--md-outline-variant)',
                maxWidth: '450px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                  <span className="material-symbols-outlined" style={{ color: 'var(--md-primary)' }}>vpn_key</span>
                  <span style={{ font: 'var(--md-title-small)' }}>Simulation Access (Login Credentials)</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', font: 'var(--md-body-sm)' }}>
                  <div><strong>Role</strong></div><div><strong>Email ID</strong></div>
                  <div>Staff (Admin)</div><div>staff@crowdshield.app</div>
                  <div>Police</div><div>police@crowdshield.app</div>
                  <div>Ambulance</div><div>ambulance@crowdshield.app</div>
                  <div>Volunteer</div><div>volunteer@crowdshield.app</div>
                  <div>Attendee</div><div>attendee@crowdshield.app</div>
                </div>
                <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid var(--md-outline-variant)', font: 'var(--md-body-sm)' }}>
                  <strong>Password for all:</strong> <code>password123</code>
                </div>
              </div>
            )}
          </div>

          {/* Capacity Ring */}
          <div className="hero-donut" role="img" aria-label={`Overall venue capacity: ${overallPct}%`}>
            <svg viewBox="0 0 120 120" className="hero-donut__svg">
              <circle cx="60" cy="60" r="52" fill="none" stroke="var(--md-surface-3)" strokeWidth="10" />
              <circle cx="60" cy="60" r="52" fill="none" stroke={donutColor} strokeWidth="10" strokeLinecap="round" strokeDasharray={`${fillLength} ${emptyLength}`} strokeDashoffset={circumference * 0.25} className="hero-donut__fill" />
            </svg>
            <div className="hero-donut__center">
              <span className="hero-donut__pct">{overallPct}%</span>
              <span className="hero-donut__label">Capacity</span>
            </div>
          </div>
        </div>

        {/* Stats row */}
        <div className="hero-stats" role="group" aria-label="Live venue statistics">
          <div className="hero-stat">
            <span className="hero-stat__value">{stats.totalPeople.toLocaleString()}</span>
            <span className="hero-stat__label">People Inside</span>
            <span className="hero-stat__sub">of {stats.totalCapacity.toLocaleString()}</span>
          </div>
          <div className="hero-stat-divider" aria-hidden="true" />
          <div className="hero-stat">
            <span className="hero-stat__value">{stats.avgWait}<span className="hero-stat__unit">min</span></span>
            <span className="hero-stat__label">Avg Wait Time</span>
            <span className="hero-stat__sub">across all zones</span>
          </div>
          <div className="hero-stat-divider" aria-hidden="true" />
          <div className="hero-stat">
            <span className={`hero-stat__value ${stats.criticalZones > 0 ? 'hero-stat__value--alert' : ''}`}>{stats.criticalZones}</span>
            <span className="hero-stat__label">Zones at Risk</span>
            <span className="hero-stat__sub">{stats.clearZones} clear</span>
          </div>
          <div className="hero-stat-divider" aria-hidden="true" />
          <div className="hero-stat">
            <span className="hero-stat__value hero-stat__value--live"><span className="hero-live-dot" aria-hidden="true" />{stats.zoneCount}</span>
            <span className="hero-stat__label">Active Sensors</span>
            <span className="hero-stat__sub">Real-time sync</span>
          </div>
        </div>
      </div>
    </section>
  );
}