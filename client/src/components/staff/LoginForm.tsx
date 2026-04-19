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
    <section className="login-section" style={{
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      minHeight: 'calc(100vh - 100px)', padding: '24px'
    }}>
      <div className="login-card" style={{
        maxWidth: '448px', width: '100%', padding: '48px 40px 36px',
        background: '#FFFFFF', borderRadius: '32px',
        border: '1px solid #DADCE0', boxShadow: 'none',
        textAlign: 'center'
      }}>
        <div className="login-header" style={{ marginBottom: '32px' }}>
          <div style={{
            width: '48px', height: '48px', margin: '0 auto 16px',
            background: 'linear-gradient(135deg, #1A73E8, #4285F4)',
            borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '24px'
          }}>🛡️</div>
          <h2 style={{ font: 'var(--md-headline-sm)', marginBottom: '8px' }}>Sign in</h2>
          <p style={{ font: 'var(--md-body-lg)', color: '#5F6368' }}>
            Use your CrowdShield tactical account
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          {(formError || authError) && (
            <div className="login-error" style={{
              background: '#FDECEA', color: '#D93025', padding: '12px',
              borderRadius: '8px', marginBottom: '20px', fontSize: '14px',
              textAlign: 'left', border: '1px solid #FAD2CF'
            }}>
              ⚠️ {formError || authError === 'auth/invalid-credential' ? 'Incorrect email or password. Please use @crowdshield.app' : (formError || authError)}
            </div>
          )}

          <div className="login-form__field" style={{ marginBottom: '24px', textAlign: 'left' }}>
            <input
              id="login-email"
              type="email"
              style={{
                width: '100%', height: '56px', padding: '0 16px',
                borderRadius: '8px', border: '1px solid #DADCE0',
                font: 'var(--md-body-lg)', outlineColor: '#1A73E8'
              }}
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Email address (e.g. staff@crowdshield.app)"
              required
              aria-required="true"
              autoComplete="email"
              disabled={submitting}
            />
          </div>

          <div className="login-form__field" style={{ marginBottom: '8px', textAlign: 'left' }}>
            <input
              id="login-password"
              type="password"
              style={{
                width: '100%', height: '56px', padding: '0 16px',
                borderRadius: '8px', border: '1px solid #DADCE0',
                font: 'var(--md-body-lg)', outlineColor: '#1A73E8'
              }}
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Password (password123)"
              required
              aria-required="true"
              autoComplete="current-password"
              disabled={submitting}
            />
          </div>

          <div style={{ marginBottom: '40px', textAlign: 'left' }}>
             <button type="button" style={{ 
               background: 'none', border: 'none', color: '#1A73E8', 
               cursor: 'pointer', fontWeight: 600, padding: 0 
             }}>Forgot password?</button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '40px' }}>
            <button type="button" style={{ 
               background: 'none', border: 'none', color: '#1A73E8', 
               cursor: 'pointer', fontWeight: 600
            }}>Create account</button>
            <button
              type="submit"
              disabled={submitting || loading}
              style={{
                background: '#1A73E8', color: 'white', border: 'none',
                borderRadius: '100px', padding: '10px 24px', font: 'var(--md-label-lg)',
                fontWeight: 600, cursor: 'pointer', transition: 'box-shadow 0.2s'
              }}
            >
              {submitting ? 'Connecting...' : 'Next'}
            </button>
          </div>
        </form>

        {isSimulating && (
          <div style={{ 
            marginTop: '48px', 
            background: '#F8F9FA',
            padding: '24px', 
            borderRadius: '24px',
            border: '1px solid #DADCE0',
            textAlign: 'left'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px', color: '#1A73E8' }}>
              <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>verified_user</span>
              <span style={{ fontSize: '14px', fontWeight: 600 }}>Quick Login (Demo Accounts)</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {[
                { role: 'Admin (Staff)', email: 'staff@crowdshield.app' },
                { role: 'Police Force', email: 'police@crowdshield.app' },
                { role: 'Ambulance', email: 'ambulance@crowdshield.app' },
                { role: 'Volunteer', email: 'volunteer@crowdshield.app' },
                { role: 'Attendee', email: 'attendee@crowdshield.app' }
              ].map(u => (
                <button
                  key={u.email}
                  onClick={() => { setEmail(u.email); setPassword('password123'); }}
                  style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '8px 16px', borderRadius: '12px', background: '#FFFFFF',
                    border: '1px solid #DADCE0', cursor: 'pointer', font: 'var(--md-body-sm)'
                  }}
                >
                  <span style={{ fontWeight: 600, color: '#202124' }}>{u.role}</span>
                  <span style={{ color: '#1A73E8' }}>{u.email}</span>
                </button>
              ))}
              <div style={{ marginTop: '8px', fontSize: '11px', color: '#5F6368', textAlign: 'center' }}>
                Password: <strong>password123</strong>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
