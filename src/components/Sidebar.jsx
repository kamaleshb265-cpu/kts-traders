import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const adminLinks = [
  { to: '/admin', label: 'Dashboard', icon: '📊' },
  { to: '/admin/sellers', label: 'Seller Management', icon: '🏪' },
  { to: '/admin/buyers', label: 'Buyer Management', icon: '👥' },
  { to: '/admin/categories', label: 'Category Management', icon: '📂' },
  { to: '/admin/products', label: 'Product Management', icon: '📦' },
  { to: '/admin/orders', label: 'Order Management', icon: '📋' },
  { to: '/admin/reports', label: 'Reports', icon: '📈' },
];

const sellerLinks = [
  { to: '/seller', label: 'Dashboard', icon: '📊' },
  { to: '/seller/products', label: 'My Products', icon: '📦' },
  { to: '/seller/orders', label: 'Orders', icon: '📋' },
  { to: '/seller/reports', label: 'Reports', icon: '📈' },
];

const buyerLinks = [
  { to: '/buyer', label: 'Dashboard', icon: '🏠' },
  { to: '/', label: 'Shop Now', icon: '🛍️' },
  { to: '/orders', label: 'My Orders', icon: '📋' },
  { to: '/profile', label: 'Profile', icon: '👤' },
];

export default function Sidebar({ role, onClose }) {
  const { logout, userProfile } = useAuth();
  const navigate = useNavigate();

  const links = role === 'admin' ? adminLinks : role === 'seller' ? sellerLinks : buyerLinks;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <span className="sidebar-logo-icon">🏪</span>
          <span className="sidebar-logo-text">KTS Traders</span>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-user-avatar">{userProfile?.name?.[0]?.toUpperCase() || 'U'}</div>
          <div>
            <p className="sidebar-user-name">{userProfile?.name || 'User'}</p>
            <p className="sidebar-user-role">{role?.toUpperCase()}</p>
          </div>
        </div>
      </div>

      <nav className="sidebar-nav">
        {links.map(link => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === '/admin' || link.to === '/seller' || link.to === '/buyer'}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={onClose}
          >
            <span className="sidebar-link-icon">{link.icon}</span>
            <span>{link.label}</span>
          </NavLink>
        ))}
      </nav>

      <button className="sidebar-logout" onClick={handleLogout}>
        <span>🚪</span>
        <span>Logout</span>
      </button>
    </aside>
  );
}
