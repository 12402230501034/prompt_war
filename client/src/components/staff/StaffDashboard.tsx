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
    <section className="staff-dashboard" style={{ padding: '32px' }}>
      <div className="section-header" style={{ marginBottom: '40px' }}>
        <h1 style={{ font: 'var(--md-display-md)', fontSize: '2.5rem', color: '#202124', marginBottom: '8px' }}>Operations Control</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ font: 'var(--md-body-md)', color: '#5F6368' }}>
            Administrator: <strong>{user.email}</strong>
          </span>
          <div style={{ background: '#E6F4EA', color: '#1E8E3E', padding: '2px 12px', borderRadius: '100px', fontSize: '12px', fontWeight: 600 }}>
             NOMINAL
          </div>
        </div>
      </div>

      {/* Google Console Style Tabs */}
      <div style={{ 
        display: 'flex', gap: '8px', marginBottom: '32px', 
        padding: '4px', background: '#F1F3F4', borderRadius: '16px',
        width: 'fit-content'
      }}>
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '8px', 
              padding: '8px 20px', borderRadius: '12px', border: 'none',
              background: activeTab === tab.key ? '#FFFFFF' : 'transparent',
              color: activeTab === tab.key ? '#1A73E8' : '#5F6368',
              font: 'var(--md-label-lg)', fontWeight: activeTab === tab.key ? 600 : 500,
              cursor: 'pointer', transition: 'all 0.2s',
              boxShadow: activeTab === tab.key ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>{tab.icon}</span>
            {tab.label}
          </button>
        ))}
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
