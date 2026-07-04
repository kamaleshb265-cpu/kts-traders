import { useCart } from '../../context/CartContext';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';

export default function Cart() {
  const { cartItems, removeFromCart, updateCartQty, clearCart, cartTotal, cartCount } = useCart();
  const { currentUser, userProfile } = useAuth();
  const navigate = useNavigate();
  const [checkingOut, setCheckingOut] = useState(false);
  const [address, setAddress] = useState({ name: '', phone: '', line1: '', city: '', state: '', pincode: '' });
  const [showCheckout, setShowCheckout] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [placing, setPlacing] = useState(false);

  const handleAddr = (field) => (e) => setAddress(a => ({ ...a, [field]: e.target.value }));

  async function placeOrder(e) {
    e.preventDefault();
    setPlacing(true);
    try {
      const sellerIds = [...new Set(cartItems.map(i => i.sellerId).filter(Boolean))];
      const orderData = {
        buyerId: currentUser.uid,
        buyerName: userProfile?.name,
        sellerIds,
        items: cartItems.map(i => ({
          productId: i.productId || i.id,
          name: i.name,
          price: i.price - (i.price * (i.discount || 0)) / 100,
          quantity: i.quantity,
          image: i.image || '',
          sellerId: i.sellerId,
        })),
        totalAmount: cartTotal,
        deliveryAddress: address,
        paymentMethod,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const orderRef = await addDoc(collection(db, 'orders'), orderData);
      await clearCart();
      navigate('/orders');
      alert(`✅ Order placed successfully! Order ID: #${orderRef.id.slice(0, 8)}`);
    } catch (err) {
      alert('Failed to place order: ' + err.message);
    }
    setPlacing(false);
  }

  if (cartItems.length === 0) {
    return (
      <div className="page">
        <h1 className="page-title">My Cart</h1>
        <div className="empty-state">
          <span style={{ fontSize: 80 }}>🛒</span>
          <h3>Your cart is empty</h3>
          <p>Add some products to get started!</p>
          <button className="btn btn-primary" onClick={() => navigate('/products')}>Shop Now</button>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <h1 className="page-title">My Cart ({cartCount} items)</h1>

      <div className="cart-layout">
        <div className="cart-items">
          {cartItems.map(item => {
            const discounted = item.price - (item.price * (item.discount || 0)) / 100;
            return (
              <div key={item.id} className="cart-item">
                {item.image
                  ? <img src={item.image} alt={item.name} className="cart-item-img" />
                  : <div className="cart-item-img-placeholder">📦</div>
                }
                <div className="cart-item-info">
                  <h3 className="cart-item-name">{item.name}</h3>
                  <div className="cart-item-price">
                    <span className="price-current">₹{discounted.toFixed(0)}</span>
                    {item.discount > 0 && <span className="price-original">₹{item.price}</span>}
                    {item.discount > 0 && <span className="badge-discount">{item.discount}% OFF</span>}
                  </div>
                </div>
                <div className="cart-item-actions">
                  <div className="qty-selector">
                    <button onClick={() => updateCartQty(item.id, item.quantity - 1)}>−</button>
                    <span>{item.quantity}</span>
                    <button onClick={() => updateCartQty(item.id, item.quantity + 1)}>+</button>
                  </div>
                  <p className="cart-item-subtotal">₹{(discounted * item.quantity).toFixed(0)}</p>
                  <button className="btn-remove" onClick={() => removeFromCart(item.id)}>🗑️</button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="cart-summary">
          <h3 className="card-title">Order Summary</h3>
          <div className="summary-rows">
            <div className="summary-row"><span>Subtotal ({cartCount} items)</span><span>₹{cartTotal.toFixed(0)}</span></div>
            <div className="summary-row"><span>Delivery</span><span className="text-success">FREE</span></div>
            <div className="summary-row summary-total"><span>Total</span><span>₹{cartTotal.toFixed(0)}</span></div>
          </div>
          <button className="btn btn-primary btn-full" onClick={() => setShowCheckout(true)}>
            Proceed to Checkout →
          </button>
          <button className="btn btn-secondary btn-full" style={{ marginTop: 8 }} onClick={() => navigate('/products')}>
            Continue Shopping
          </button>
        </div>
      </div>

      {showCheckout && (
        <div className="modal-overlay">
          <div className="modal modal-lg">
            <h3 className="modal-title">Complete Your Order</h3>
            <form onSubmit={placeOrder}>
              <h4 style={{ marginBottom: 12 }}>📍 Delivery Address</h4>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <input className="form-input" value={address.name} onChange={handleAddr('name')} required placeholder="Receiver's name" />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input className="form-input" value={address.phone} onChange={handleAddr('phone')} required placeholder="10-digit mobile" />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Address Line *</label>
                <input className="form-input" value={address.line1} onChange={handleAddr('line1')} required placeholder="House/Flat, Street, Area" />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">City *</label>
                  <input className="form-input" value={address.city} onChange={handleAddr('city')} required placeholder="City" />
                </div>
                <div className="form-group">
                  <label className="form-label">State *</label>
                  <input className="form-input" value={address.state} onChange={handleAddr('state')} required placeholder="State" />
                </div>
                <div className="form-group">
                  <label className="form-label">Pincode *</label>
                  <input className="form-input" value={address.pincode} onChange={handleAddr('pincode')} required placeholder="6-digit pincode" maxLength={6} />
                </div>
              </div>

              <h4 style={{ margin: '16px 0 12px' }}>💳 Payment Method</h4>
              <div className="role-selector">
                {['COD', 'Online'].map(m => (
                  <label key={m} className={`role-option ${paymentMethod === m ? 'active' : ''}`}>
                    <input type="radio" name="payment" value={m} checked={paymentMethod === m} onChange={() => setPaymentMethod(m)} hidden />
                    <span className="role-icon">{m === 'COD' ? '💵' : '💳'}</span>
                    <span className="role-label">{m === 'COD' ? 'Cash on Delivery' : 'Online Payment'}</span>
                  </label>
                ))}
              </div>

              <div className="cart-summary" style={{ marginTop: 16, padding: 16, background: '#f9fafb', borderRadius: 12 }}>
                <div className="summary-row summary-total"><span>Order Total</span><span>₹{cartTotal.toFixed(0)}</span></div>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCheckout(false)}>Back to Cart</button>
                <button type="submit" className="btn btn-primary" disabled={placing}>
                  {placing ? 'Placing Order...' : `✅ Place Order — ₹${cartTotal.toFixed(0)}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
