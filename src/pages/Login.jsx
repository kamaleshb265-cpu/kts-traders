import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const { login, resetPassword } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.redirect || null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      // If came from a product page, go back there
      if (redirectTo) {
        navigate(redirectTo);
      }
      // Otherwise RoleRedirect in App.jsx handles the navigation
    } catch {
      setError('Invalid email or password. Please try again.');
    }
    setLoading(false);
  }

  async function handleReset() {
    if (!email) return setError('Enter your email first to reset password.');
    try {
      await resetPassword(email);
      setResetSent(true);
      setError('');
    } catch {
      setError('Failed to send reset email.');
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-bg" />
      <div className="auth-card">

        {/* Back to shop */}
        <div style={{ marginBottom: 16 }}>
          <button
            className="btn-link"
            onClick={() => navigate('/')}
            style={{ fontSize: 13, color: '#6b7280' }}
          >
            ← Back to Store
          </button>
        </div>

        <div className="auth-logo">
          <span className="auth-logo-icon">🏪</span>
          <h1 className="auth-logo-text">KTS Traders</h1>
          <p className="auth-logo-sub">Staff Login Portal</p>
        </div>

        <h2 className="auth-title">Welcome Back</h2>
        <p className="auth-subtitle">Sign in to your account</p>

        {error && <div className="alert alert-error">{error}</div>}
        {resetSent && <div className="alert alert-success">Password reset email sent!</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="form-input"
              placeholder="you@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-input"
              placeholder="Enter your password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
          </div>

          <div style={{ textAlign: 'right', marginBottom: 16 }}>
            <button type="button" className="btn-link" onClick={handleReset}>
              Forgot Password?
            </button>
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        {/* Info box */}
        <div className="auth-info-box">
          <span style={{ fontSize: 20 }}>ℹ️</span>
          <div>
            <p style={{ fontWeight: 600, fontSize: 14, marginBottom: 2 }}>Don't have an account?</p>
            <p style={{ fontSize: 13, color: '#6b7280' }}>
              Accounts are created by the Admin only.<br />
              Contact your store admin to get access.
            </p>
          </div>
        </div>

        {/* Demo credentials */}
        <div style={{ marginTop: 20, padding: 14, background: '#f9fafb', borderRadius: 12, textAlign: 'center' }}>
          <p style={{ fontSize: 12, color: '#9ca3af', marginBottom: 8 }}>Demo Login Credentials</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
            <span>👑 Admin: <strong>admin@ktstraders.com</strong> / <strong>Admin@123</strong></span>
            <span>🏪 Seller: <strong>seller@ktstraders.com</strong> / <strong>Seller@123</strong></span>
            <span>🛍️ Buyer: <strong>buyer@ktstraders.com</strong> / <strong>Buyer@123</strong></span>
          </div>
        </div>
      </div>
    </div>
  );
}
