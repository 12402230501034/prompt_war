import { useZones } from '../../context/ZoneContext';

/**
 * Floating Tactical Banner
 * Displays demo credentials globally when simulation is active.
 */
export default function TacticalBanner() {
  const { isSimulating } = useZones();

  if (!isSimulating) return null;

  return (
    <div style={{
      position: 'fixed',
      top: '80px',
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: 1001,
      width: 'max-content',
      maxWidth: '90vw',
      animation: 'slide-down 0.5s cubic-bezier(0.2, 0, 0, 1)'
    }}>
      <div className="md-card" style={{
        padding: '12px 24px',
        display: 'flex',
        alignItems: 'center',
        gap: '24px',
        background: 'rgba(255, 255, 255, 0.9)',
        backdropFilter: 'blur(12px)',
        borderRadius: '99px',
        border: '1px solid var(--md-primary-container)',
        boxShadow: '0 4px 20px rgba(26, 115, 232, 0.15)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="material-symbols-outlined" style={{ color: 'var(--md-primary)', fontSize: '18px' }}>vpn_key</span>
          <span style={{ font: 'var(--md-label-lg)', fontWeight: '700' }}>Demo Cluster Active</span>
        </div>
        
        <div style={{ display: 'flex', gap: '16px', overflowX: 'auto', whiteSpace: 'nowrap', font: 'var(--md-body-sm)' }}>
          <span title="Admin"><code style={{ color: 'var(--md-primary)' }}>staff@..</code></span>
          <span title="Police"><code style={{ color: 'var(--md-primary)' }}>police@..</code></span>
          <span title="Ambulance"><code style={{ color: 'var(--md-primary)' }}>ambulance@..</code></span>
          <span title="Volunteer"><code style={{ color: 'var(--md-primary)' }}>volunteer@..</code></span>
          <span title="Attendee"><code style={{ color: 'var(--md-primary)' }}>attendee@..</code></span>
          <span style={{ borderLeft: '1px solid var(--md-outline-variant)', paddingLeft: '16px' }}>pass: <code>password123</code></span>
        </div>
      </div>

      <style>{`
        @keyframes slide-down {
          from { transform: translate(-50%, -20px); opacity: 0; }
          to { transform: translate(-50%, 0); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
