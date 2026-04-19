import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Navigate } from 'react-router-dom';
import LoadingSpinner from '../shared/LoadingSpinner';

interface TicketRow {
  id: string;
  seatSection: string;
  seatRow: string;
  seatNumber: string;
  holderName: string;
  gate: string;
}

const GATE_OPTIONS = ['Gate 1 – North', 'Gate 2 – South', 'Gate 3 – East', 'Gate 4 – West'];
const SECTIONS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

function defaultTickets(): TicketRow[] {
  // 20 realistic pre-filled tickets
  return [
    { id: '1234', seatSection: 'A', seatRow: '1', seatNumber: '12', holderName: 'Raj Patel', gate: 'Gate 1 – North' },
    { id: '5678', seatSection: 'B', seatRow: '5', seatNumber: '34', holderName: 'Priya Shah', gate: 'Gate 2 – South' },
    { id: '9012', seatSection: 'C', seatRow: '3', seatNumber: '7', holderName: 'Amit Kumar', gate: 'Gate 3 – East' },
    { id: '3456', seatSection: 'D', seatRow: '8', seatNumber: '22', holderName: 'Sunita Verma', gate: 'Gate 4 – West' },
    { id: '7890', seatSection: 'E', seatRow: '2', seatNumber: '15', holderName: 'Vikram Singh', gate: 'Gate 1 – North' },
    { id: '2345', seatSection: 'F', seatRow: '6', seatNumber: '9', holderName: 'Meena Iyer', gate: 'Gate 2 – South' },
    { id: '6789', seatSection: 'G', seatRow: '4', seatNumber: '18', holderName: 'Ravi Nair', gate: 'Gate 3 – East' },
    { id: '0123', seatSection: 'H', seatRow: '7', seatNumber: '3', holderName: 'Ananya Joshi', gate: 'Gate 4 – West' },
    { id: '4567', seatSection: 'A', seatRow: '9', seatNumber: '27', holderName: 'Karan Mehta', gate: 'Gate 1 – North' },
    { id: '8901', seatSection: 'B', seatRow: '1', seatNumber: '6', holderName: 'Deepa Rao', gate: 'Gate 2 – South' },
    { id: '1357', seatSection: 'C', seatRow: '10', seatNumber: '31', holderName: 'Arjun Gupta', gate: 'Gate 3 – East' },
    { id: '2468', seatSection: 'D', seatRow: '2', seatNumber: '44', holderName: 'Neha Sharma', gate: 'Gate 4 – West' },
    { id: '3579', seatSection: 'E', seatRow: '5', seatNumber: '2', holderName: 'Rohit Desai', gate: 'Gate 1 – North' },
    { id: '4680', seatSection: 'F', seatRow: '3', seatNumber: '55', holderName: 'Kavita Pillai', gate: 'Gate 2 – South' },
    { id: '5791', seatSection: 'G', seatRow: '7', seatNumber: '20', holderName: 'Suresh Naidu', gate: 'Gate 3 – East' },
    { id: '6802', seatSection: 'H', seatRow: '4', seatNumber: '38', holderName: 'Pooja Trivedi', gate: 'Gate 4 – West' },
    { id: '7913', seatSection: 'A', seatRow: '6', seatNumber: '11', holderName: 'Manoj Bhat', gate: 'Gate 1 – North' },
    { id: '8024', seatSection: 'B', seatRow: '8', seatNumber: '49', holderName: 'Lakshmi Iyer', gate: 'Gate 2 – South' },
    { id: '9135', seatSection: 'C', seatRow: '2', seatNumber: '26', holderName: 'Girish Kamath', gate: 'Gate 3 – East' },
    { id: '0246', seatSection: 'D', seatRow: '9', seatNumber: '5', holderName: 'Shreya Patil', gate: 'Gate 4 – West' },
  ];
}

export default function MockDataPage() {
  const { loading, role, user } = useAuth();
  const [tickets, setTickets] = useState<TicketRow[]>(defaultTickets);
  const [seeding, setSeeding] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);
  const [newRow, setNewRow] = useState<TicketRow>({ id: '', seatSection: 'A', seatRow: '', seatNumber: '', holderName: '', gate: GATE_OPTIONS[0] });

  if (loading) return <LoadingSpinner label="Authorizing..." />;
  if (!user || role !== 'staff') return <Navigate to="/login" replace />;

  const handleAddRow = () => {
    if (!/^\d{4}$/.test(newRow.id)) { alert('Ticket ID must be exactly 4 digits'); return; }
    if (!newRow.holderName || !newRow.seatRow || !newRow.seatNumber) { alert('Fill all fields'); return; }
    if (tickets.find(t => t.id === newRow.id)) { alert(`Ticket #${newRow.id} already in list`); return; }
    setTickets(prev => [...prev, newRow]);
    setNewRow({ id: '', seatSection: 'A', seatRow: '', seatNumber: '', holderName: '', gate: GATE_OPTIONS[0] });
  };

  const handleRemove = (id: string) => setTickets(prev => prev.filter(t => t.id !== id));

  const handleSeed = async () => {
    if (tickets.length === 0) return;
    setSeeding(true);
    setResult(null);
    try {
      const res = await fetch('/api/tickets/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${await user.getIdToken()}` },
        body: JSON.stringify({ tickets }),
      });
      const data = await res.json() as { seeded?: number; error?: string };
      setResult(res.ok
        ? { success: true, message: `✅ Successfully seeded ${data.seeded} tickets into Firebase.` }
        : { success: false, message: `❌ ${data.error ?? 'Failed to seed tickets'}` }
      );
    } catch (err) {
      setResult({ success: false, message: '❌ Network error. Please try again.' });
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="md-container" style={{ paddingTop: '100px', paddingBottom: '60px', maxWidth: '1000px' }}>
      <header style={{ marginBottom: '40px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
          <span className="material-symbols-outlined" style={{ color: 'var(--md-primary)', fontSize: '32px' }}>database</span>
          <h1 style={{ font: 'var(--md-headline-md)', margin: 0 }}>Ticket Data Seeder</h1>
        </div>
        <p style={{ color: 'var(--md-on-surface-variant)' }}>
          Add mock ticket data for testing. Once seeded, attendees can log in with these 4-digit ticket numbers.
        </p>
      </header>

      {/* Add new ticket row */}
      <div className="md-card" style={{ padding: '24px', marginBottom: '24px', borderRadius: '20px' }}>
        <h2 style={{ font: 'var(--md-title-md)', marginBottom: '16px' }}>Add Ticket</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px', marginBottom: '16px' }}>
          <div>
            <label className="form-label" htmlFor="new-id">Ticket # (4 digits)</label>
            <input id="new-id" className="form-input" type="text" maxLength={4} placeholder="e.g. 1234"
              value={newRow.id} onChange={e => setNewRow(p => ({ ...p, id: e.target.value.replace(/\D/g, '') }))} />
          </div>
          <div>
            <label className="form-label" htmlFor="new-name">Holder Name</label>
            <input id="new-name" className="form-input" type="text" placeholder="Full name"
              value={newRow.holderName} onChange={e => setNewRow(p => ({ ...p, holderName: e.target.value }))} />
          </div>
          <div>
            <label className="form-label" htmlFor="new-section">Section</label>
            <select id="new-section" className="form-input"
              value={newRow.seatSection} onChange={e => setNewRow(p => ({ ...p, seatSection: e.target.value }))}>
              {SECTIONS.map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="form-label" htmlFor="new-row">Row</label>
            <input id="new-row" className="form-input" type="text" placeholder="e.g. 5"
              value={newRow.seatRow} onChange={e => setNewRow(p => ({ ...p, seatRow: e.target.value }))} />
          </div>
          <div>
            <label className="form-label" htmlFor="new-seat">Seat #</label>
            <input id="new-seat" className="form-input" type="text" placeholder="e.g. 12"
              value={newRow.seatNumber} onChange={e => setNewRow(p => ({ ...p, seatNumber: e.target.value }))} />
          </div>
          <div>
            <label className="form-label" htmlFor="new-gate">Gate</label>
            <select id="new-gate" className="form-input"
              value={newRow.gate} onChange={e => setNewRow(p => ({ ...p, gate: e.target.value }))}>
              {GATE_OPTIONS.map(g => <option key={g}>{g}</option>)}
            </select>
          </div>
        </div>
        <button className="btn-outlined" onClick={handleAddRow}>
          <span className="material-symbols-outlined">add</span> Add to List
        </button>
      </div>

      {/* Tickets Table */}
      <div className="md-card" style={{ borderRadius: '20px', overflow: 'hidden', marginBottom: '24px' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--md-outline-variant)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ font: 'var(--md-title-md)', margin: 0 }}>Tickets to Seed ({tickets.length})</h2>
          <button className="btn-text" onClick={() => setTickets(defaultTickets())} style={{ fontSize: '13px' }}>Reset to defaults</button>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="mock-table" aria-label="Tickets to seed">
            <thead>
              <tr>
                <th>Ticket #</th><th>Holder</th><th>Section</th><th>Row</th><th>Seat</th><th>Gate</th><th></th>
              </tr>
            </thead>
            <tbody>
              {tickets.map(t => (
                <tr key={t.id}>
                  <td><code className="ticket-code">#{t.id}</code></td>
                  <td>{t.holderName}</td>
                  <td>{t.seatSection}</td>
                  <td>{t.seatRow}</td>
                  <td>{t.seatNumber}</td>
                  <td>{t.gate}</td>
                  <td>
                    <button className="btn-icon-sm" onClick={() => handleRemove(t.id)} aria-label={`Remove ticket ${t.id}`}>
                      <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>delete</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Seed Button */}
      {result && (
        <div className={`seed-result ${result.success ? 'seed-result--success' : 'seed-result--error'}`} role="status">
          {result.message}
        </div>
      )}
      <div style={{ display: 'flex', gap: '16px' }}>
        <button
          className="btn-filled"
          style={{ flex: 2, height: '56px', fontSize: '16px', fontWeight: '700' }}
          onClick={handleSeed}
          disabled={seeding || tickets.length === 0}
        >
          {seeding ? 'Seeding…' : `🚀 Seed ${tickets.length} Tickets to DB`}
        </button>
        <button
          className="btn-filled"
          style={{ flex: 1, height: '56px', fontSize: '16px', fontWeight: '700', background: 'var(--md-secondary)', color: 'white' }}
          onClick={async () => {
            if (!confirm('This will create or reset passwords for all demo accounts (staff, police, ambulance, volunteer, attendee) to "password123". Continue?')) return;
            setSeeding(true);
            try {
              const res = await fetch('/api/simulate/seed-users', { method: 'POST' });
              const data = await res.json();
              setResult({ success: res.ok, message: data.message || 'Accounts Seeded!' });
            } catch {
              setResult({ success: false, message: 'Failed to seed accounts.' });
            } finally {
              setSeeding(false);
            }
          }}
          disabled={seeding}
        >
          🔑 Seed Demo Accounts
        </button>
      </div>
    </div>
  );
}
