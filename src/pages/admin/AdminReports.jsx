import { useEffect, useState } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../firebase/config';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line,
} from 'recharts';

const COLORS = ['#d32f2f', '#1565c0', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];

export default function AdminReports() {
  const [data, setData] = useState({
    sellers: 0, buyers: 0, products: 0, orders: 0, revenue: 0,
    ordersByStatus: [], monthlySales: [], topSellers: [], categoryDist: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [usersSnap, productsSnap, ordersSnap, catsSnap] = await Promise.all([
        getDocs(collection(db, 'users')),
        getDocs(collection(db, 'products')),
        getDocs(collection(db, 'orders')),
        getDocs(collection(db, 'categories')),
      ]);

      const users = usersSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      const orders = ordersSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      const products = productsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      const cats = catsSnap.docs.reduce((m, d) => { m[d.id] = d.data().name; return m; }, {});

      const revenue = orders.reduce((s, o) => s + (o.totalAmount || 0), 0);

      const statusMap = {};
      orders.forEach(o => { statusMap[o.status] = (statusMap[o.status] || 0) + 1; });
      const ordersByStatus = Object.entries(statusMap).map(([name, value]) => ({ name, value }));

      const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
      const monthlySales = months.map((month, i) => ({
        month,
        revenue: orders.filter(o => {
          const d = o.createdAt?.toDate?.() || new Date(0);
          return d.getMonth() === i && d.getFullYear() === new Date().getFullYear();
        }).reduce((s, o) => s + (o.totalAmount || 0), 0),
      }));

      const sellerRevenue = {};
      orders.forEach(o => {
        o.items?.forEach(item => {
          sellerRevenue[item.sellerId] = (sellerRevenue[item.sellerId] || 0) + (item.price * item.quantity);
        });
      });
      const topSellers = Object.entries(sellerRevenue)
        .map(([id, revenue]) => ({ name: users.find(u => u.id === id)?.name || id.slice(0, 8), revenue }))
        .sort((a, b) => b.revenue - a.revenue).slice(0, 5);

      const catDist = {};
      products.forEach(p => {
        const name = cats[p.categoryId] || 'Other';
        catDist[name] = (catDist[name] || 0) + 1;
      });
      const categoryDist = Object.entries(catDist).map(([name, value]) => ({ name, value }));

      setData({
        sellers: users.filter(u => u.role === 'seller').length,
        buyers: users.filter(u => u.role === 'buyer').length,
        products: products.length, orders: orders.length, revenue,
        ordersByStatus, monthlySales, topSellers, categoryDist,
      });
      setLoading(false);
    }
    load();
  }, []);

  if (loading) return <div className="page-loading">Generating reports...</div>;

  return (
    <div className="page">
      <h1 className="page-title">Admin Reports</h1>
      <p className="page-subtitle">Complete platform analytics</p>

      <div className="stats-grid">
        {[
          { label: 'Total Sellers', value: data.sellers, icon: '🏪', color: '#3b82f6' },
          { label: 'Total Buyers', value: data.buyers, icon: '👥', color: '#10b981' },
          { label: 'Total Products', value: data.products, icon: '📦', color: '#f59e0b' },
          { label: 'Total Orders', value: data.orders, icon: '📋', color: '#8b5cf6' },
          { label: 'Total Revenue', value: `₹${data.revenue.toLocaleString()}`, icon: '💰', color: '#d32f2f' },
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

      <div className="charts-grid">
        <div className="chart-card">
          <h3 className="chart-title">Monthly Revenue (₹)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data.monthlySales}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip formatter={v => `₹${v.toLocaleString()}`} />
              <Bar dataKey="revenue" fill="#d32f2f" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <h3 className="chart-title">Orders by Status</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={data.ordersByStatus} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                {data.ordersByStatus.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <h3 className="chart-title">Top Sellers by Revenue</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data.topSellers} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" />
              <YAxis dataKey="name" type="category" width={80} />
              <Tooltip formatter={v => `₹${v.toLocaleString()}`} />
              <Bar dataKey="revenue" fill="#1565c0" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <h3 className="chart-title">Products by Category</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={data.categoryDist} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                {data.categoryDist.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
