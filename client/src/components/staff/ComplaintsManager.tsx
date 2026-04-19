import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { firebaseDb as db } from '../../services/firebase';
import { ref, onValue } from 'firebase/database';

interface Complaint {
  id: string;
  ticketId: string;
  message: string;
  category: string;
  seatSection: string;
  seatRow: string;
  seatNumber: string;
  gate: string;
  assignedRoles: string[];
  triageSummary: string;
  status: string;
  createdAt: number;
}

export default function ComplaintsManager() {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!db) return;
    const complaintsRef = ref(db, 'complaints');
    const unsub = onValue(complaintsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const list = Object.entries(data).map(([id, val]) => ({ id, ...(val as any) }));
        list.sort((a, b) => b.createdAt - a.createdAt);
        setComplaints(list);
      } else {
        setComplaints([]);
      }
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const getRoleIcon = (role: string) => {
    if (role === 'police') return 'local_police';
    if (role === 'ambulance') return 'medical_services';
    return 'groups';
  };

  const getRoleColor = (role: string) => {
    if (role === 'police') return '#1565c0';
    if (role === 'ambulance') return '#c62828';
    return '#2e7d32'; // volunteer
  };

  return (
    <div className="section-card" role="region" aria-label="Complaints management">
      <div className="section-header">
        <div>
          <h3 className="section-title">Attendee Intelligence & Complaints</h3>
          <p className="section-subtitle">Real-time issues reported by attendees, auto-triaged by AI.</p>
        </div>
      </div>

      <div className="alert-list">
        {loading && <p>Loading complaints...</p>}
        {!loading && complaints.length === 0 && <p>No active complaints.</p>}
        {complaints.map(c => (
          <div key={c.id} className="alert-card" style={{ padding: '20px', borderBottom: '1px solid var(--md-outline-variant)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <strong style={{ font: 'var(--md-title-sm)' }}>Ticket #{c.ticketId}</strong>
              <span className="status-badge" style={{ background: 'var(--md-surface-2)' }}>{c.category}</span>
            </div>
            
            <p style={{ font: 'var(--md-body-md)', marginBottom: '12px' }}>"{c.message}"</p>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--md-on-surface-variant)', marginBottom: '12px' }}>
              <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>pin_drop</span>
              Sec {c.seatSection}, Row {c.seatRow}, Seat {c.seatNumber} ({c.gate})
            </div>

            <div style={{ background: 'var(--md-surface-1)', padding: '12px', borderRadius: '12px', display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
               <span className="material-symbols-outlined" style={{ color: 'var(--md-primary)' }}>auto_awesome</span>
               <div>
                 <div style={{ fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>AI Triage Assessment</div>
                 <div style={{ fontSize: '13px', marginBottom: '8px' }}>{c.triageSummary}</div>
                 <div style={{ display: 'flex', gap: '8px' }}>
                   {c.assignedRoles.map(role => (
                     <span key={role} style={{ 
                       fontSize: '11px', padding: '2px 8px', borderRadius: '4px',
                       background: getRoleColor(role), color: 'white', display: 'flex', alignItems: 'center', gap: '4px'
                     }}>
                       <span className="material-symbols-outlined" style={{ fontSize: '12px' }}>{getRoleIcon(role)}</span>
                       {role.toUpperCase()}
                     </span>
                   ))}
                 </div>
               </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
