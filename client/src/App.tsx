import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Header from './components/shared/Header';
import HeroBanner from './components/attendee/HeroBanner';
import ZoneMap from './components/attendee/ZoneMap';
import ZoneStatusCard from './components/attendee/ZoneStatusCard';
import AIChatPanel from './components/attendee/AIChatPanel';
import NavigationPanel from './components/attendee/NavigationPanel';
import StaffDashboard from './components/staff/StaffDashboard';
import OperationsDashboard from './components/staff/OperationsDashboard';
import AttendeeDashboard from './components/attendee/AttendeeDashboard';
import LoginForm from './components/staff/LoginForm';
import SimulationToggle from './components/shared/SimulationToggle';
import MockDataPage from './components/staff/MockDataPage';
import { ZoneProvider, useZones } from './context/ZoneContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import './App.css';

function CinematicLoader() {
  return (
    <div className="cinematic-loader" style={{
      position: 'fixed', inset: 0, zIndex: 10000,
      background: 'var(--md-surface)', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', gap: '24px'
    }}>
      <div className="loader-orbit">
        <div className="orbit-dot"></div>
      </div>
      <div style={{ textAlign: 'center' }}>
        <h2 style={{ font: 'var(--md-headline-sm)', color: 'var(--md-primary)', letterSpacing: '0.1em' }}>SYNCHRONIZING TELEMETRY</h2>
        <p style={{ font: 'var(--md-label-md)', color: 'var(--md-on-surface-variant)', marginTop: '8px' }}>Initializing Narendra Modi Stadium Secure Graph...</p>
      </div>
    </div>
  );
}

function PrivateRoute({ children, allowedRoles }: { children: React.ReactNode, allowedRoles?: string[] }) {
  const { user, role, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && role && !allowedRoles.includes(role)) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function LandingPage() {
  const { zones } = useZones();
  return (
    <main className="attendee-view">
      <HeroBanner />
      <div className="md-container">
        <ZoneMap />
        <section className="grid-layout" style={{ marginTop: '40px' }}>
          <div className="zone-grid">
            {zones.map(zone => <ZoneStatusCard key={zone.id} zone={zone} />)}
          </div>
          <div className="ai-sidebar">
            <AIChatPanel />
          </div>
        </section>
      </div>
    </main>
  );
}

// Redirects users based on their role
function RootRoute() {
  const { user, role, loading } = useAuth();
  if (loading) return null;
  if (!user) return <LandingPage />;
  
  if (role === 'staff') return <Navigate to="/staff" replace />;
  if (role === 'attendee') return <Navigate to="/dashboard" replace />;
  return <Navigate to="/ops" replace />;
}

function App() {
  const [isInitializing, setIsInitializing] = useState(false);

  useEffect(() => {
    const handleInit = () => setIsInitializing(true);
    window.addEventListener('sim-init-start', handleInit);
    return () => window.removeEventListener('sim-init-start', handleInit);
  }, []);

  return (
    <AuthProvider>
      <ZoneProvider>
        <Router>
          <div className="app-shell">
            {isInitializing && <CinematicLoader />}
            <Header />
            <Routes>
              {/* Public/Root Route */}
              <Route path="/" element={<RootRoute />} />
              <Route path="/login" element={<LoginForm />} />
              <Route path="/navigate" element={<NavigationPanel />} />
              
              {/* Role-Specific Private Routes */}
              <Route path="/dashboard" element={<PrivateRoute allowedRoles={['attendee']}><AttendeeDashboard /></PrivateRoute>} />
              <Route path="/staff" element={<PrivateRoute allowedRoles={['staff']}><StaffDashboard /></PrivateRoute>} />
              <Route path="/staff/mock" element={<PrivateRoute allowedRoles={['staff']}><MockDataPage /></PrivateRoute>} />
              <Route path="/ops" element={<PrivateRoute allowedRoles={['police', 'ambulance', 'volunteer']}><OperationsDashboard /></PrivateRoute>} />
              
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <SimulationToggle />
          </div>
        </Router>
      </ZoneProvider>
    </AuthProvider>
  );
}

export default App;
