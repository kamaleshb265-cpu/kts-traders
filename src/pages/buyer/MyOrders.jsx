import { useEffect, useState } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const STATUS_STEPS = ['pending', 'accepted', 'packed', 'shipped', 'delivered'];

const STATUS_COLOR = {
  pending:   '#f59e0b',
  accepted:  '#3b82f6',
  packed:    '#8b5cf6',
  shipped:   '#06b6d4',
  delivered: '#10b981',
};

export default function MyOrders() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');

  useEffect(() => {
    async function load() {
      if (!currentUser) return;
      const snap = await getDocs(query(collection(db, 'orders'), where('buyerId', '==', currentUser.uid)));
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => {
        const da = a.createdAt?.toDate?.() || new Date(0);
        const db2 = b.createdAt?.toDate?.() || new Date(0);
        return db2 - da;
      });
      setOrders(list);
      setLoading(false);
    }
    load();
  }, [currentUser]);

  const filtered = filterStatus ? orders.filter(o => o.status === filterStatus) : orders;

  if (loading) return <div className="page-loading">Loading orders...</div>;

  return (
    <div className="page">
      <h1 className="page-title">My Orders</h1>
      <p className="page-subtitle" style={{ marginBottom: 20 }}>
        Track all your purchases from KTS Traders
      </p>

      {/* Status filter pills */}
      <div className="status-pills" style={{ marginBottom: 20 }}>
        {['', 'pending', 'accepted', 'packed', 'shipped', 'delivered'].map(s => (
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
          <span style={{ fontSize: 80 }}>📋</span>
          <h3>No orders found</h3>
          <p>Your order history will appear here.</p>
          <button className="btn btn-primary" onClick={() => navigate('/')}>
            Start Shopping
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {filtered.map(order => {
            const step = STATUS_STEPS.indexOf(order.status);
            const statusColor = STATUS_COLOR[order.status] || '#6b7280';

            return (
              <div key={order.id} className="card" style={{ padding: 0, overflow: 'hidden' }}>
                {/* Order header */}
                <div style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '14px 20px', borderBottom: '1px solid #f3f4f6',
                  background: '#fafafa',
                }}>
                  <div>
                    <span style={{ fontWeight: 700, fontSize: 15 }}>{order.orderNumber || `#${order.id.slice(0, 8)}`}</span>
                    <span style={{ fontSize: 12, color: '#9ca3af', marginLeft: 12 }}>
                      {order.createdAt?.toDate?.()?.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) || 'N/A'}
                    </span>
                  </div>
                  <span style={{
                    padding: '4px 12px', borderRadius: 20, fontSize: 12, fontWeight: 700,
                    background: statusColor + '20', color: statusColor,
                  }}>
                    {order.status?.toUpperCase()}
                  </span>
                </div>

                <div style={{ padding: '16px 20px' }}>
                  {/* Product info */}
                  <div style={{ display: 'flex', gap: 14, marginBottom: 16, alignItems: 'flex-start' }}>
                    <div style={{
                      width: 64, height: 64, borderRadius: 10, background: '#f3f4f6',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      flexShrink: 0,
                    }}>
                      {order.productImage
                        ? <img src={order.productImage} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 10 }} />
                        : <span style={{ fontSize: 28 }}>📦</span>
                      }
                    </div>
                    <div style={{ flex: 1 }}>
                      <p style={{ fontWeight: 600, fontSize: 15, marginBottom: 4 }}>{order.productName}</p>
                      <p style={{ fontSize: 13, color: '#6b7280' }}>
                        🏪 {order.sellerName} &nbsp;•&nbsp; Qty: {order.quantity} &nbsp;•&nbsp; ₹{order.unitPrice?.toFixed(0)} each
                      </p>
                      <p style={{ fontWeight: 700, fontSize: 16, color: 'var(--primary, #6366f1)', marginTop: 6 }}>
                        Total: ₹{order.totalAmount?.toLocaleString()}
                      </p>
                    </div>
                  </div>

                  {/* Progress tracker */}
                  <div style={{
                    display: 'flex', alignItems: 'center', margin: '16px 0',
                    overflowX: 'auto', gap: 0,
                  }}>
                    {STATUS_STEPS.map((s, i) => (
                      <div key={s} style={{ display: 'flex', alignItems: 'center', flex: 1, minWidth: 60 }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
                          <div style={{
                            width: 28, height: 28, borderRadius: '50%',
                            background: i <= step ? statusColor : '#e5e7eb',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 12, color: i <= step ? 'white' : '#9ca3af',
                            fontWeight: 700, transition: 'all 0.3s',
                          }}>
                            {i < step ? '✓' : i === step ? '●' : i + 1}
                          </div>
                          <span style={{
                            fontSize: 10, marginTop: 4, textAlign: 'center',
                            color: i <= step ? statusColor : '#9ca3af',
                            fontWeight: i === step ? 700 : 400,
                          }}>
                            {s}
                          </span>
                        </div>
                        {i < STATUS_STEPS.length - 1 && (
                          <div style={{
                            height: 2, flex: 1, marginBottom: 16,
                            background: i < step ? statusColor : '#e5e7eb',
                            transition: 'all 0.3s',
                          }} />
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Delivery address */}
                  {order.deliveryAddress && (
                    <div style={{ background: '#f9fafb', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#6b7280' }}>
                      <span style={{ fontWeight: 600, color: '#374151' }}>📍 </span>
                      {order.deliveryAddress.name} • {order.deliveryAddress.phone} •{' '}
                      {order.deliveryAddress.line1}, {order.deliveryAddress.city} - {order.deliveryAddress.pincode}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
