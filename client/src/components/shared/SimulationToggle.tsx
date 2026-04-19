import { useState, useEffect, useRef, useCallback } from 'react';

const TICK_INTERVAL_MS = 8000;
const STORAGE_KEY = 'crowdshield_sim_active';

/**
 * CrowdShield — Floating Simulation Toggle (MD3 FAB style)
 * Persists active state in localStorage across page refreshes.
 */
export default function SimulationToggle() {
  const [active, setActive] = useState(() => {
    return localStorage.getItem(STORAGE_KEY) === 'true';
  });
  const [tickCount, setTickCount] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const doTick = useCallback(async () => {
    try {
      await fetch('/api/simulate/tick', { method: 'POST' });
      setTickCount(prev => prev + 1);
    } catch {
      // Silently ignore connectivity issues during background simulation
    }
  }, []);

  const toggleSimulation = async (e: React.MouseEvent) => {
    e.preventDefault();
    const newState = !active;
    
    // If starting, notify server to initialize/clear data
    if (newState) {
      window.dispatchEvent(new CustomEvent('sim-init-start'));
      try {
        // Wait slightly for the loading screen to be visible
        await new Promise(r => setTimeout(r, 800));
        await fetch('/api/simulate/init', { method: 'POST' });
        await fetch('/api/simulate/seed-users', { method: 'POST' });
      } catch (err) { /* ignore */ }
    }
    
    localStorage.setItem(STORAGE_KEY, String(newState));
    window.location.reload();
  };

  useEffect(() => {
    if (active) {
      doTick();
      intervalRef.current = setInterval(doTick, TICK_INTERVAL_MS);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [active, doTick]);

  return (
    <button
      type="button"
      className={`simulation-toggle ${active ? 'simulation-toggle--active' : ''}`}
      onClick={toggleSimulation}
      aria-label={active ? 'Stop live simulation' : 'Start live simulation'}
      title={active ? `Simulation running (${tickCount} ticks)` : 'Start live demo simulation'}
      style={{
        position: 'fixed',
        bottom: '24px',
        right: '24px',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        padding: '12px 20px',
        borderRadius: '99px',
        border: 'none',
        background: active ? 'var(--md-error-container)' : 'var(--md-primary)',
        color: active ? 'var(--md-error)' : 'white',
        font: 'var(--md-label-lg)',
        fontWeight: '700',
        boxShadow: 'var(--md-elevation-3)',
        cursor: 'pointer',
        transition: 'all 0.3s cubic-bezier(0.2, 0, 0, 1)'
      }}
    >
      <span className="simulation-toggle__dot" style={{
        width: '10px',
        height: '10px',
        borderRadius: '50%',
        background: active ? 'var(--md-error)' : 'rgba(255,255,255,0.8)',
        animation: active ? 'pulse 2s infinite' : 'none'
      }} />
      {active ? `Simulation Live (${tickCount})` : 'Start Demo'}
    </button>
  );
}
