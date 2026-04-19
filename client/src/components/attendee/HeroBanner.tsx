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
    <section className="hero-banner" style={{ 
      background: '#FFFFFF', 
      borderRadius: '32px', 
      border: '1px solid #DADCE0', 
      boxShadow: 'none',
      padding: '40px' 
    }}>
      <div className="hero-content" style={{ padding: 0 }}>
        <div className="hero-top-row" style={{ display: 'flex', gap: '48px', alignItems: 'center' }}>
          <div className="hero-text" style={{ flex: 1 }}>
            <h1 className="hero-title" style={{ marginBottom: '16px' }}>
              <span style={{ font: 'var(--md-display-md)', color: '#202124', display: 'block', letterSpacing: '-0.02em' }}>Narendra Modi Stadium</span>
              <span style={{ font: 'var(--md-title-lg)', color: '#1A73E8', fontWeight: 500 }}>Tactical Intelligence Platform</span>
            </h1>
            <p className="hero-description" style={{ font: 'var(--md-body-lg)', color: '#5F6368', maxWidth: '560px' }}>
              Real-time telemetry and AI-driven crowd orchestration for the world's largest stadium.
            </p>

            {/* Simulated Credentials Bubble (Google Hint Style) */}
            {isSimulating && (
              <div style={{ 
                marginTop: '32px', 
                background: '#F8F9FA', 
                padding: '20px', 
                borderRadius: '24px',
                border: '1px solid #DADCE0',
                display: 'flex',
                gap: '16px',
                maxWidth: '560px'
              }}>
                <div style={{ color: '#1A73E8' }}>
                  <span className="material-symbols-outlined">lightbulb</span>
                </div>
                <div>
                  <div style={{ font: 'var(--md-title-sm)', marginBottom: '8px' }}>Demo Credentials</div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '4px', fontSize: '12px', color: '#5F6368' }}>
                    <code>staff@...</code> <code>police@...</code>
                    <code>ambulance@...</code> <code>volunteer@...</code>
                    <code>attendee@...</code> <span>Pass: <code>password123</code></span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Capacity Ring (Google Analytics Style) */}
          <div style={{ position: 'relative', width: '160px', height: '160px', flexShrink: 0 }}>
            <svg viewBox="0 0 120 120" style={{ transform: 'rotate(-90deg)', width: '100%', height: '100%' }}>
              <circle cx="60" cy="60" r="52" fill="none" stroke="#F1F3F4" strokeWidth="12" />
              <circle cx="60" cy="60" r="52" fill="none" stroke={donutColor} strokeWidth="12" strokeLinecap="round" strokeDasharray={`${fillLength} ${emptyLength}`} strokeDashoffset={circumference * 0.25} style={{ transition: 'stroke-dasharray 1s ease-in-out' }} />
            </svg>
            <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ font: 'var(--md-display-md)', fontSize: '2rem', lineHeight: 1 }}>{overallPct}%</span>
              <span style={{ font: 'var(--md-label-sm)', color: '#5F6368', textTransform: 'uppercase' }}>Occupied</span>
            </div>
          </div>
        </div>

        {/* Stats Grid (Google Dashboard Style) */}
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(4, 1fr)', 
          gap: '24px', 
          marginTop: '48px',
          paddingTop: '32px',
          borderTop: '1px solid #F1F3F4' 
        }}>
          <div style={{ textAlign: 'left' }}>
            <div style={{ font: 'var(--md-label-lg)', color: '#5F6368', marginBottom: '4px' }}>People Inside</div>
            <div style={{ font: 'var(--md-display-md)', fontSize: '2.25rem' }}>{stats.totalPeople.toLocaleString()}</div>
            <div style={{ font: 'var(--md-body-sm)', color: '#5F6368' }}>of {stats.totalCapacity.toLocaleString()} total</div>
          </div>
          <div style={{ textAlign: 'left' }}>
            <div style={{ font: 'var(--md-label-lg)', color: '#5F6368', marginBottom: '4px' }}>Average Wait</div>
            <div style={{ font: 'var(--md-display-md)', fontSize: '2.25rem', color: '#1A73E8' }}>{stats.avgWait}m</div>
            <div style={{ font: 'var(--md-body-sm)', color: '#5F6368' }}>across {stats.zoneCount} zones</div>
          </div>
          <div style={{ textAlign: 'left' }}>
            <div style={{ font: 'var(--md-label-lg)', color: '#5F6368', marginBottom: '4px' }}>Risk Assessment</div>
            <div style={{ font: 'var(--md-display-md)', fontSize: '2.25rem', color: stats.criticalZones > 0 ? '#D93025' : '#1E8E3E' }}>{stats.criticalZones}</div>
            <div style={{ font: 'var(--md-body-sm)', color: '#5F6368' }}>critical alert zones</div>
          </div>
          <div style={{ textAlign: 'left' }}>
            <div style={{ font: 'var(--md-label-lg)', color: '#5F6368', marginBottom: '4px' }}>Active Sensors</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
               <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#1E8E3E', animation: 'pulse 2s infinite' }}></div>
               <div style={{ font: 'var(--md-display-md)', fontSize: '2.25rem' }}>Online</div>
            </div>
            <div style={{ font: 'var(--md-body-sm)', color: '#5F6368' }}>Live RTDB telemetry</div>
          </div>
        </div>
      </div>
    </section>
  );
}