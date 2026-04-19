import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Navigate } from 'react-router-dom';
import ZoneControl from './ZoneControl';
import AlertManager from './AlertManager';
import AIRecommendations from './AIRecommendations';
import ComplaintsManager from './ComplaintsManager';
import ErrorBoundary from '../shared/ErrorBoundary';
import LoadingSpinner from '../shared/LoadingSpinner';

type TabKey = 'zones' | 'alerts' | 'complaints' | 'ai';

/**
 * CrowdShield — Operations Control Center (Staff Dashboard)
 * Material Design 3 horizontal tabbed interface.
 */
export default function StaffDashboard() {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<TabKey>('zones');

  if (loading) return <LoadingSpinner label="Authorizing..." />;
  if (!user) return <Navigate to="/staff/login" replace />;

  const tabs: Array<{ key: TabKey; label: string; icon: string }> = [
    { key: 'zones', label: 'Zones', icon: 'monitoring' },
    { key: 'alerts', label: 'Active Alerts', icon: 'notifications_active' },
    { key: 'complaints', label: 'AI Intelligence Tickets', icon: 'support_agent' },
    { key: 'ai', label: 'AI Planning', icon: 'auto_awesome' },
  ];

  return (
    <section className="staff-dashboard" aria-label="Staff operations control center">
      <div className="section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
        <div>
          <h2 className="staff-dashboard__title" style={{ margin: 0 }}>Operations Command</h2>
          <p className="section-subtitle">
            Authenticated via <strong>{user.email}</strong>
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
           <span className="status-badge status-clear">SYSTEMS NOMINAL</span>
        </div>
      </div>

      {/* MD3 Secondary Tabs */}
      <div className="md-card" style={{ marginBottom: '32px', borderRadius: '20px', padding: '4px' }}>
        <div style={{ display: 'flex', gap: '4px' }}>
          {tabs.map(tab => (
            <button
              key={tab.key}
              className={`nav-link ${activeTab === tab.key ? 'nav-link--active' : ''}`}
              style={{ flex: 1, justifyContent: 'center', height: '48px', borderRadius: '16px' }}
              onClick={() => setActiveTab(tab.key)}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="dashboard-panel">
        {activeTab === 'zones' && <ZoneControl />}
        {activeTab === 'alerts' && <AlertManager />}
        {activeTab === 'complaints' && <ComplaintsManager />}
        {activeTab === 'ai' && (
          <ErrorBoundary fallbackMessage="Intelligence engine offline.">
            <AIRecommendations />
          </ErrorBoundary>
        )}
      </div>
    </section>
  );
}
