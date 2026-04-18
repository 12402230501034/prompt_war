import { useState, useEffect, useRef, useCallback } from 'react';

const TICK_INTERVAL_MS = 8000;

/**
 * CrowdShield — Floating Simulation Toggle (MD3 FAB style)
 * When active, fires POST /api/simulate/tick every 8s.
 */
export default function SimulationToggle() {
  const [active, setActive] = useState(false);
  const [tickCount, setTickCount] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const doTick = useCallback(async () => {
    try {
      await fetch('/api/simulate/tick', { method: 'POST' });
      setTickCount(prev => prev + 1);
    } catch {
      // Silently ignore
    }
  }, []);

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
      className={`simulation-toggle ${active ? 'simulation-toggle--active' : ''}`}
      onClick={() => setActive(prev => !prev)}
      aria-label={active ? 'Stop live simulation' : 'Start live simulation'}
      title={active ? `Simulation running (${tickCount} ticks)` : 'Start live demo simulation'}
    >
      <span className="simulation-toggle__dot" aria-hidden="true" />
      {active ? `Active · ${tickCount} ticks` : 'Start Demo'}
    </button>
  );
}
