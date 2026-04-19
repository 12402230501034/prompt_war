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

  // Show demo ticket numbers in simulation mode
  const demoTickets = ['1234', '5678', '9012', '3456'];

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
    const id = ticketInput.trim();
    if (!/^\d{4}$/.test(id)) {
      setTicketError('Please enter a valid 4-digit ticket number.');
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
      <div className="attendee-gate">
        <div className="gate-card">
          <div className="gate-header">
            <span className="gate-icon">🏟️</span>
            <h1>Narendra Modi Stadium</h1>
            <p>Enter your 4-digit ticket to access the venue app</p>
          </div>

          <form className="gate-form" onSubmit={handleTicketSubmit}>
            <div className="gate-input-wrap">
              <input
                id="ticket-input"
                className="gate-input"
                type="text"
                inputMode="numeric"
                maxLength={4}
                placeholder="0000"
                value={ticketInput}
                onChange={e => { setTicketInput(e.target.value.replace(/\D/g, '')); setTicketError(''); }}
                aria-label="4-digit ticket number"
                aria-describedby={ticketError ? 'ticket-error' : undefined}
                autoFocus
              />
            </div>
            {ticketError && (
              <p id="ticket-error" className="gate-error" role="alert">⚠️ {ticketError}</p>
            )}
            <button
              type="submit"
              className="gate-submit"
              disabled={ticketInput.length !== 4 || ticketLoading}
            >
              {ticketLoading ? 'Verifying…' : 'Enter Venue →'}
            </button>
          </form>

          {isSimulating && (
            <div className="gate-demo">
              <p>🔵 Demo Mode — Test Tickets:</p>
              <div className="gate-demo-tickets">
                {demoTickets.map(t => (
                  <button key={t} className="gate-demo-badge" onClick={() => setTicketInput(t)}>
                    #{t}
                  </button>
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
      <div className="attendee-home">
        {/* Seat Card */}
        {ticket && (
          <div className="seat-card">
            <div className="seat-card__badge">🎫 Your Seat</div>
            <div className="seat-card__info">
              <span className="seat-card__section">Section {ticket.seatSection}</span>
              <span className="seat-card__detail">Row {ticket.seatRow} · Seat {ticket.seatNumber}</span>
              <span className="seat-card__gate">Enter via: <strong>{ticket.gate}</strong></span>
            </div>
            <button className="seat-card__logout" onClick={() => { sessionStorage.removeItem('cs_ticket'); setTicket(null); setView('ticket_gate'); }}>
              <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>logout</span>
            </button>
          </div>
        )}

        {/* Quick Nav Buttons */}
        <section className="quick-nav" aria-label="Quick navigation">
          <h2 className="quick-nav__title">Where do you want to go?</h2>
          <div className="quick-nav__grid">
            {QUICK_DESTINATIONS.map(dest => {
              const zone = getZoneStatus(dest.zone);
              return (
                <button
                  key={dest.id}
                  className={`nav-card ${selectedDest === dest.id ? 'nav-card--selected' : ''}`}
                  style={{ '--card-color': dest.color } as React.CSSProperties}
                  onClick={() => { setSelectedDest(dest.id); setView('navigate'); }}
                >
                  <span className="material-symbols-outlined nav-card__icon">{dest.icon}</span>
                  <span className="nav-card__label">{dest.label}</span>
                  <span className="nav-card__desc">{dest.desc}</span>
                  {zone && (
                    <span className={`nav-card__wait nav-card__wait--${zone.status}`}>
                      {zone.waitTimeMinutes}min wait
                    </span>
                  )}
                </button>
              );
            })}
            <button
              className="nav-card nav-card--complaint"
              onClick={() => setView('complaint')}
            >
              <span className="material-symbols-outlined nav-card__icon">report_problem</span>
              <span className="nav-card__label">Report Issue</span>
              <span className="nav-card__desc">Medical, security, or general</span>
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
