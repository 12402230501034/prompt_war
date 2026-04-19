import { useState, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useZones } from '../../context/ZoneContext';
import { useNavigate } from 'react-router-dom';

/**
 * Staff login form with email/password Firebase Auth.
 * Conditional demo credentials display when simulation is active.
 */
export default function LoginForm() {
  const { signIn, error: authError, loading } = useAuth();
  const { isSimulating } = useZones();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!email || !password) {
      setFormError('Please enter both email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await signIn(email, password);
      navigate('/');
    } catch (err) {
      setFormError('Invalid email or password. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="login-section" aria-label="Staff login">
      <div className="login-card">
        <div className="login-header">
          <span className="login-icon" aria-hidden="true">🛡️</span>
          <h2 className="login-title">CrowdShield Login</h2>
          <p className="login-subtitle">
            Sign in to access your tactical operations dashboard
          </p>
        </div>

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          {(formError || authError) && (
            <div className="login-error" role="alert">
              <span aria-hidden="true">⚠️</span> {formError || authError}
            </div>
          )}

          <div className="login-form__field">
            <label htmlFor="login-email" className="login-form__label">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              className="login-form__input"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="operator@crowdshield.app"
              required
              aria-required="true"
              autoComplete="email"
              disabled={submitting}
            />
          </div>

          <div className="login-form__field">
            <label htmlFor="login-password" className="login-form__label">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              className="login-form__input"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
              aria-required="true"
              autoComplete="current-password"
              disabled={submitting}
            />
          </div>

          <button
            type="submit"
            className="login-form__submit"
            disabled={submitting || loading}
            aria-busy={submitting}
          >
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        {isSimulating && (
          <div className="md-card" style={{ 
            marginTop: '32px', 
            background: 'var(--md-surface-container-high)',
            padding: '20px', 
            borderRadius: '16px',
            border: '1px solid var(--md-outline-variant)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', color: 'var(--md-primary)' }}>
              <span className="material-symbols-outlined">info</span>
              <span style={{ font: 'var(--md-title-small)' }}>Demo Navigation (Simulation Active)</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr', gap: '4px', font: 'var(--md-body-sm)' }}>
              <strong>Admin:</strong><span>staff@crowdshield.app</span>
              <strong>Police:</strong><span>police@crowdshield.app</span>
              <strong>Ambu:</strong><span>ambulance@crowdshield.app</span>
              <strong>Volun:</strong><span>volunteer@crowdshield.app</span>
              <strong>User:</strong><span>attendee@crowdshield.app</span>
            </div>
            <div style={{ marginTop: '12px', paddingTop: '8px', borderTop: '1px solid var(--md-outline-variant)', fontSize: '11px', textAlign: 'center' }}>
              Password: <code>password123</code>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
