import { useEffect, useState } from 'react';
import { collection, getDocs, query, where, limit } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';

const KTS_CATEGORIES = [
  { name: 'Vessel Equipment', icon: '⚓', color: '#1565c0' },
  { name: 'Plastic Products', icon: '🪣', color: '#0891b2' },
  { name: 'Home Products',    icon: '🏠', color: '#7c3aed' },
  { name: 'Cleaning Products',icon: '🧹', color: '#059669' },
  { name: 'Utility Products', icon: '🔧', color: '#d97706' },
];

export default function BuyerDashboard() {
  const { userProfile, currentUser } = useAuth();
  const navigate = useNavigate();
  const [recentOrders, setRecentOrders] = useState([]);
  const [totalOrders, setTotalOrders] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      if (!currentUser) return;
      try {
        const snap = await getDocs(
          query(collection(db, 'orders'), where('buyerId', '==', currentUser.uid), limit(5))
        );
        const orders = snap.docs.map(d => ({ id: d.id, ...d.data() }))
          .sort((a, b) => {
            const da = a.createdAt?.toDate?.() || new Date(0);
            const db2 = b.createdAt?.toDate?.() || new Date(0);
            return db2 - da;
          });
        setRecentOrders(orders.slice(0, 5));
        setTotalOrders(snap.size);
      } catch (e) { console.error(e); }
      setLoading(false);
    }
    load();
  }, [currentUser]);

  const STATUS_COLOR = {
    pending: '#f59e0b', accepted: '#3b82f6', packed: '#8b5cf6',
    shipped: '#06b6d4', delivered: '#10b981',
  };

  return (
    <div className="page">
      {/* Welcome Banner */}
      <div className="buyer-banner">
        <div>
          <h1 className="buyer-banner-title">
            Welcome, {userProfile?.name?.split(' ')[0] || 'Buyer'}! 👋
          </h1>
          <p className="buyer-banner-sub">Browse and buy from KTS Traders marketplace</p>
          <button className="btn btn-white" onClick={() => navigate('/')}>
            Shop Now →
          </button>
        </div>
        <div className="buyer-banner-stats">
          <div className="banner-stat">
            <span className="banner-stat-val">{totalOrders}</span>
            <span>Total Orders</span>
          </div>
          <div className="banner-stat">
            <span className="banner-stat-val">
              {recentOrders.filter(o => o.status === 'pending').length}
            </span>
            <span>Pending</span>
          </div>
          <div className="banner-stat">
            <span className="banner-stat-val">
              {recentOrders.filter(o => o.status === 'delivered').length}
            </span>
            <span>Delivered</span>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="quick-actions">
        {[
          { to: '/',        icon: '🛍️', label: 'Shop Now',  color: '#d32f2f' },
          { to: '/orders',  icon: '📋', label: 'My Orders', color: '#1565c0' },
          { to: '/profile', icon: '👤', label: 'Profile',   color: '#7c3aed' },
        ].map(a => (
          <Link key={a.to} to={a.to} className="quick-action-btn" style={{ '--action-color': a.color }}>
            <span className="quick-action-icon">{a.icon}</span>
            <span>{a.label}</span>
          </Link>
        ))}
      </div>

      {/* Shop by Category */}
      <div className="section-header">
        <h2 className="section-title">Shop by Category</h2>
        <Link to="/" className="section-link">View All →</Link>
      </div>
      <div className="category-pills">
        {KTS_CATEGORIES.map(c => (
          <Link
            key={c.name}
            to={`/?category=${encodeURIComponent(c.name)}`}
            className="category-pill"
            style={{ '--pill-color': c.color }}
          >
            <span className="category-pill-icon">{c.icon}</span>
            <span>{c.name}</span>
          </Link>
        ))}
      </div>

      {/* Recent Orders */}
      <div className="section-header" style={{ marginTop: 28 }}>
        <h2 className="section-title">Recent Orders</h2>
        <Link to="/orders" className="section-link">View All →</Link>
      </div>

      {loading ? (
        <p style={{ color: '#9ca3af', fontSize: 14 }}>Loading orders...</p>
      ) : recentOrders.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 32 }}>
          <span style={{ fontSize: 48 }}>📋</span>
          <p style={{ color: '#6b7280', marginTop: 12 }}>No orders yet. Start shopping!</p>
          <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={() => navigate('/')}>
            Browse Products
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {recentOrders.map(order => {
            const color = STATUS_COLOR[order.status] || '#6b7280';
            return (
              <div key={order.id} className="card" style={{ padding: '14px 18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <div>
                    <span style={{ fontWeight: 700, fontSize: 14 }}>
                      {order.orderNumber || `#${order.id.slice(0, 8)}`}
                    </span>
                    <span style={{ fontSize: 12, color: '#9ca3af', marginLeft: 10 }}>
                      {order.createdAt?.toDate?.()?.toLocaleDateString('en-IN') || ''}
                    </span>
                    <p style={{ fontSize: 13, color: '#374151', marginTop: 4 }}>
                      📦 {order.productName} × {order.quantity}
                    </p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{
                      padding: '3px 10px', borderRadius: 20, fontSize: 11,
                      fontWeight: 700, background: color + '20', color,
                    }}>
                      {order.status?.toUpperCase()}
                    </span>
                    <p style={{ fontWeight: 700, marginTop: 4, color: 'var(--primary)' }}>
                      ₹{order.totalAmount?.toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
