import { useEffect, useState } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function SellerDashboard() {
  const { currentUser, userProfile } = useAuth();
  const [stats, setStats] = useState({ products: 0, orders: 0, revenue: 0, pendingOrders: 0 });
  const [recentOrders, setRecentOrders] = useState([]);
  const [monthlySales, setMonthlySales] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      if (!currentUser) return;
      try {
        const [prodSnap, ordersSnap] = await Promise.all([
          getDocs(query(collection(db, 'products'), where('sellerId', '==', currentUser.uid))),
          getDocs(query(collection(db, 'orders'), where('sellerIds', 'array-contains', currentUser.uid))),
        ]);

        const orders = ordersSnap.docs.map(d => ({ id: d.id, ...d.data() }));
        const revenue = orders.reduce((s, o) => {
          return s + (o.items || []).filter(i => i.sellerId === currentUser.uid)
            .reduce((ss, i) => ss + (i.price * i.quantity), 0);
        }, 0);

        const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
        const monthly = months.map((month, i) => ({
          month,
          sales: orders.filter(o => {
            const d = o.createdAt?.toDate?.() || new Date(0);
            return d.getMonth() === i;
          }).reduce((s, o) => {
            return s + (o.items || []).filter(i => i.sellerId === currentUser.uid)
              .reduce((ss, i) => ss + (i.price * i.quantity), 0);
          }, 0),
        }));

        setStats({
          products: prodSnap.size,
          orders: orders.length,
          revenue,
          pendingOrders: orders.filter(o => o.status === 'pending').length,
        });
        setRecentOrders(orders.slice(0, 5));
        setMonthlySales(monthly);
      } catch (e) { console.error(e); }
      setLoading(false);
    }
    load();
  }, [currentUser]);

  if (loading) return <div className="page-loading">Loading dashboard...</div>;

  return (
    <div className="page">
      <h1 className="page-title">Welcome, {userProfile?.name}! 👋</h1>
      <p className="page-subtitle">Your seller dashboard</p>

      <div className="stats-grid">
        {[
          { label: 'My Products', value: stats.products, icon: '📦', color: '#3b82f6' },
          { label: 'Total Orders', value: stats.orders, icon: '📋', color: '#8b5cf6' },
          { label: 'Pending Orders', value: stats.pendingOrders, icon: '⏳', color: '#f59e0b' },
          { label: 'Total Revenue', value: `₹${stats.revenue.toLocaleString()}`, icon: '💰', color: '#10b981' },
        ].map(c => (
          <div key={c.label} className="stat-card" style={{ borderLeft: `4px solid ${c.color}` }}>
            <div className="stat-icon" style={{ background: c.color + '20', color: c.color }}>{c.icon}</div>
            <div>
              <p className="stat-value">{c.value}</p>
              <p className="stat-label">{c.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="charts-grid" style={{ gridTemplateColumns: '1fr' }}>
        <div className="chart-card">
          <h3 className="chart-title">Monthly Sales Revenue (₹)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={monthlySales}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip formatter={v => `₹${v.toLocaleString()}`} />
              <Bar dataKey="sales" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <h3 className="card-title">Recent Orders</h3>
        {recentOrders.length === 0 ? (
          <p className="empty-text">No orders yet. Add products to start selling!</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Order ID</th><th>Buyer</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>
              <tbody>
                {recentOrders.map(o => (
                  <tr key={o.id}>
                    <td><code>#{o.id.slice(0, 8)}</code></td>
                    <td>{o.buyerName || 'N/A'}</td>
                    <td>₹{(o.totalAmount || 0).toLocaleString()}</td>
                    <td><span className={`badge badge-${o.status}`}>{o.status}</span></td>
                    <td>{o.createdAt?.toDate?.()?.toLocaleDateString() || 'N/A'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
