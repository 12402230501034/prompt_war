import { useState, useEffect, useCallback } from 'react';
import { useZones } from '../../context/ZoneContext';
import AIChatPanel from './AIChatPanel';

interface Ticket {
  id: string;
  seatSection: string;
  seatRow: string;
  seatNumber: string;
  holderName: string;
  gate: string;
}

// Narendra Modi Stadium quick-nav destinations with gate coordinates
const QUICK_DESTINATIONS = [
  { id: 'gate_north', label: 'Gate 1 – North', icon: 'north', zone: 'gate_north', color: '#1565c0', desc: 'Main entrance — VIP & Premium' },
  { id: 'gate_south', label: 'Gate 2 – South', icon: 'south', zone: 'gate_south', color: '#1b5e20', desc: 'Corporate & Media entrance' },
  { id: 'gate_east', label: 'Gate 3 – East', icon: 'east', zone: 'gate_east', color: '#e65100', desc: 'General public entrance' },
  { id: 'gate_west', label: 'Gate 4 – West', icon: 'west', zone: 'gate_west', color: '#4a148c', desc: 'Parking A & B access' },
  { id: 'medical', label: 'Medical Aid', icon: 'medical_services', zone: 'medical_center', color: '#c62828', desc: 'First aid — all 4 corners' },
];

type View = 'home' | 'ticket_gate' | 'navigate' | 'complaint' | 'ai';

export default function AttendeeDashboard() {
  const { zones, isSimulating } = useZones();
  const [view, setView] = useState<View>('ticket_gate');
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [ticketInput, setTicketInput] = useState('');
  const [ticketError, setTicketError] = useState('');
  const [ticketLoading, setTicketLoading] = useState(false);
  const [selectedDest, setSelectedDest] = useState<string | null>(null);
  const [complaintText, setComplaintText] = useState('');
  const [complaintCategory, setComplaintCategory] = useState('other');
  const [complaintSent, setComplaintSent] = useState(false);
  const [complaintLoading, setComplaintLoading] = useState(false);
  const [complaintResult, setComplaintResult] = useState<{ assignedRoles: string[]; triageSummary: string } | null>(null);
  const [showAI, setShowAI] = useState(false);

  // Alphanumeric hardcoded demo tickets
  const demoTickets = ['CS101', 'CS102', 'CS103', 'CS104'];

  // Load saved ticket from sessionStorage
  useEffect(() => {
    const saved = sessionStorage.getItem('cs_ticket');
    if (saved) {
      try {
        setTicket(JSON.parse(saved));
        setView('home');
      } catch { /* ignore */ }
    }
  }, []);

  const handleTicketSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    const id = ticketInput.trim().toUpperCase();
    if (!/^[A-Z0-9]{4,5}$/.test(id)) {
      setTicketError('Please enter a valid 4-5 character ticket code (e.g. CS101).');
      return;
    }
    setTicketLoading(true);
    setTicketError('');
    try {
      const res = await fetch(`/api/tickets/${id}`);
      if (!res.ok) {
        const err = await res.json() as { error?: string };
        setTicketError(err.error ?? 'Ticket not found. Check your number.');
        return;
      }
      const data = await res.json() as Ticket;
      const t: Ticket = { id, ...data };
      setTicket(t);
      sessionStorage.setItem('cs_ticket', JSON.stringify(t));
      setView('home');
    } catch {
      setTicketError('Network error. Please try again.');
    } finally {
      setTicketLoading(false);
    }
  }, [ticketInput]);

  const handleComplaint = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket || complaintText.trim().length < 10) return;
    setComplaintLoading(true);
    try {
      const res = await fetch('/api/tickets/complaint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticketId: ticket.id, message: complaintText, category: complaintCategory }),
      });
      const data = await res.json() as { assignedRoles?: string[]; triageSummary?: string; error?: string };
      if (res.ok) {
        setComplaintResult({ assignedRoles: data.assignedRoles ?? [], triageSummary: data.triageSummary ?? '' });
        setComplaintSent(true);
        setComplaintText('');
      }
    } catch { /* ignore */ } finally {
      setComplaintLoading(false);
    }
  }, [ticket, complaintText, complaintCategory]);

  const getZoneStatus = (zoneId: string) => zones.find(z => z.id === zoneId);

  // ── TICKET GATE ────────────────────────────────────────────
  if (view === 'ticket_gate') {
    return (
      <div className="attendee-gate" style={{ 
        display: 'flex', alignItems: 'center', justifyContent: 'center', 
        minHeight: 'calc(100vh - 100px)', padding: '24px' 
      }}>
        <div className="gate-card" style={{ 
          maxWidth: '448px', width: '100%', padding: '48px 40px', 
          background: '#FFFFFF', borderRadius: '32px', 
          border: '1px solid #DADCE0', textAlign: 'center' 
        }}>
          <div className="gate-header" style={{ marginBottom: '32px' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>🏟️</div>
            <h1 style={{ font: 'var(--md-headline-sm)', marginBottom: '8px' }}>Venue Access</h1>
            <p style={{ font: 'var(--md-body-lg)', color: '#5F6368' }}>Enter your 4-digit ticket number</p>
          </div>

          <form className="gate-form" onSubmit={handleTicketSubmit}>
            <div className="gate-input-wrap" style={{ marginBottom: '32px' }}>
              <input
                id="ticket-input"
                className="gate-input"
                type="text"
                inputMode="numeric"
                maxLength={4}
                placeholder="0000"
                style={{ 
                  width: '100%', height: '56px', textAlign: 'center', fontSize: '24px', 
                  letterSpacing: '8px', border: '1px solid #DADCE0', borderRadius: '12px',
                  fontFamily: 'monospace'
                }}
                value={ticketInput}
                onChange={e => { setTicketInput(e.target.value.replace(/\D/g, '')); setTicketError(''); }}
                aria-label="4-digit ticket number"
                autoFocus
              />
            </div>
            {ticketError && (
              <p className="gate-error" style={{ color: '#D93025', fontSize: '14px', marginBottom: '16px' }}>⚠️ {ticketError}</p>
            )}
            <button
              type="submit"
              className="gate-submit"
              disabled={ticketInput.length !== 4 || ticketLoading}
              style={{ 
                width: '100%', padding: '12px', borderRadius: '100px', 
                background: '#1A73E8', color: 'white', border: 'none',
                font: 'var(--md-label-lg)', fontWeight: 600, cursor: 'pointer'
              }}
            >
              {ticketLoading ? 'Verifying…' : 'Explore Venue →'}
            </button>
          </form>

          {isSimulating && (
            <div style={{ marginTop: '40px', paddingTop: '24px', borderTop: '1px solid #F1F3F4', textAlign: 'left' }}>
              <p style={{ fontSize: '11px', color: '#5F6368', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>Simulation Tickets</p>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {demoTickets.map(t => (
                  <button key={t} onClick={() => setTicketInput(t)} style={{ 
                    background: '#F1F3F4', border: 'none', borderRadius: '100px', 
                    padding: '4px 12px', fontSize: '12px', cursor: 'pointer' 
                  }}>#{t}</button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── MAIN HOME ──────────────────────────────────────────────
  if (view === 'home') {
    return (
      <div className="attendee-home" style={{ paddingBottom: '100px' }}>
        {/* Google-style User Info Pill */}
        {ticket && (
          <div className="seat-pill" style={{ 
            display: 'flex', alignItems: 'center', gap: '16px',
            background: '#FFFFFF', padding: '8px 24px', borderRadius: '100px',
            border: '1px solid #DADCE0', marginBottom: '32px',
            boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
          }}>
            <div style={{ background: '#E8F0FE', color: '#1A73E8', width: '36px', height: '36px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
               <span className="material-symbols-outlined">person</span>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ font: 'var(--md-label-sm)', color: '#5F6368', textTransform: 'uppercase' }}>Current Seat</div>
              <div style={{ font: 'var(--md-title-sm)', color: '#202124' }}>
                Sec {ticket.seatSection} · Row {ticket.seatRow} · Seat {ticket.seatNumber}
              </div>
            </div>
            <button onClick={() => { sessionStorage.removeItem('cs_ticket'); setTicket(null); setView('ticket_gate'); }} style={{ background: 'none', border: 'none', color: '#5F6368', cursor: 'pointer' }}>
               <span className="material-symbols-outlined">logout</span>
            </button>
          </div>
        )}

        {/* Tactical Search / Quick Nav */}
        <section className="quick-nav">
          <h2 style={{ font: 'var(--md-headline-sm)', marginBottom: '24px', color: '#202124' }}>Discover Venue</h2>
          <div className="quick-nav__grid" style={{ 
            display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' 
          }}>
            {QUICK_DESTINATIONS.map(dest => {
              const zone = getZoneStatus(dest.zone);
              return (
                <button
                  key={dest.id}
                  className="nav-action-card"
                  style={{ 
                    background: '#FFFFFF', border: '1px solid #DADCE0', borderRadius: '24px',
                    padding: '24px', textAlign: 'left', cursor: 'pointer', transition: 'background 0.2s',
                    display: 'flex', flexDirection: 'column', gap: '12px', position: 'relative',
                    boxShadow: 'none'
                  }}
                  onClick={() => { setSelectedDest(dest.id); setView('navigate'); }}
                  onMouseOver={(e) => (e.currentTarget.style.background = '#F8F9FA')}
                  onMouseOut={(e) => (e.currentTarget.style.background = '#FFFFFF')}
                >
                  <div style={{ 
                    width: '40px', height: '40px', borderRadius: '12px', 
                    background: dest.color + '1A', color: dest.color,
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>
                    <span className="material-symbols-outlined">{dest.icon}</span>
                  </div>
                  <div>
                    <div style={{ font: 'var(--md-title-md)', color: '#202124', marginBottom: '2px' }}>{dest.label}</div>
                    <div style={{ font: 'var(--md-body-sm)', color: '#5F6368' }}>{dest.desc}</div>
                  </div>
                  {zone && (
                    <div style={{ 
                      marginTop: 'auto', display: 'flex', alignItems: 'center', gap: '6px',
                      fontSize: '12px', fontWeight: 600, color: zone.status === 'critical' ? '#D93025' : '#1E8E3E'
                    }}>
                      <span className="pulse-dot" style={{ background: 'currentColor', width: '6px', height: '6px', opacity: 1 }} />
                      {zone.waitTimeMinutes}m wait time
                    </div>
                  )}
                </button>
              );
            })}
            
            <button
               style={{ 
                 background: '#E8F0FE', border: '1px solid #D2E3FC', borderRadius: '24px',
                 padding: '24px', textAlign: 'left', cursor: 'pointer',
                 display: 'flex', flexDirection: 'column', gap: '12px', color: '#1967D2'
               }}
               onClick={() => setView('complaint')}
            >
              <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: '#1A73E8', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span className="material-symbols-outlined">report_problem</span>
              </div>
              <div>
                <div style={{ font: 'var(--md-title-md)', fontWeight: 600 }}>Report Issue</div>
                <div style={{ font: 'var(--md-body-sm)', color: '#1967D2', opacity: 0.8 }}>Emergency or facility help</div>
              </div>
            </button>
          </div>
        </section>

        {/* AI Bubble */}
        <button
          className="ai-fab"
          aria-label="Open AI assistant"
          onClick={() => setShowAI(!showAI)}
        >
          <span className="material-symbols-outlined">{showAI ? 'close' : 'smart_toy'}</span>
        </button>

        {showAI && (
          <div className="ai-overlay">
            <AIChatPanel />
          </div>
        )}
      </div>
    );
  }

  // ── NAVIGATE ───────────────────────────────────────────────
  if (view === 'navigate') {
    const dest = QUICK_DESTINATIONS.find(d => d.id === selectedDest);
    return (
      <div className="attendee-navigate">
        <button className="back-btn" onClick={() => setView('home')}>
          <span className="material-symbols-outlined">arrow_back</span> Back
        </button>
        <div className="navigate-card">
          <h2>{dest?.label ?? 'Navigation'}</h2>
          {ticket && (
            <p className="navigate-from">
              📍 Route from: Section {ticket.seatSection}
            </p>
          )}
          {/* Custom Dijkstra Map */}
          <div className="stadium-map-embed">
            <NavigationMap startNode={ticket?.seatSection || 'A'} endNode={dest?.id || 'gate_south'} />
          </div>
          <div className="navigate-steps">
            <div className="step"><span className="step-num">1</span> Exit your current section toward the nearest concourse</div>
            <div className="step"><span className="step-num">2</span> Follow the <strong style={{ color: dest ? dest.color : 'inherit' }}>{dest?.icon?.toUpperCase()} signs</strong> to {dest?.label}</div>
            <div className="step"><span className="step-num">3</span> Look for CrowdShield volunteers in orange vests for assistance</div>
          </div>
          <button className="complaint-inline-btn" onClick={() => setView('complaint')}>
            <span className="material-symbols-outlined">report_problem</span>
            Need help? Report an issue
          </button>
        </div>
      </div>
    );
  }

  // ── COMPLAINT ──────────────────────────────────────────────
  if (view === 'complaint') {
    return (
      <div className="attendee-complaint">
        <button className="back-btn" onClick={() => { setView('home'); setComplaintSent(false); setComplaintResult(null); }}>
          <span className="material-symbols-outlined">arrow_back</span> Back
        </button>

        {complaintSent && complaintResult ? (
          <div className="complaint-success">
            <span className="complaint-success__icon">✅</span>
            <h2>Report Submitted!</h2>
            <p>{complaintResult.triageSummary}</p>
            <div className="complaint-assigned">
              {complaintResult.assignedRoles.map(r => (
                <span key={r} className={`role-badge role-badge--${r}`}>
                  {r === 'ambulance' ? '🚑' : r === 'police' ? '🚔' : '🙋'} {r.charAt(0).toUpperCase() + r.slice(1)} notified
                </span>
              ))}
            </div>
            {ticket && (
              <p className="complaint-tracking">
                📍 Tracking from: Section {ticket.seatSection}, Row {ticket.seatRow}
              </p>
            )}
            <button className="gate-submit" onClick={() => { setComplaintSent(false); setComplaintResult(null); setView('home'); }}>
              Back to Home
            </button>
          </div>
        ) : (
          <div className="complaint-form-card">
            <h2>Report an Issue</h2>
            {ticket && (
              <p className="complaint-seat">📍 Submitting from: Section {ticket.seatSection}, Row {ticket.seatRow}, Seat {ticket.seatNumber}</p>
            )}
            <form onSubmit={handleComplaint}>
              <div className="form-field">
                <label htmlFor="complaint-category">Category</label>
                <select
                  id="complaint-category"
                  value={complaintCategory}
                  onChange={e => setComplaintCategory(e.target.value)}
                >
                  <option value="medical">🏥 Medical Emergency</option>
                  <option value="security">🚔 Security Concern</option>
                  <option value="lost">🔍 Lost Person/Item</option>
                  <option value="facilities">🚻 Facilities Issue</option>
                  <option value="other">ℹ️ Other</option>
                </select>
              </div>
              <div className="form-field">
                <label htmlFor="complaint-text">Describe the issue</label>
                <textarea
                  id="complaint-text"
                  rows={5}
                  placeholder="Describe what happened or what you need help with…"
                  value={complaintText}
                  onChange={e => setComplaintText(e.target.value)}
                  minLength={10}
                  required
                />
              </div>
              <button
                type="submit"
                className="gate-submit"
                disabled={complaintText.trim().length < 10 || complaintLoading}
              >
                {complaintLoading ? 'Sending…' : 'Submit Report →'}
              </button>
            </form>
          </div>
        )}
      </div>
    );
  }

  return null;
}
