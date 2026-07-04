import { useEffect, useState } from 'react';
import { collection, getDocs, doc, deleteDoc, updateDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';

export default function ProductManagement() {
  const [products, setProducts] = useState([]);
  const [sellers, setSellers] = useState({});
  const [categories, setCategories] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('');

  async function load() {
    const [prodSnap, userSnap, catSnap] = await Promise.all([
      getDocs(collection(db, 'products')),
      getDocs(collection(db, 'users')),
      getDocs(collection(db, 'categories')),
    ]);
    const sellerMap = {};
    userSnap.docs.forEach(d => { if (d.data().role === 'seller') sellerMap[d.id] = d.data().name; });
    const catMap = {};
    catSnap.docs.forEach(d => { catMap[d.id] = d.data().name; });
    setProducts(prodSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    setSellers(sellerMap);
    setCategories(catMap);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function deleteProduct(id) {
    if (!confirm('Delete this product permanently?')) return;
    await deleteDoc(doc(db, 'products', id));
    setProducts(p => p.filter(x => x.id !== id));
  }

  async function toggleFeatured(product) {
    const val = !product.featured;
    await updateDoc(doc(db, 'products', product.id), { featured: val });
    setProducts(p => p.map(x => x.id === product.id ? { ...x, featured: val } : x));
  }

  const catList = [...new Set(products.map(p => p.categoryId).filter(Boolean))];

  const filtered = products.filter(p => {
    const q = search.toLowerCase();
    const matchSearch = !q || p.name?.toLowerCase().includes(q) || p.brand?.toLowerCase().includes(q);
    const matchCat = !filterCat || p.categoryId === filterCat;
    return matchSearch && matchCat;
  });

  if (loading) return <div className="page-loading">Loading products...</div>;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Product Management</h1>
          <p className="page-subtitle">{products.length} total products</p>
        </div>
      </div>

      <div className="card">
        <div className="card-toolbar">
          <input
            className="form-input search-input"
            placeholder="🔍 Search products..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <select className="form-input" style={{ width: 180 }} value={filterCat} onChange={e => setFilterCat(e.target.value)}>
            <option value="">All Categories</option>
            {catList.map(id => <option key={id} value={id}>{categories[id] || id}</option>)}
          </select>
          <span className="chip">{filtered.length} products</span>
        </div>

        {filtered.length === 0 ? (
          <p className="empty-text">No products found.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Seller</th>
                  <th>Price</th>
                  <th>Discount</th>
                  <th>Stock</th>
                  <th>Rating</th>
                  <th>Featured</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p, i) => (
                  <tr key={p.id}>
                    <td>{i + 1}</td>
                    <td>
                      <div className="user-cell">
                        {p.images?.[0]
                          ? <img src={p.images[0]} alt="" style={{ width: 40, height: 40, borderRadius: 8, objectFit: 'cover' }} />
                          : <div className="user-avatar">📦</div>
                        }
                        <div>
                          <p style={{ fontWeight: 600 }}>{p.name}</p>
                          <p style={{ fontSize: 12, color: '#6b7280' }}>{p.brand}</p>
                        </div>
                      </div>
                    </td>
                    <td>{categories[p.categoryId] || '—'}</td>
                    <td>{sellers[p.sellerId] || '—'}</td>
                    <td>₹{p.price?.toLocaleString()}</td>
                    <td>{p.discount || 0}%</td>
                    <td>
                      <span className={p.stock < 5 ? 'text-danger' : ''}>
                        {p.stock}
                      </span>
                    </td>
                    <td>⭐ {(p.rating || 0).toFixed(1)}</td>
                    <td>
                      <button
                        className={`btn btn-sm ${p.featured ? 'btn-warning' : 'btn-secondary'}`}
                        onClick={() => toggleFeatured(p)}
                      >
                        {p.featured ? '⭐ Yes' : 'No'}
                      </button>
                    </td>
                    <td>
                      <button className="btn btn-sm btn-danger" onClick={() => deleteProduct(p.id)}>🗑️ Delete</button>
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
