import { useCart } from '../../context/CartContext';
import { useNavigate } from 'react-router-dom';

export default function Wishlist() {
  const { wishlistItems, toggleWishlist, addToCart } = useCart();
  const navigate = useNavigate();

  if (wishlistItems.length === 0) {
    return (
      <div className="page">
        <h1 className="page-title">My Wishlist</h1>
        <div className="empty-state">
          <span style={{ fontSize: 80 }}>♥</span>
          <h3>Your wishlist is empty</h3>
          <p>Save products you love for later!</p>
          <button className="btn btn-primary" onClick={() => navigate('/products')}>Browse Products</button>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <h1 className="page-title">My Wishlist ({wishlistItems.length} items)</h1>
      <div className="products-grid">
        {wishlistItems.map(item => {
          const discounted = item.price - (item.price * (item.discount || 0)) / 100;
          return (
            <div key={item.id} className="product-card">
              <div className="product-card-img-wrap">
                {item.image
                  ? <img src={item.image} alt={item.name} className="product-card-img" />
                  : <div className="product-card-img-placeholder"><span style={{ fontSize: 48 }}>🛍️</span></div>
                }
                {item.discount > 0 && <span className="badge-discount">{item.discount}% OFF</span>}
                <button className="btn-wishlist active" onClick={() => toggleWishlist(item)}>♥</button>
              </div>
              <div className="product-card-body">
                <h3 className="product-card-name">{item.name}</h3>
                <div className="product-card-price">
                  <span className="price-current">₹{discounted.toFixed(0)}</span>
                  {item.discount > 0 && <span className="price-original">₹{item.price}</span>}
                </div>
              </div>
              <div className="product-card-footer">
                <button className="btn-add-cart" onClick={() => addToCart({ id: item.id, ...item })}>
                  🛒 Move to Cart
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
