import { useEffect, useState } from 'react';
import { collection, getDocs, query, where, doc, updateDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';

const ALL_STATUSES = ['pending', 'accepted', 'packed', 'shipped', 'delivered'];

const STATUS_COLOR = {
  pending:   '#f59e0b',
  accepted:  '#3b82f6',
  packed:    '#8b5cf6',
  shipped:   '#06b6d4',
  delivered: '#10b981',
};

export default function SellerOrders() {
  const { currentUser } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [expanded, setExpanded] = useState(null);
  const [updating, setUpdating] = useState(null);

  useEffect(() => {
    async function load() {
      if (!currentUser) return;
      // Query by sellerId (string field — single product per order)
      const snap = await getDocs(
        query(collection(db, 'orders'), where('sellerId', '==', currentUser.uid))
      );
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }))
        .sort((a, b) => {
          const da = a.createdAt?.toDate?.() || new Date(0);
          const db2 = b.createdAt?.toDate?.() || new Date(0);
          return db2 - da;
        });
      setOrders(list);
      setLoading(false);
    }
    load();
  }, [currentUser]);

  async function updateStatus(orderId, status) {
    setUpdating(orderId);
    await updateDoc(doc(db, 'orders', orderId), { status });
    setOrders(o => o.map(x => x.id === orderId ? { ...x, status } : x));
    setUpdating(null);
  }

  const filtered = filterStatus ? orders.filter(o => o.status === filterStatus) : orders;

  if (loading) return <div className="page-loading">Loading orders...</div>;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Received Orders</h1>
          <p className="page-subtitle">{orders.length} total orders</p>
        </div>
      </div>

      {/* Status Filter */}
      <div className="status-pills" style={{ marginBottom: 20 }}>
        {['', ...ALL_STATUSES].map(s => (
          <button
            key={s}
            className={`status-pill ${filterStatus === s ? 'active' : ''}`}
            onClick={() => setFilterStatus(s)}
          >
            {s || 'All'} ({s ? orders.filter(o => o.status === s).length : orders.length})
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <span style={{ fontSize: 64 }}>📋</span>
          <h3>{filterStatus ? `No ${filterStatus} orders` : 'No orders yet'}</h3>
          <p>Orders placed by buyers for your products will appear here.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {filtered.map(order => {
            const isExpanded = expanded === order.id;
            const color = STATUS_COLOR[order.status] || '#6b7280';

            return (
              <div key={order.id} className="card" style={{ padding: 0, overflow: 'hidden' }}>

                {/* Header row */}
                <div
                  style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '12px 18px', background: '#fafafa',
                    borderBottom: isExpanded ? '1px solid #f3f4f6' : 'none',
                    cursor: 'pointer', flexWrap: 'wrap', gap: 10,
                  }}
                  onClick={() => setExpanded(isExpanded ? null : order.id)}
                >
                  <div>
                    <span style={{ fontWeight: 700, fontSize: 15 }}>
                      {order.orderNumber || `#${order.id.slice(0, 8)}`}
                    </span>
                    <span style={{ fontSize: 12, color: '#9ca3af', marginLeft: 10 }}>
                      {order.createdAt?.toDate?.()?.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) || ''}
                    </span>
                    <p style={{ fontSize: 13, color: '#374151', marginTop: 3 }}>
                      👤 {order.buyerName} &nbsp;•&nbsp; 📦 {order.productName} × {order.quantity}
                    </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontWeight: 700, color: 'var(--primary, #6366f1)', fontSize: 15 }}>
                      ₹{order.totalAmount?.toLocaleString()}
                    </span>
                    <span style={{
                      padding: '3px 10px', borderRadius: 20, fontSize: 11,
                      fontWeight: 700, background: color + '20', color,
                    }}>
                      {order.status?.toUpperCase()}
                    </span>
                    <span style={{ color: '#9ca3af' }}>{isExpanded ? '▲' : '▼'}</span>
                  </div>
                </div>

                {/* Expanded detail */}
                {isExpanded && (
                  <div style={{ padding: '16px 18px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>

                      {/* Product info */}
                      <div style={{ background: '#f9fafb', borderRadius: 10, padding: 14 }}>
                        <p style={{ fontWeight: 700, fontSize: 13, color: '#374151', marginBottom: 8 }}>📦 Product</p>
                        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                          <div style={{
                            width: 50, height: 50, borderRadius: 8, background: '#e5e7eb',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                          }}>
                            {order.productImage
                              ? <img src={order.productImage} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 8 }} />
                              : <span>📦</span>
                            }
                          </div>
                          <div>
                            <p style={{ fontWeight: 600, fontSize: 14 }}>{order.productName}</p>
                            <p style={{ fontSize: 12, color: '#6b7280' }}>
                              Qty: {order.quantity} × ₹{order.unitPrice?.toFixed(0)}
                            </p>
                            <p style={{ fontWeight: 700, color: '#111827' }}>
                              Total: ₹{order.totalAmount?.toLocaleString()}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Buyer info */}
                      <div style={{ background: '#f9fafb', borderRadius: 10, padding: 14 }}>
                        <p style={{ fontWeight: 700, fontSize: 13, color: '#374151', marginBottom: 8 }}>👤 Buyer</p>
                        <p style={{ fontSize: 14, fontWeight: 600 }}>{order.buyerName}</p>
                        <p style={{ fontSize: 13, color: '#6b7280' }}>{order.buyerEmail}</p>
                        {order.deliveryAddress && (
                          <p style={{ fontSize: 12, color: '#6b7280', marginTop: 6 }}>
                            📍 {order.deliveryAddress.line1}, {order.deliveryAddress.city},
                            {' '}{order.deliveryAddress.state} - {order.deliveryAddress.pincode}
                          </p>
                        )}
                        {order.deliveryAddress?.phone && (
                          <p style={{ fontSize: 12, color: '#6b7280' }}>
                            📞 {order.deliveryAddress.phone}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Update status */}
                    <div style={{
                      display: 'flex', alignItems: 'center', gap: 12,
                      padding: '12px 14px', background: '#eff6ff', borderRadius: 10,
                    }}>
                      <span style={{ fontSize: 14, fontWeight: 600, color: '#1d4ed8' }}>
                        Update Status:
                      </span>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {ALL_STATUSES.map(s => (
                          <button
                            key={s}
                            disabled={order.status === s || updating === order.id}
                            onClick={() => updateStatus(order.id, s)}
                            style={{
                              padding: '6px 14px', borderRadius: 20, border: 'none',
                              fontSize: 12, fontWeight: 600, cursor: order.status === s ? 'default' : 'pointer',
                              background: order.status === s ? (STATUS_COLOR[s] || '#6b7280') : '#e5e7eb',
                              color: order.status === s ? 'white' : '#374151',
                              transition: 'all 0.2s',
                            }}
                          >
                            {updating === order.id && order.status !== s ? '...' : s}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
