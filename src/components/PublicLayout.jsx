import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Outlet } from 'react-router-dom';

export default function PublicLayout() {
  const { currentUser, userProfile, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      {/* Top Bar */}
      <header className="public-topbar">
        <div className="public-topbar-inner">

          {/* Logo */}
          <Link to="/" className="public-logo">
            <span>🏪</span>
            <span className="public-logo-text">KTS Traders</span>
            <span className="public-logo-sub">Online Store</span>
          </Link>

          {/* Right side */}
          <div className="public-topbar-right" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>

            {/* Buyer logged in */}
            {currentUser && userProfile?.role === 'buyer' && (
              <>
                <button className="btn btn-white btn-sm" onClick={() => navigate('/orders')}>
                  📋 My Orders
                </button>
                <button className="btn btn-white btn-sm" onClick={() => navigate('/buyer')}>
                  My Account
                </button>
                <button
                  className="btn btn-sm"
                  style={{ background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.7)', fontSize: 12, padding: '4px 10px' }}
                  onClick={logout}
                >
                  Logout
                </button>
              </>
            )}

            {/* Admin or Seller logged in */}
            {currentUser && (userProfile?.role === 'admin' || userProfile?.role === 'seller') && (
              <>
                <button className="btn btn-white btn-sm" onClick={() => {
                  const map = { admin: '/admin', seller: '/seller' };
                  navigate(map[userProfile.role]);
                }}>
                  {userProfile.role === 'admin' ? '⚙️ Admin Panel' : '🏪 Seller Panel'}
                </button>
                <button
                  className="btn btn-sm"
                  style={{ background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.7)', fontSize: 12, padding: '4px 10px' }}
                  onClick={logout}
                >
                  Logout
                </button>
              </>
            )}

            {/* Not logged in — small Admin Login link only */}
            {!currentUser && (
              <Link
                to="/login"
                style={{
                  fontSize: 12,
                  color: 'rgba(255,255,255,0.55)',
                  textDecoration: 'none',
                  padding: '4px 10px',
                  border: '1px solid rgba(255,255,255,0.2)',
                  borderRadius: 6,
                  transition: 'all 0.2s',
                }}
                onMouseOver={e => e.target.style.color = 'white'}
                onMouseOut={e => e.target.style.color = 'rgba(255,255,255,0.55)'}
              >
                🔑 Admin Login
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Page Content */}
      <main>
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="public-footer">
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontWeight: 800, fontSize: 18, color: 'var(--primary)', marginBottom: 4 }}>🏪 KTS Traders</p>
          <p style={{ color: '#9ca3af', fontSize: 13 }}>Quality products at the best prices</p>
          <p style={{ color: '#d1d5db', fontSize: 12, marginTop: 12 }}>© 2026 KTS Traders. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
