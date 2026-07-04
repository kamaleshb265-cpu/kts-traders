import { useEffect, useState } from 'react';
import { doc, getDoc, collection, addDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { sendOrderNotificationToSeller } from '../../utils/emailService';

// ── Order Success Screen ──────────────────────────────────────────────────────
function OrderSuccess({ order, emailResult, onDone }) {
  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 9999, padding: 16,
    }}>
      <div style={{
        background: 'white', borderRadius: 20, padding: '40px 32px',
        maxWidth: 420, width: '100%', textAlign: 'center',
        boxShadow: '0 24px 64px rgba(0,0,0,0.3)',
      }}>
        <div style={{ fontSize: 64, marginBottom: 16 }}>✅</div>
        <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 8, color: '#111827' }}>
          Order Placed!
        </h2>
        <p style={{ color: '#6b7280', fontSize: 15, marginBottom: 20 }}>
          Your order has been successfully placed.
        </p>

        <div style={{ background: '#f9fafb', borderRadius: 12, padding: 16, marginBottom: 20, textAlign: 'left' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ color: '#6b7280', fontSize: 14 }}>Order Number</span>
            <strong style={{ color: '#111827' }}>{order.orderNumber}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ color: '#6b7280', fontSize: 14 }}>Product</span>
            <strong style={{ color: '#111827', fontSize: 13 }}>{order.productName}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#6b7280', fontSize: 14 }}>Total</span>
            <strong style={{ color: '#111827' }}>₹{order.totalAmount.toLocaleString()}</strong>
          </div>
        </div>

        {/* Email notification status */}
        <div style={{
          background: '#ecfdf5', border: '1px solid #a7f3d0',
          borderRadius: 10, padding: '10px 14px', marginBottom: 20, textAlign: 'left',
        }}>
          <p style={{ fontSize: 13, color: '#065f46', fontWeight: 600, marginBottom: 2 }}>
            📧 Seller Notified
          </p>
          <p style={{ fontSize: 12, color: '#047857' }}>
            {emailResult?.method === 'emailjs'
              ? `Email sent to ${emailResult.sellerEmail}`
              : `Notification sent to ${emailResult?.sellerName || 'seller'} (${emailResult?.sellerEmail})`
            }
          </p>
        </div>

        <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 20 }}>
          The seller will process your order shortly. You can track it in <strong>My Orders</strong>.
        </p>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={onDone}
            style={{
              flex: 1, padding: '12px 0', borderRadius: 10, border: 'none',
              background: 'var(--primary, #6366f1)', color: 'white',
              fontWeight: 700, fontSize: 15, cursor: 'pointer',
            }}
          >
            Continue Shopping
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, userProfile } = useAuth();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedImg, setSelectedImg] = useState(0);

  // Order form state
  const [qty, setQty] = useState(1);
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [orderForm, setOrderForm] = useState({
    name: '', phone: '', address: '', city: '', state: 'Tamil Nadu', pincode: '',
  });
  const [placing, setPlacing] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(null);
  const [emailResult, setEmailResult] = useState(null);
  const [orderError, setOrderError] = useState('');

  useEffect(() => {
    async function load() {
      const snap = await getDoc(doc(db, 'products', id));
      if (!snap.exists()) { navigate('/'); return; }
      const p = { id: snap.id, ...snap.data() };
      setProduct(p);

      // Pre-fill buyer name & phone if logged in
      if (userProfile) {
        setOrderForm(f => ({
          ...f,
          name: userProfile.name || '',
          phone: userProfile.phone || '',
        }));
      }
      setLoading(false);
    }
    load();
  }, [id, userProfile]);

  async function handlePlaceOrder(e) {
    e.preventDefault();
    setOrderError('');
    if (!currentUser || !userProfile) return;
    setPlacing(true);

    try {
      // Get seller info
      const sellerSnap = await getDoc(doc(db, 'users', product.sellerId));
      const seller = sellerSnap.exists() ? sellerSnap.data() : {};

      const unitPrice   = product.price - (product.price * (product.discount || 0)) / 100;
      const gstAmount   = unitPrice * (product.gst || 0) / 100;
      const finalUnit   = unitPrice + gstAmount;
      const totalAmount = finalUnit * qty;
      const orderNumber = 'ORD' + String(Date.now()).slice(-5);

      const orderData = {
        orderNumber,
        buyerId:      currentUser.uid,
        buyerName:    userProfile.name,
        buyerEmail:   currentUser.email,
        sellerId:     product.sellerId,
        sellerName:   product.sellerName || seller.name || '',
        sellerEmail:  seller.email || '',
        productId:    product.id,
        productName:  product.name,
        productImage: product.images?.[0] || '',
        quantity:     qty,
        unitPrice:    finalUnit,
        gstRate:      product.gst || 0,
        gstAmount:    gstAmount * qty,
        totalAmount,
        deliveryAddress: {
          name:    orderForm.name,
          phone:   orderForm.phone,
          line1:   orderForm.address,
          city:    orderForm.city,
          state:   orderForm.state,
          pincode: orderForm.pincode,
        },
        status:    'pending',
        createdAt: serverTimestamp(),
      };

      await addDoc(collection(db, 'orders'), orderData);

      // Reduce product stock immediately
      const newStock = Math.max(0, product.stock - qty);
      await updateDoc(doc(db, 'products', product.id), { stock: newStock });
      setProduct(p => ({ ...p, stock: newStock }));

      // Send email to seller
      const emailRes = await sendOrderNotificationToSeller({
        sellerEmail:  seller.email || '',
        sellerName:   product.sellerName || seller.name || 'Seller',
        buyerName:    userProfile.name,
        buyerPhone:   orderForm.phone,
        productName:  product.name,
        quantity:     qty,
        orderNumber,
        totalAmount,
      });
      setEmailResult(emailRes);
      setOrderSuccess({ orderNumber, productName: product.name, totalAmount });
    } catch (err) {
      console.error(err);
      setOrderError('Failed to place order. Please try again.');
    }
    setPlacing(false);
  }

  if (loading) return <div className="page-loading">Loading product...</div>;
  if (!product) return null;

  const discounted = product.price - (product.price * (product.discount || 0)) / 100;
  const gstAmt     = discounted * (product.gst || 0) / 100;
  const finalPrice = discounted + gstAmt;
  const savings    = product.price - discounted;
  const isStaff    = userProfile?.role === 'admin' || userProfile?.role === 'seller';

  return (
    <div className="page">
      {orderSuccess && (
        <OrderSuccess
          order={orderSuccess}
          emailResult={emailResult}
          onDone={() => { setOrderSuccess(null); navigate('/'); }}
        />
      )}

      <button className="btn-back" onClick={() => navigate(-1)}>← Back</button>

      <div className="product-detail-grid">
        {/* Images */}
        <div className="product-detail-images">
          <div className="product-main-img-wrap">
            {product.images?.[selectedImg]
              ? <img src={product.images[selectedImg]} alt={product.name} className="product-main-img" />
              : <div className="product-main-img-placeholder"><span style={{ fontSize: 80 }}>📦</span></div>
            }
          </div>
          {product.images?.length > 1 && (
            <div className="product-thumb-list">
              {product.images.map((img, i) => (
                <img key={i} src={img} alt="" className={`product-thumb ${selectedImg === i ? 'active' : ''}`}
                  onClick={() => setSelectedImg(i)} />
              ))}
            </div>
          )}
        </div>

        {/* Info + Order Box */}
        <div className="product-detail-info">
          <p className="product-detail-category">{product.categoryName}</p>
          <h1 className="product-detail-name">{product.name}</h1>
          <p className="product-detail-brand">Brand: <strong>{product.brand}</strong></p>
          <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 8 }}>
            🏪 Sold by: <strong>{product.sellerName}</strong>
          </p>

          <div style={{ margin: '10px 0' }}>
            {[1,2,3,4,5].map(s => (
              <span key={s} style={{ color: s <= Math.round(product.rating || 0) ? '#f59e0b' : '#d1d5db', fontSize: 18 }}>★</span>
            ))}
            <span style={{ fontSize: 13, color: '#6b7280', marginLeft: 6 }}>({product.reviewCount || 0} reviews)</span>
          </div>

          <div className="product-detail-price-box">
            <span className="product-detail-price">₹{finalPrice.toFixed(0)}</span>
            {product.discount > 0 && (
              <>
                <span className="product-detail-mrp">₹{product.price}</span>
                <span className="badge-discount">{product.discount}% OFF</span>
              </>
            )}
            {savings > 0 && <p style={{ color: '#10b981', fontSize: 14, marginTop: 4 }}>You save ₹{savings.toFixed(0)}!</p>}
            {product.gst > 0 && (
              <span style={{ fontSize: 12, background: '#eff6ff', color: '#1d4ed8', borderRadius: 6, padding: '2px 8px', fontWeight: 600, marginLeft: 8 }}>
                GST {product.gst}% incl.
              </span>
            )}
          </div>

          <div className="product-detail-stock" style={{ marginBottom: 16 }}>
            {product.stock > 10 && <span className="stock-ok">✓ In Stock ({product.stock} available)</span>}
            {product.stock > 0 && product.stock <= 10 && <span className="stock-low-text">⚠️ Only {product.stock} left!</span>}
            {product.stock === 0 && <span className="stock-out-text">✗ Out of Stock</span>}
          </div>

          <div className="product-detail-description" style={{ marginBottom: 20 }}>
            <h3>About this product</h3>
            <p>{product.description || 'No description available.'}</p>
          </div>

          {/* ── Order section ── */}
          {!isStaff && product.stock > 0 && (
            <div style={{
              border: '2px solid var(--primary, #6366f1)',
              borderRadius: 16, padding: 24, background: '#fafafa',
            }}>
              {!currentUser ? (
                // Not logged in
                <div style={{ textAlign: 'center' }}>
                  <p style={{ fontSize: 15, color: '#374151', marginBottom: 16 }}>
                    🔐 Login to place an order
                  </p>
                  <button
                    className="btn btn-primary btn-full"
                    onClick={() => navigate('/login', { state: { redirect: `/product/${id}` } })}
                  >
                    Login to Buy
                  </button>
                </div>
              ) : !showOrderForm ? (
                // Buy Now prompt
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                    <span style={{ fontSize: 14, color: '#374151', fontWeight: 600 }}>Quantity:</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <button
                        onClick={() => setQty(q => Math.max(1, q - 1))}
                        style={{ width: 32, height: 32, borderRadius: 8, border: '1.5px solid #d1d5db', background: 'white', cursor: 'pointer', fontWeight: 700, fontSize: 18 }}
                      >−</button>
                      <span style={{ width: 32, textAlign: 'center', fontWeight: 700, fontSize: 16 }}>{qty}</span>
                      <button
                        onClick={() => setQty(q => Math.min(product.stock, q + 1))}
                        style={{ width: 32, height: 32, borderRadius: 8, border: '1.5px solid #d1d5db', background: 'white', cursor: 'pointer', fontWeight: 700, fontSize: 18 }}
                      >+</button>
                    </div>
                    <span style={{ marginLeft: 'auto', fontSize: 18, fontWeight: 800, color: 'var(--primary, #6366f1)' }}>
                      ₹{(finalPrice * qty).toFixed(0)}
                    </span>
                  </div>
                  <button
                    className="btn btn-primary btn-full btn-lg"
                    onClick={() => setShowOrderForm(true)}
                  >
                    ⚡ Buy Now
                  </button>
                </div>
              ) : (
                // Delivery address form
                <form onSubmit={handlePlaceOrder}>
                  <h3 style={{ marginBottom: 16, fontWeight: 700, fontSize: 17 }}>📍 Delivery Details</h3>

                  {orderError && (
                    <div className="alert alert-error" style={{ marginBottom: 12 }}>{orderError}</div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label">Full Name *</label>
                      <input className="form-input" required value={orderForm.name}
                        onChange={e => setOrderForm(f => ({ ...f, name: e.target.value }))} />
                    </div>
                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label">Phone *</label>
                      <input className="form-input" required value={orderForm.phone}
                        onChange={e => setOrderForm(f => ({ ...f, phone: e.target.value }))} />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Address *</label>
                    <input className="form-input" required placeholder="Street, Area, Landmark"
                      value={orderForm.address}
                      onChange={e => setOrderForm(f => ({ ...f, address: e.target.value }))} />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label">City *</label>
                      <input className="form-input" required value={orderForm.city}
                        onChange={e => setOrderForm(f => ({ ...f, city: e.target.value }))} />
                    </div>
                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label">State</label>
                      <input className="form-input" value={orderForm.state}
                        onChange={e => setOrderForm(f => ({ ...f, state: e.target.value }))} />
                    </div>
                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label">Pincode *</label>
                      <input className="form-input" required value={orderForm.pincode}
                        onChange={e => setOrderForm(f => ({ ...f, pincode: e.target.value }))} />
                    </div>
                  </div>

                  {/* Order summary */}
                  <div style={{ background: 'white', borderRadius: 10, padding: '12px 14px', margin: '16px 0', border: '1px solid #e5e7eb' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 4 }}>
                      <span style={{ color: '#6b7280' }}>Base price × {qty}</span>
                      <span>₹{(discounted * qty).toFixed(0)}</span>
                    </div>
                    {product.gst > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 4 }}>
                        <span style={{ color: '#1d4ed8' }}>GST ({product.gst}%)</span>
                        <span style={{ color: '#1d4ed8' }}>+₹{(gstAmt * qty).toFixed(0)}</span>
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: 16, borderTop: '1px solid #e5e7eb', paddingTop: 8, marginTop: 4 }}>
                      <span>Total Payable</span>
                      <span style={{ color: 'var(--primary, #6366f1)' }}>₹{(finalPrice * qty).toFixed(0)}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 10 }}>
                    <button type="button" className="btn btn-outline"
                      onClick={() => setShowOrderForm(false)} style={{ flex: 1 }}>
                      Back
                    </button>
                    <button type="submit" className="btn btn-primary"
                      disabled={placing} style={{ flex: 2 }}>
                      {placing ? 'Placing Order...' : '✅ Confirm Order'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {product.stock === 0 && !isStaff && (
            <div style={{ padding: 16, background: '#fef2f2', borderRadius: 12, textAlign: 'center', color: '#dc2626', fontWeight: 600 }}>
              ✗ This product is currently out of stock
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
