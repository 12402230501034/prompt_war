import { useState, type FormEvent } from 'react';
import { useZones } from '../../context/ZoneContext';
import { useAlerts } from '../../hooks/useAlerts';
import { createAlert, acknowledgeAlert, resolveAlert } from '../../services/api';
import { formatRelativeTime } from '../../utils/formatters';
import type { Alert, AlertType, AlertSeverity } from '../../types';
import StatusBadge from '../shared/StatusBadge';

/**
 * CrowdShield — Alert Response Center (MD3)
 * Sophisticated fleet management style alert interface.
 */
export default function AlertManager() {
  const { zones } = useZones();
  const { alerts } = useAlerts();

  const [showForm, setShowForm] = useState(false);
  const [newAlert, setNewAlert] = useState({
    zoneId: '',
    type: 'security' as AlertType,
    severity: 'medium' as AlertSeverity,
    description: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const handleCreateAlert = async (e: FormEvent) => {
    e.preventDefault();
    if (!newAlert.zoneId || !newAlert.description.trim()) return;
    setSubmitting(true); setError(null);
    try {
      await createAlert({ ...newAlert, description: newAlert.description.trim() });
      setNewAlert({ zoneId: '', type: 'security', severity: 'medium', description: '' });
      setShowForm(false);
    } catch (err: any) {
      setError(err.message || 'Failed to create alert');
    } finally { setSubmitting(false); }
  };

  const activeAlerts = alerts.filter(a => a.status !== 'resolved');
  const resolvedAlerts = alerts.filter(a => a.status === 'resolved');

  return (
    <div className="alert-manager" aria-label="Alert management">
      <div className="section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h3 className="section-title">Personnel Notification System</h3>
        <button className="btn-filled" onClick={() => setShowForm(!showForm)}>
          <span className="material-symbols-outlined">{showForm ? 'close' : 'add_alert'}</span>
          {showForm ? 'Cancel' : 'New Incident'}
        </button>
      </div>

      {error && (
        <div className="login-error" style={{ marginBottom: '20px' }}>
          <span className="material-symbols-outlined">warning</span> {error}
        </div>
      )}

      {showForm && (
        <div className="md-card" style={{ padding: '24px', marginBottom: '24px' }}>
          <form onSubmit={handleCreateAlert} className="login-form">
            <div className="nav-form__fields">
              <div className="nav-form__field">
                <label className="nav-form__label">Incident Zone</label>
                <select
                  className="nav-form__select"
                  value={newAlert.zoneId}
                  onChange={e => setNewAlert(prev => ({ ...prev, zoneId: e.target.value }))}
                  required
                >
                  <option value="">Select location</option>
                  {zones.map(z => (
                    <option key={z.id} value={z.id}>{z.name}</option>
                  ))}
                </select>
              </div>

              <div className="nav-form__field">
                <label className="nav-form__label">Classification</label>
                <select
                  className="nav-form__select"
                  value={newAlert.type}
                  onChange={e => setNewAlert(prev => ({ ...prev, type: e.target.value as AlertType }))}
                >
                  <option value="medical">Medical Response</option>
                  <option value="security">High Security</option>
                  <option value="maintenance">Maintenance/Ops</option>
                  <option value="overcrowding">Crowd Threshold</option>
                </select>
              </div>

              <div className="nav-form__field">
                <label className="nav-form__label">Urgency</label>
                <select
                  className="nav-form__select"
                  value={newAlert.severity}
                  onChange={e => setNewAlert(prev => ({ ...prev, severity: e.target.value as AlertSeverity }))}
                >
                  <option value="low">Low (Advisory)</option>
                  <option value="medium">Medium (Watch)</option>
                  <option value="high">High (Action Required)</option>
                  <option value="critical">Critical (Immediate Response)</option>
                </select>
              </div>
            </div>

            <div className="login-form__field">
              <label className="nav-form__label">Situation Summary</label>
              <textarea
                className="login-form__input"
                style={{ height: '100px', resize: 'none' }}
                value={newAlert.description}
                onChange={e => setNewAlert(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Enter situation details..."
                required
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '12px' }}>
              <button type="submit" className="btn-filled" disabled={submitting}>
                <span className="material-symbols-outlined">send</span>
                {submitting ? 'Dispatching...' : 'Dispatch Alert'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="alert-list" role="list">
        {activeAlerts.length === 0 && !showForm && (
          <div className="md-card" style={{ padding: '64px', textAlign: 'center', opacity: 0.6 }}>
            <span className="material-symbols-outlined" style={{ fontSize: '48px', color: 'var(--md-clear)', marginBottom: '16px' }}>
              check_circle
            </span>
            <p className="section-subtitle">No active incidents detected. Venue state: Normal.</p>
          </div>
        )}
        {activeAlerts.map(alert => (
          <AlertCard
            key={alert.id}
            alert={alert}
            zones={zones}
            onAcknowledge={() => acknowledgeAlert(alert.id)}
            onResolve={() => resolveAlert(alert.id)}
            isLoading={actionLoading === alert.id}
          />
        ))}
      </div>

      {resolvedAlerts.length > 0 && (
        <details style={{ marginTop: '32px' }}>
          <summary style={{ cursor: 'pointer', padding: '12px', color: 'var(--md-on-surface-variant)', font: 'var(--md-label-lg)' }}>
            Show {resolvedAlerts.length} Historical Records
          </summary>
          <div className="alert-list" style={{ marginTop: '12px', opacity: 0.6 }}>
            {resolvedAlerts.map(alert => (
              <AlertCard key={alert.id} alert={alert} zones={zones} isLoading={false} />
            ))}
          </div>
        </details>
      )}
    </div>
  );
}

function AlertCard({ alert, zones, onAcknowledge, onResolve, isLoading }: any) {
  const zoneName = zones.find((z: any) => z.id === alert.zoneId)?.name ?? 'Unknown Location';
  const typeIcon: Record<string, string> = {
    medical: 'emergency',
    security: 'shield',
    maintenance: 'build',
    overcrowding: 'groups'
  };

  const severityColor = 
    alert.severity === 'critical' ? 'var(--md-critical)' :
    alert.severity === 'high' ? 'var(--md-crowded)' :
    alert.severity === 'medium' ? 'var(--md-moderate)' : 'var(--md-primary)';

  return (
    <div className="md-card" style={{ padding: '20px', marginBottom: '12px', borderLeft: `6px solid ${severityColor}` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <span className="material-symbols-outlined" style={{ color: severityColor }}>{typeIcon[alert.type] || 'warning'}</span>
          <div>
            <div style={{ font: 'var(--md-label-lg)', color: severityColor, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {alert.type} • {alert.severity}
            </div>
            <div style={{ font: 'var(--md-title-sm)', color: 'var(--md-on-surface)' }}>{zoneName}</div>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
           <span className="status-badge status-badge--sm" style={{ background: 'var(--md-surface-2)', color: 'var(--md-on-surface-variant)' }}>
             {alert.status.toUpperCase()}
           </span>
           <span style={{ font: 'var(--md-body-sm)', color: 'var(--md-on-surface-variant)' }}>{formatRelativeTime(alert.createdAt)}</span>
        </div>
      </div>

      <p style={{ font: 'var(--md-body-lg)', color: 'var(--md-on-surface-variant)', marginBottom: '16px', lineHeight: '1.5' }}>
        {alert.description}
      </p>

      {alert.triageAdvice && (
        <div style={{ background: 'var(--md-surface-2)', padding: '12px', borderRadius: '12px', border: '1px solid var(--md-outline-variant)', marginBottom: '16px' }}>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '4px', font: 'var(--md-label-sm)', color: 'var(--md-primary)' }}>
            <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>auto_awesome</span>
            AI RESPONSE PROTOCOL
          </div>
          <p style={{ font: 'var(--md-body-sm)', margin: 0 }}>{alert.triageAdvice}</p>
        </div>
      )}

      {alert.status !== 'resolved' && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          {alert.status === 'active' && onAcknowledge && (
            <button className="btn-tonal" onClick={onAcknowledge} disabled={isLoading}>
              {isLoading ? '...' : 'Acknowledge'}
            </button>
          )}
          {onResolve && (
            <button className="btn-outlined" onClick={onResolve} disabled={isLoading} style={{ borderColor: 'var(--md-clear)', color: 'var(--md-clear)' }}>
              {isLoading ? '...' : 'Resolve Incident'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
