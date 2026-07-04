import { useEffect, useState } from 'react';
import { collection, getDocs, doc, updateDoc, orderBy, query } from 'firebase/firestore';
import { db } from '../../firebase/config';

const ORDER_STATUSES = ['pending', 'accepted', 'packed', 'shipped', 'delivered', 'cancelled'];

export default function OrderManagement() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [search, setSearch] = useState('');

  async function load() {
    const snap = await getDocs(collection(db, 'orders'));
    setOrders(snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => {
      const da = a.createdAt?.toDate?.() || new Date(0);
      const db2 = b.createdAt?.toDate?.() || new Date(0);
      return db2 - da;
    }));
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function updateStatus(orderId, status) {
    await updateDoc(doc(db, 'orders', orderId), { status, updatedAt: new Date() });
    setOrders(o => o.map(x => x.id === orderId ? { ...x, status } : x));
  }

  const filtered = orders.filter(o => {
    const matchStatus = !filterStatus || o.status === filterStatus;
    const matchSearch = !search || o.id.includes(search) || o.buyerName?.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const statusCounts = ORDER_STATUSES.reduce((acc, s) => {
    acc[s] = orders.filter(o => o.status === s).length;
    return acc;
  }, {});

  if (loading) return <div className="page-loading">Loading orders...</div>;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Order Management</h1>
          <p className="page-subtitle">{orders.length} total orders</p>
        </div>
      </div>

      {/* Status pills */}
      <div className="status-pills">
        <button className={`status-pill ${!filterStatus ? 'active' : ''}`} onClick={() => setFilterStatus('')}>
          All ({orders.length})
        </button>
        {ORDER_STATUSES.map(s => (
          <button key={s} className={`status-pill status-pill-${s} ${filterStatus === s ? 'active' : ''}`} onClick={() => setFilterStatus(s)}>
            {s} ({statusCounts[s]})
          </button>
        ))}
      </div>

      <div className="card">
        <div className="card-toolbar">
          <input
            className="form-input search-input"
            placeholder="🔍 Search by order ID or buyer..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <span className="chip">{filtered.length} orders</span>
        </div>

        {filtered.length === 0 ? (
          <p className="empty-text">No orders found.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Buyer</th>
                  <th>Items</th>
                  <th>Amount</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Update Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(o => (
                  <tr key={o.id}>
                    <td><code>#{o.id.slice(0, 8)}</code></td>
                    <td>{o.buyerName || 'N/A'}</td>
                    <td>{o.items?.length || 0} items</td>
                    <td><strong>₹{(o.totalAmount || 0).toLocaleString()}</strong></td>
                    <td><span className="badge badge-delivered">{o.paymentMethod || 'COD'}</span></td>
                    <td><span className={`badge badge-${o.status}`}>{o.status}</span></td>
                    <td>{o.createdAt?.toDate?.()?.toLocaleDateString() || 'N/A'}</td>
                    <td>
                      <select
                        className="form-input"
                        style={{ padding: '4px 8px', fontSize: 13 }}
                        value={o.status}
                        onChange={e => updateStatus(o.id, e.target.value)}
                      >
                        {ORDER_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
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
