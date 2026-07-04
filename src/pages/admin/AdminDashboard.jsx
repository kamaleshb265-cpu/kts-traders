import { useEffect, useState } from 'react';
import { collection, getDocs, query, where, orderBy, limit } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';

export default function AdminDashboard() {
  const [stats, setStats] = useState({ sellers: 0, buyers: 0, products: 0, orders: 0, revenue: 0 });
  const [recentOrders, setRecentOrders] = useState([]);
  const [monthlySales, setMonthlySales] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [sellersSnap, buyersSnap, productsSnap, ordersSnap] = await Promise.all([
          getDocs(query(collection(db, 'users'), where('role', '==', 'seller'))),
          getDocs(query(collection(db, 'users'), where('role', '==', 'buyer'))),
          getDocs(collection(db, 'products')),
          getDocs(collection(db, 'orders')),
        ]);

        const orders = ordersSnap.docs.map(d => ({ id: d.id, ...d.data() }));
        const revenue = orders.reduce((s, o) => s + (o.totalAmount || 0), 0);

        setStats({
          sellers: sellersSnap.size,
          buyers: buyersSnap.size,
          products: productsSnap.size,
          orders: ordersSnap.size,
          revenue,
        });

        setRecentOrders(orders.slice(0, 5));

        // Build monthly data
        const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
        const monthly = months.map((m, i) => ({
          month: m,
          sales: orders.filter(o => {
            const d = o.createdAt?.toDate?.() || new Date(o.createdAt || 0);
            return d.getMonth() === i && d.getFullYear() === new Date().getFullYear();
          }).reduce((s, o) => s + (o.totalAmount || 0), 0),
          orders: orders.filter(o => {
            const d = o.createdAt?.toDate?.() || new Date(o.createdAt || 0);
            return d.getMonth() === i && d.getFullYear() === new Date().getFullYear();
          }).length,
        }));
        setMonthlySales(monthly);
      } catch (e) {
        console.error(e);
      }
      setLoading(false);
    }
    load();
  }, []);

  const statCards = [
    { label: 'Total Sellers', value: stats.sellers, icon: '🏪', color: '#3b82f6' },
    { label: 'Total Buyers', value: stats.buyers, icon: '👥', color: '#10b981' },
    { label: 'Total Products', value: stats.products, icon: '📦', color: '#f59e0b' },
    { label: 'Total Orders', value: stats.orders, icon: '📋', color: '#8b5cf6' },
    { label: 'Total Revenue', value: `₹${stats.revenue.toLocaleString()}`, icon: '💰', color: '#ef4444' },
  ];

  if (loading) return <div className="page-loading">Loading dashboard...</div>;

  return (
    <div className="page">
      <h1 className="page-title">Admin Dashboard</h1>
      <p className="page-subtitle">Overview of your KTS Traders platform</p>

      <div className="stats-grid">
        {statCards.map(c => (
          <div key={c.label} className="stat-card" style={{ borderLeft: `4px solid ${c.color}` }}>
            <div className="stat-icon" style={{ background: c.color + '20', color: c.color }}>{c.icon}</div>
            <div>
              <p className="stat-value">{c.value}</p>
              <p className="stat-label">{c.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="charts-grid">
        <div className="chart-card">
          <h3 className="chart-title">Monthly Revenue (₹)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={monthlySales}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip formatter={v => `₹${v.toLocaleString()}`} />
              <Bar dataKey="sales" fill="#d32f2f" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <h3 className="chart-title">Monthly Orders</h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={monthlySales}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="orders" stroke="#1565c0" strokeWidth={2} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <h3 className="card-title">Recent Orders</h3>
        {recentOrders.length === 0 ? (
          <p className="empty-text">No orders yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Buyer</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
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
