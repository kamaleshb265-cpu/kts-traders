import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '', role: 'buyer' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handle = (field) => (e) => setForm(f => ({ ...f, [field]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm) return setError('Passwords do not match.');
    if (form.password.length < 6) return setError('Password must be at least 6 characters.');
    setLoading(true);
    try {
      await register(form.email, form.password, form.name, form.role, form.phone);
      navigate(form.role === 'seller' ? '/seller' : '/buyer');
    } catch (err) {
      setError(err.message.includes('email-already-in-use')
        ? 'Email already in use. Try logging in.'
        : 'Failed to create account. Please try again.');
    }
    setLoading(false);
  }

  return (
    <div className="auth-page">
      <div className="auth-bg" />
      <div className="auth-card" style={{ maxWidth: 480 }}>
        <div className="auth-logo">
          <span className="auth-logo-icon">🛒</span>
          <h1 className="auth-logo-text">KTS Traders</h1>
        </div>

        <h2 className="auth-title">Create Account</h2>
        <p className="auth-subtitle">Join millions of shoppers</p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input type="text" className="form-input" placeholder="Your full name" value={form.name} onChange={handle('name')} required />
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input type="tel" className="form-input" placeholder="10-digit mobile" value={form.phone} onChange={handle('phone')} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input type="email" className="form-input" placeholder="you@example.com" value={form.email} onChange={handle('email')} required />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Password</label>
              <input type="password" className="form-input" placeholder="Min 6 characters" value={form.password} onChange={handle('password')} required />
            </div>
            <div className="form-group">
              <label className="form-label">Confirm Password</label>
              <input type="password" className="form-input" placeholder="Repeat password" value={form.confirm} onChange={handle('confirm')} required />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Register As</label>
            <div className="role-selector">
              {['buyer', 'seller'].map(role => (
                <label key={role} className={`role-option ${form.role === role ? 'active' : ''}`}>
                  <input type="radio" name="role" value={role} checked={form.role === role} onChange={handle('role')} hidden />
                  <span className="role-icon">{role === 'buyer' ? '🛍️' : '🏪'}</span>
                  <span className="role-label">{role === 'buyer' ? 'Buyer' : 'Seller'}</span>
                  <span className="role-desc">{role === 'buyer' ? 'Shop products' : 'Sell products'}</span>
                </label>
              ))}
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/login" className="auth-link">Sign In</Link>
        </p>
      </div>
    </div>
  );
}
