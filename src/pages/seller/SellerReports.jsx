import { useEffect, useState } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#d32f2f', '#8b5cf6'];

export default function SellerReports() {
  const { currentUser } = useAuth();
  const [data, setData] = useState({ totalProducts: 0, totalOrders: 0, revenue: 0, buyers: [], monthlySales: [], dailySales: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      if (!currentUser) return;
      const [prodSnap, ordersSnap] = await Promise.all([
        getDocs(query(collection(db, 'products'), where('sellerId', '==', currentUser.uid))),
        getDocs(query(collection(db, 'orders'), where('sellerIds', 'array-contains', currentUser.uid))),
      ]);

      const orders = ordersSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      const myItems = (order) => (order.items || []).filter(i => i.sellerId === currentUser.uid);
      const revenue = orders.reduce((s, o) => s + myItems(o).reduce((ss, i) => ss + i.price * i.quantity, 0), 0);

      // Unique buyers
      const buyerMap = {};
      orders.forEach(o => {
        if (!buyerMap[o.buyerId]) {
          const spent = myItems(o).reduce((s, i) => s + i.price * i.quantity, 0);
          buyerMap[o.buyerId] = { name: o.buyerName || 'Unknown', spent, orders: 1 };
        } else {
          buyerMap[o.buyerId].spent += myItems(o).reduce((s, i) => s + i.price * i.quantity, 0);
          buyerMap[o.buyerId].orders += 1;
        }
      });
      const buyers = Object.values(buyerMap).sort((a, b) => b.spent - a.spent);

      const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
      const monthlySales = months.map((month, i) => ({
        month,
        revenue: orders.filter(o => {
          const d = o.createdAt?.toDate?.() || new Date(0);
          return d.getMonth() === i && d.getFullYear() === new Date().getFullYear();
        }).reduce((s, o) => s + myItems(o).reduce((ss, i) => ss + i.price * i.quantity, 0), 0),
      }));

      // Last 7 days
      const dailySales = [];
      for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dayLabel = date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' });
        const dayRevenue = orders.filter(o => {
          const d = o.createdAt?.toDate?.() || new Date(0);
          return d.toDateString() === date.toDateString();
        }).reduce((s, o) => s + myItems(o).reduce((ss, i) => ss + i.price * i.quantity, 0), 0);
        dailySales.push({ day: dayLabel, revenue: dayRevenue });
      }

      setData({ totalProducts: prodSnap.size, totalOrders: orders.length, revenue, buyers, monthlySales, dailySales });
      setLoading(false);
    }
    load();
  }, [currentUser]);

  if (loading) return <div className="page-loading">Generating reports...</div>;

  return (
    <div className="page">
      <h1 className="page-title">Seller Reports</h1>

      <div className="stats-grid">
        {[
          { label: 'Products Sold', value: data.totalProducts, icon: '📦', color: '#3b82f6' },
          { label: 'Total Orders', value: data.totalOrders, icon: '📋', color: '#8b5cf6' },
          { label: 'Total Revenue', value: `₹${data.revenue.toLocaleString()}`, icon: '💰', color: '#10b981' },
          { label: 'Unique Buyers', value: data.buyers.length, icon: '👥', color: '#f59e0b' },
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
          <h3 className="chart-title">Monthly Sales (₹)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data.monthlySales}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip formatter={v => `₹${v.toLocaleString()}`} />
              <Bar dataKey="revenue" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <h3 className="chart-title">Last 7 Days Sales</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data.dailySales}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="day" />
              <YAxis />
              <Tooltip formatter={v => `₹${v.toLocaleString()}`} />
              <Bar dataKey="revenue" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <h3 className="card-title">Buyer List</h3>
        {data.buyers.length === 0 ? (
          <p className="empty-text">No buyers yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>#</th><th>Buyer Name</th><th>Total Orders</th><th>Total Spent</th></tr></thead>
              <tbody>
                {data.buyers.map((b, i) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td>
                      <div className="user-cell">
                        <div className="user-avatar" style={{ background: '#10b98120', color: '#10b981' }}>{b.name[0]}</div>
                        {b.name}
                      </div>
                    </td>
                    <td>{b.orders}</td>
                    <td><strong>₹{b.spent.toLocaleString()}</strong></td>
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
