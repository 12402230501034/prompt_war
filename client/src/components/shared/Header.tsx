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
          <span className="logo-icon" aria-hidden="true">🛡️</span>
          <span className="logo-text">CrowdShield</span>
          <span className="logo-live" aria-label="Live updates active">
            <span className="pulse-dot" aria-hidden="true" />
            LIVE
          </span>
        </Link>

        {/* Navigation */}
        <nav className="header-nav" role="navigation" aria-label="Main navigation">
          {(!user || role === 'attendee') && (
            <>
              <Link to="/" className={`nav-link ${isActive('/') ? 'nav-link--active' : ''}`}>Venue Map</Link>
              <Link to="/navigate" className={`nav-link ${isActive('/navigate') ? 'nav-link--active' : ''}`}>Navigate</Link>
            </>
          )}

          {role === 'staff' && (
            <Link to="/staff" className={`nav-link nav-link--staff ${isActive('/staff') ? 'nav-link--active' : ''}`}>Command Center</Link>
          )}

          {(role === 'police' || role === 'ambulance' || role === 'volunteer') && (
            <Link to="/ops" className={`nav-link nav-link--staff ${isActive('/ops') ? 'nav-link--active' : ''}`}>Ops Feed</Link>
          )}

          {user ? (
            <button className="nav-button" onClick={signOut}>Sign Out</button>
          ) : (
            <Link to="/login" className={`nav-link nav-link--staff ${isActive('/login') ? 'nav-link--active' : ''}`}>Login</Link>
          )}
        </nav>
      </div>
    </header>
  );
}
