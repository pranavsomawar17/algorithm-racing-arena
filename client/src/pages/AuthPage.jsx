import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogIn, Sparkles, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { isDemoMode } from '../demo/demoConfig';

export default function AuthPage({ mode = 'login' }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const demo = isDemoMode();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/dashboard';

  const [form, setForm] = useState({
    username: '',
    email: '',
    emailOrUsername: '',
    password: '',
    preferredLanguage: 'javascript',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (isRegister) {
        await register({
          username: form.username,
          email: form.email,
          password: form.password,
          preferredLanguage: form.preferredLanguage,
        });
      } else {
        await login({
          emailOrUsername: form.emailOrUsername,
          password: form.password,
        });
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-split">
      <div className="auth-showcase">
        <div>
          <span className="codyza-pill">
            <Sparkles size={12} color="#245B85" /> Powered by Codyza
          </span>
          <h2 style={{ margin: '14px 0 8px', fontSize: '1.5rem', color: 'var(--text-primary)' }}>
            {isRegister ? 'Join the Algorithm Racing Arena' : 'Welcome back to the race'}
          </h2>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
            {isRegister
              ? 'Save your rating, track match history, and compete live across synchronized algorithm rooms.'
              : 'Reconnect to active competition rooms, inspect your submission log, and climb the standings.'}
          </p>
        </div>

        <img
          src="/illustrations/authentication.svg"
          alt="Secure player authentication illustration"
        />

        <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
          JWT-secured sessions with automatic Socket.IO reconnection.
        </div>
      </div>

      <div className="auth-form-pane">
        <h1 style={{ margin: '0 0 6px', fontSize: '1.45rem' }}>
          {isRegister ? 'Create racer account' : 'Sign in'}
        </h1>
        <p style={{ margin: '0 0 20px', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
          {isRegister ? 'Choose your handle and default language.' : 'Enter your credentials to continue.'}
        </p>

        {error && <div className="alert alert-error">{error}</div>}
        {demo && (
          <div className="alert alert-info" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Demo Mode active — jump straight in without a backend.</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={async () => {
                await login({ emailOrUsername: 'CodyzaRacer', password: 'demo-password' });
                navigate(redirectTo, { replace: true });
              }}
            >
              1-Click Demo Login
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {isRegister ? (
            <>
              <div className="form-group">
                <label className="form-label" htmlFor="auth-username">
                  Username
                </label>
                <input
                  id="auth-username"
                  className="input"
                  required
                  minLength={3}
                  maxLength={24}
                  placeholder="e.g. AlgoNinja_01"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="auth-email">
                  Email address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  className="input"
                  required
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="auth-lang">
                  Default language
                </label>
                <select
                  id="auth-lang"
                  className="select"
                  value={form.preferredLanguage}
                  onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value })}
                >
                  <option value="javascript">JavaScript (Node.js)</option>
                  <option value="python">Python 3</option>
                </select>
              </div>
            </>
          ) : (
            <div className="form-group">
              <label className="form-label" htmlFor="auth-login-id">
                Email or username
              </label>
              <input
                id="auth-login-id"
                className="input"
                required
                placeholder="username or email"
                value={form.emailOrUsername}
                onChange={(e) => setForm({ ...form, emailOrUsername: e.target.value })}
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="auth-password">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              className="input"
              required
              minLength={6}
              placeholder="At least 6 characters"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: 8 }}
            disabled={submitting}
          >
            {isRegister ? <UserPlus size={16} /> : <LogIn size={16} />}
            {submitting
              ? isRegister
                ? 'Creating account...'
                : 'Signing in...'
              : isRegister
              ? 'Create account'
              : 'Sign in'}
          </button>
        </form>

        <div
          style={{
            marginTop: 18,
            paddingTop: 14,
            borderTop: '1px solid var(--border-subtle)',
            textAlign: 'center',
            fontSize: '0.86rem',
            color: 'var(--text-secondary)',
          }}
        >
          {isRegister ? (
            <>
              Already have an account?{' '}
              <Link to="/login" style={{ color: 'var(--theme-cerulean-deep)', fontWeight: 700 }}>
                Sign in
              </Link>
            </>
          ) : (
            <>
              New to the arena?{' '}
              <Link to="/register" style={{ color: 'var(--theme-cerulean-deep)', fontWeight: 700 }}>
                Create an account
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
