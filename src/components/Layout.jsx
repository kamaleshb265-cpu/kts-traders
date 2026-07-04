import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useNavigate } from 'react-router-dom';

export default function Layout() {
  const { userProfile, logout } = useAuth();
  const { cartCount } = useCart();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="layout">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <div className={`sidebar-wrapper ${sidebarOpen ? 'open' : ''}`}>
        <Sidebar role={userProfile?.role} onClose={() => setSidebarOpen(false)} />
      </div>

      {/* Main */}
      <div className="layout-main">
        {/* Top Navbar */}
        <header className="topbar">
          <button className="topbar-menu-btn" onClick={() => setSidebarOpen(true)}>☰</button>
          <div className="topbar-title">
            <span style={{ color: 'var(--primary)', fontWeight: 800, fontSize: 20 }}>KTS Traders</span>
            <span style={{ color: '#555', fontSize: 14, marginLeft: 8 }}>Online Store</span>
          </div>
          <div className="topbar-actions">
            {userProfile?.role === 'buyer' && (
              <button className="topbar-cart-btn" onClick={() => navigate('/cart')}>
                🛒
                {cartCount > 0 && <span className="topbar-cart-badge">{cartCount}</span>}
              </button>
            )}
            <div className="topbar-user">
              <span className="topbar-user-avatar">{userProfile?.name?.[0]?.toUpperCase() || 'U'}</span>
              <span className="topbar-user-name">{userProfile?.name}</span>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="layout-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
