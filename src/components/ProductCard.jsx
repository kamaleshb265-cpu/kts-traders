import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProductCard({ product, showSeller = false }) {
  const { currentUser, userProfile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const discounted  = product.price - (product.price * (product.discount || 0)) / 100;
  const gstAmt      = discounted * (product.gst || 0) / 100;
  const finalPrice  = discounted + gstAmt;

  const handleBuyNow = (e) => {
    e.preventDefault();
    if (!currentUser) {
      // Redirect to login, remember where to come back
      navigate('/login', { state: { redirect: `/product/${product.id}` } });
      return;
    }
    navigate(`/product/${product.id}`);
  };

  const isStaff = userProfile?.role === 'admin' || userProfile?.role === 'seller';

  return (
    <div className="product-card">
      <Link to={`/product/${product.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
        <div className="product-card-img-wrap">
          {product.images?.[0] ? (
            <img src={product.images[0]} alt={product.name} className="product-card-img" />
          ) : (
            <div className="product-card-img-placeholder">
              <span style={{ fontSize: 48 }}>📦</span>
            </div>
          )}
          {product.discount > 0 && (
            <span className="badge-discount">{product.discount}% OFF</span>
          )}
        </div>

        <div className="product-card-body">
          <p className="product-card-category">{product.categoryName || product.category}</p>
          <h3 className="product-card-name">{product.name}</h3>
          <p className="product-card-brand">{product.brand}</p>
          {showSeller && (
            <p className="product-card-seller" style={{ fontSize: 12, color: '#6b7280' }}>
              🏪 {product.sellerName}
            </p>
          )}

          <div className="product-card-rating">
            {[1,2,3,4,5].map(s => (
              <span key={s} style={{ color: s <= Math.round(product.rating || 0) ? '#f59e0b' : '#d1d5db', fontSize: 14 }}>★</span>
            ))}
            <span style={{ fontSize: 12, color: '#6b7280', marginLeft: 4 }}>({product.reviewCount || 0})</span>
          </div>

            <div className="product-card-price">
              <span className="price-current">₹{finalPrice.toFixed(0)}</span>
              {product.discount > 0 && <span className="price-original">₹{product.price}</span>}
            </div>
            {product.gst > 0 && (
              <p style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>
                Incl. GST {product.gst}% (₹{gstAmt.toFixed(0)})
              </p>
            )}

          {product.stock > 0 && product.stock < 5 && (
            <p className="stock-low">Only {product.stock} left!</p>
          )}
          {product.stock === 0 && <p className="stock-out">Out of Stock</p>}
        </div>
      </Link>

      {/* Buy Now — hidden for admin/seller */}
      {!isStaff && (
        <div className="product-card-footer">
          <button
            className="btn-add-cart"
            onClick={handleBuyNow}
            disabled={product.stock === 0}
            style={{
              background: product.stock === 0 ? '#9ca3af' : 'var(--primary, #6366f1)',
              color: 'white',
            }}
          >
            {product.stock === 0
              ? 'Out of Stock'
              : currentUser
                ? '⚡ Buy Now'
                : '🔐 Login to Buy'}
          </button>
        </div>
      )}
    </div>
  );
}
