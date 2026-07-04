import { useEffect, useState } from 'react';
import { collection, getDocs, addDoc, doc, updateDoc, deleteDoc, query, where, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';

const EMPTY = { name: '', brand: '', description: '', price: '', discount: '', stock: '', categoryId: '', gst: '18', images: [] };

export default function SellerProducts() {
  const { currentUser, userProfile } = useAuth();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [imageFile, setImageFile] = useState(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    const [prodSnap, catSnap] = await Promise.all([
      getDocs(query(collection(db, 'products'), where('sellerId', '==', currentUser.uid))),
      getDocs(collection(db, 'categories')),
    ]);
    setProducts(prodSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    setCategories(catSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    setLoading(false);
  }

  useEffect(() => { if (currentUser) load(); }, [currentUser]);

  const handle = (field) => (e) => setForm(f => ({ ...f, [field]: e.target.value }));

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      let images = form.images;

      if (imageFile) {
        const storageRef = ref(storage, `products/${currentUser.uid}/${Date.now()}_${imageFile.name}`);
        await uploadBytes(storageRef, imageFile);
        const url = await getDownloadURL(storageRef);
        images = [url];
      }

      const catName = categories.find(c => c.id === form.categoryId)?.name || '';
      const payload = {
        name: form.name,
        brand: form.brand,
        description: form.description,
        price: parseFloat(form.price),
        discount: parseFloat(form.discount) || 0,
        gst: parseFloat(form.gst) || 0,
        stock: parseInt(form.stock),
        categoryId: form.categoryId,
        categoryName: catName,
        images,
        sellerId: currentUser.uid,
        sellerName: userProfile?.name,
        rating: editing?.rating || 0,
        reviewCount: editing?.reviewCount || 0,
      };

      if (editing) {
        await updateDoc(doc(db, 'products', editing.id), payload);
      } else {
        await addDoc(collection(db, 'products'), { ...payload, createdAt: serverTimestamp() });
      }

      setShowForm(false);
      setEditing(null);
      setForm(EMPTY);
      setImageFile(null);
      await load();
    } catch (err) {
      alert('Error saving product: ' + err.message);
    }
    setSaving(false);
  }

  function startEdit(product) {
    setEditing(product);
    setForm({
      name: product.name,
      brand: product.brand || '',
      description: product.description || '',
      price: product.price,
      discount: product.discount || 0,
      stock: product.stock,
      categoryId: product.categoryId,
      gst: product.gst ?? '18',
      images: product.images || [],
    });
    setShowForm(true);
  }

  async function deleteProduct(id) {
    if (!confirm('Delete this product?')) return;
    await deleteDoc(doc(db, 'products', id));
    setProducts(p => p.filter(x => x.id !== id));
  }

  const parentCats = categories.filter(c => !c.parentId);
  const subCats = categories.filter(c => c.parentId);

  if (loading) return <div className="page-loading">Loading products...</div>;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Products</h1>
          <p className="page-subtitle">{products.length} products listed</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setShowForm(true); setEditing(null); setForm(EMPTY); }}>
          + Add Product
        </button>
      </div>

      {showForm && (
        <div className="modal-overlay">
          <div className="modal modal-lg">
            <h3 className="modal-title">{editing ? 'Edit Product' : 'Add New Product'}</h3>
            <form onSubmit={handleSave}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Product Name *</label>
                  <input className="form-input" value={form.name} onChange={handle('name')} placeholder="e.g. Fresh Mango 1kg" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Brand *</label>
                  <input className="form-input" value={form.brand} onChange={handle('brand')} placeholder="Brand name" required />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" rows={3} value={form.description} onChange={handle('description')} placeholder="Product description..." />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Price (₹) *</label>
                  <input type="number" className="form-input" value={form.price} onChange={handle('price')} placeholder="0" min="0" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Discount (%)</label>
                  <input type="number" className="form-input" value={form.discount} onChange={handle('discount')} placeholder="0" min="0" max="90" />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">GST Rate (%)</label>
                  <select className="form-input" value={form.gst} onChange={handle('gst')}>
                    <option value="0">0% — GST Exempt</option>
                    <option value="5">5% — Essential goods</option>
                    <option value="12">12% — Standard goods</option>
                    <option value="18">18% — Most products</option>
                    <option value="28">28% — Luxury goods</option>
                  </select>
                  {form.price && form.gst > 0 && (
                    <p style={{ fontSize: 12, color: '#059669', marginTop: 4 }}>
                      GST amount: ₹{((parseFloat(form.price) - (parseFloat(form.price) * (parseFloat(form.discount) || 0) / 100)) * parseFloat(form.gst) / 100).toFixed(2)}
                    </p>
                  )}
                </div>
                <div className="form-group">
                  <label className="form-label">Stock Quantity *</label>
                  <input type="number" className="form-input" value={form.stock} onChange={handle('stock')} placeholder="0" min="0" required />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Category *</label>
                <select className="form-input" value={form.categoryId} onChange={handle('categoryId')} required>
                  <option value="">Select category</option>
                  {parentCats.map(p => (
                    <optgroup key={p.id} label={p.name}>
                      <option value={p.id}>{p.name} (General)</option>
                      {subCats.filter(s => s.parentId === p.id).map(s => (
                        <option key={s.id} value={s.id}>  ↳ {s.name}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Product Image</label>
                <input type="file" accept="image/*" onChange={e => setImageFile(e.target.files[0])} className="form-input" />
                {form.images?.[0] && <img src={form.images[0]} alt="" style={{ height: 80, marginTop: 8, borderRadius: 8 }} />}
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {products.length === 0 ? (
        <div className="empty-state">
          <span style={{ fontSize: 64 }}>📦</span>
          <h3>No products yet</h3>
          <p>Add your first product to start selling on KTS Traders!</p>
          <button className="btn btn-primary" onClick={() => setShowForm(true)}>+ Add Product</button>
        </div>
      ) : (
        <div className="products-grid">
          {products.map(p => {
            const discounted = p.price - (p.price * (p.discount || 0)) / 100;
            const gstAmt = discounted * (p.gst || 0) / 100;
            const finalPrice = discounted + gstAmt;
            return (
              <div key={p.id} className="product-card">
                <div className="product-card-img-wrap">
                  {p.images?.[0]
                    ? <img src={p.images[0]} alt={p.name} className="product-card-img" />
                    : <div className="product-card-img-placeholder"><span style={{ fontSize: 48 }}>📦</span></div>
                  }
                  {p.discount > 0 && <span className="badge-discount">{p.discount}% OFF</span>}
                </div>
                <div className="product-card-body">
                  <p className="product-card-category">{p.categoryName}</p>
                  <h3 className="product-card-name">{p.name}</h3>
                  <p className="product-card-brand">{p.brand}</p>
                  <div className="product-card-price">
                    <span className="price-current">₹{finalPrice.toFixed(0)}</span>
                    {p.discount > 0 && <span className="price-original">₹{p.price}</span>}
                  </div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 11, background: '#eff6ff', color: '#1d4ed8', borderRadius: 6, padding: '2px 7px', fontWeight: 600 }}>
                      GST {p.gst || 0}% (+₹{gstAmt.toFixed(0)})
                    </span>
                    <p style={{ fontSize: 12, color: p.stock < 5 ? '#ef4444' : '#6b7280', margin: 0 }}>
                      Stock: {p.stock} units
                    </p>
                  </div>
                </div>
                <div className="product-card-footer">
                  <button className="btn btn-sm btn-secondary" onClick={() => startEdit(p)}>✏️ Edit</button>
                  <button className="btn btn-sm btn-danger" onClick={() => deleteProduct(p.id)}>🗑️ Delete</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
