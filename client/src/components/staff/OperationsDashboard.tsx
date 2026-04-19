import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ref, onValue } from 'firebase/database';
import { firebaseDb } from '../../services/firebase';

interface Notification {
  id: string;
  ticketId: string;
  message: string;
  seatSection: string;
  seatRow: string;
  seatNumber: string;
  gate: string;
  triageSummary: string;
  createdAt: number;
  read: boolean;
}

function timeAgo(ms: number): string {
  const diff = Math.floor((Date.now() - ms) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

const ROLE_CONFIG: Record<string, { icon: string; color: string; label: string }> = {
  police: { icon: 'local_police', color: '#1565c0', label: 'Police Command' },
  ambulance: { icon: 'medical_services', color: '#c62828', label: 'Ambulance Control' },
  volunteer: { icon: 'groups', color: '#2e7d32', label: 'Volunteer Ops' },
};

export default function OperationsDashboard() {
  const { role, user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [unread, setUnread] = useState(0);
  const readRef = useRef<Set<string>>(new Set());

  const cfg = ROLE_CONFIG[role ?? 'volunteer'] ?? ROLE_CONFIG.volunteer;

  // Real-time notification feed via Firebase
  useEffect(() => {
    if (!firebaseDb || !role) return;
    const notifRef = ref(firebaseDb, `notifications/${role}`);
    const unsub = onValue(notifRef, (snap) => {
      const data = snap.val() as Record<string, Omit<Notification, 'id'>> | null;
      const list: Notification[] = data
        ? Object.entries(data)
            .map(([id, v]) => ({ id, ...v }))
            .sort((a, b) => b.createdAt - a.createdAt)
        : [];
      setNotifications(list);
      setUnread(list.filter(n => !readRef.current.has(n.id)).length);
      setLoading(false);
    });
    return () => unsub();
  }, [role]);

  const markRead = useCallback((id: string) => {
    readRef.current.add(id);
    setUnread(prev => Math.max(0, prev - 1));
  }, []);

  return (
    <div className="ops-dashboard" style={{ paddingTop: '80px' }}>
      <div className="md-container" style={{ maxWidth: '800px' }}>
        {/* Header */}
        <header className="ops-header">
          <div className="ops-header__role" style={{ '--role-color': cfg.color } as React.CSSProperties}>
            <span className="material-symbols-outlined ops-header__icon">{cfg.icon}</span>
            <div>
              <h1 className="ops-header__title">{cfg.label}</h1>
              <p className="ops-header__user">{user?.email}</p>
            </div>
          </div>
          {unread > 0 && (
            <div className="ops-unread-badge" aria-live="polite" aria-label={`${unread} unread notifications`}>
              {unread} new
            </div>
          )}
        </header>

        {/* Notification Feed */}
        <div className="ops-feed" role="feed" aria-label="Incident notifications">
          {loading && (
            <div className="ops-empty">
              <span className="material-symbols-outlined" style={{ fontSize: '48px', opacity: 0.4 }}>sync</span>
              <p>Connecting to dispatch feed…</p>
            </div>
          )}
          {!loading && notifications.length === 0 && (
            <div className="ops-empty" role="status">
              <span className="material-symbols-outlined" style={{ fontSize: '48px', opacity: 0.3 }}>check_circle</span>
              <p>No active incidents in your sector.</p>
              <p style={{ fontSize: '13px', opacity: 0.6 }}>You'll be notified automatically when an incident is assigned.</p>
            </div>
          )}
          {notifications.map(n => (
            <div
              key={n.id}
              className={`ops-notif ${readRef.current.has(n.id) ? 'ops-notif--read' : 'ops-notif--unread'}`}
              onClick={() => markRead(n.id)}
              role="article"
              aria-label={`Incident from ticket ${n.ticketId}`}
            >
              <div className="ops-notif__top">
                <span className="ops-notif__ticket">🎫 #{n.ticketId}</span>
                <span className="ops-notif__time">{timeAgo(n.createdAt)}</span>
                {!readRef.current.has(n.id) && <span className="ops-notif__dot" aria-hidden="true" />}
              </div>
              <p className="ops-notif__msg">{n.message}</p>
              <div className="ops-notif__location">
                <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>location_on</span>
                Section {n.seatSection} · Row {n.seatRow} · Seat {n.seatNumber} · {n.gate}
              </div>
              {n.triageSummary && (
                <div className="ops-notif__triage">
                  <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>auto_awesome</span>
                  {n.triageSummary}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
