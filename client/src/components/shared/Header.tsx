import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

/**
 * CrowdShield Top App Bar — Material Design 3
 * Role-aware navigation for Tactical Operations and Attendees.
 */
export default function Header() {
  const { user, role, signOut } = useAuth();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="app-header" role="banner">
      <div className="header-inner">
        {/* Logo */}
        <Link to="/" className="header-logo" aria-label="CrowdShield home">
          <div className="logo-icon" style={{ 
            background: 'linear-gradient(135deg, #1A73E8, #4285F4)',
            borderRadius: '12px',
            boxShadow: '0 2px 4px rgba(66, 133, 244, 0.3)'
          }}>🛡️</div>
          <span className="logo-text" style={{ fontWeight: 500, letterSpacing: '-0.02em', fontSize: '1.25rem' }}>CrowdShield</span>
          <span className="logo-live" style={{ 
            background: '#E6F4EA', 
            color: '#1E8E3E', 
            borderRadius: '100px',
            padding: '2px 12px',
            fontSize: '0.75rem',
            fontWeight: 600
          }}>
            <span className="pulse-dot" style={{ background: '#1E8E3E' }} />
            LIVE
          </span>
        </Link>

        {/* Navigation */}
        <nav className="header-nav" style={{ gap: '12px' }}>
          {(!user || role === 'attendee') && (
            <>
              <Link to="/" className={`nav-link ${isActive('/') ? 'nav-link--active' : ''}`} style={{ borderRadius: '100px' }}>Venue Map</Link>
              <Link to="/navigate" className={`nav-link ${isActive('/navigate') ? 'nav-link--active' : ''}`} style={{ borderRadius: '100px' }}>Navigate</Link>
            </>
          )}

          {role === 'staff' && (
            <Link to="/staff" className={`nav-link nav-link--staff ${isActive('/staff') ? 'nav-link--active' : ''}`} style={{ borderRadius: '100px' }}>Command Center</Link>
          )}

          {(role === 'police' || role === 'ambulance' || role === 'volunteer') && (
            <Link to="/ops" className={`nav-link nav-link--staff ${isActive('/ops') ? 'nav-link--active' : ''}`} style={{ borderRadius: '100px' }}>Ops Feed</Link>
          )}

          {user ? (
            <button className="nav-button" onClick={signOut} style={{ borderRadius: '100px', fontWeight: 500 }}>Sign Out</button>
          ) : (
            <Link to="/login" className={`nav-link nav-link--active`} style={{ borderRadius: '100px', background: '#1A73E8', color: 'white' }}>Login</Link>
          )}
        </nav>
      </div>
    </header>
  );
}
