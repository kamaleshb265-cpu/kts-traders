import { useEffect, useState } from 'react';
import { collection, getDocs, addDoc, doc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase/config';

const DEFAULT_CATEGORIES = [
  { name: 'Vessel Equipment', sub: ['Marine Rope', 'Anchor', 'Chain', 'Safety Helmet', 'Life Jacket', 'Marine Paint', 'Navigation Light'] },
  { name: 'Plastic Products', sub: ['Plastic Bucket', 'Plastic Drum', 'Water Can', 'Storage Box', 'Plastic Mug'] },
  { name: 'Home Products', sub: ['Door Mat', 'Dust Bin', 'Broom', 'Cleaning Brush', 'Floor Mop'] },
  { name: 'Cleaning Products', sub: ['Floor Cleaner', 'Sponge', 'Soap', 'Detergent'] },
  { name: 'Utility Products', sub: ['Water Bottle', 'Storage Container', 'Kitchen Items'] },
];

export default function CategoryManagement() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', parentId: '' });

  async function load() {
    const snap = await getDocs(collection(db, 'categories'));
    setCategories(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function seedDefaults() {
    if (!confirm('Seed default KTS Traders categories? This will add standard categories.')) return;
    for (const cat of DEFAULT_CATEGORIES) {
      const parentRef = await addDoc(collection(db, 'categories'), { name: cat.name, parentId: null, createdAt: serverTimestamp() });
      for (const sub of cat.sub) {
        await addDoc(collection(db, 'categories'), { name: sub, parentId: parentRef.id, createdAt: serverTimestamp() });
      }
    }
    await load();
  }

  async function handleSave(e) {
    e.preventDefault();
    if (editing) {
      await updateDoc(doc(db, 'categories', editing.id), { name: form.name, parentId: form.parentId || null });
    } else {
      await addDoc(collection(db, 'categories'), { name: form.name, parentId: form.parentId || null, createdAt: serverTimestamp() });
    }
    setForm({ name: '', parentId: '' });
    setEditing(null);
    setShowForm(false);
    await load();
  }

  async function deleteCategory(id) {
    if (!confirm('Delete this category?')) return;
    await deleteDoc(doc(db, 'categories', id));
    setCategories(c => c.filter(x => x.id !== id));
  }

  function startEdit(cat) {
    setEditing(cat);
    setForm({ name: cat.name, parentId: cat.parentId || '' });
    setShowForm(true);
  }

  const parents = categories.filter(c => !c.parentId);
  const subcategories = categories.filter(c => c.parentId);

  if (loading) return <div className="page-loading">Loading categories...</div>;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Category Management</h1>
          <p className="page-subtitle">{categories.length} categories</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {categories.length === 0 && (
            <button className="btn btn-secondary" onClick={seedDefaults}>🌱 Seed Defaults</button>
          )}
          <button className="btn btn-primary" onClick={() => { setShowForm(true); setEditing(null); setForm({ name: '', parentId: '' }); }}>
            + Add Category
          </button>
        </div>
      </div>

      {showForm && (
        <div className="modal-overlay">
          <div className="modal">
            <h3 className="modal-title">{editing ? 'Edit Category' : 'Add Category'}</h3>
            <form onSubmit={handleSave}>
              <div className="form-group">
                <label className="form-label">Category Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Fruits" required />
              </div>
              <div className="form-group">
                <label className="form-label">Parent Category (optional)</label>
                <select className="form-input" value={form.parentId} onChange={e => setForm(f => ({ ...f, parentId: e.target.value }))}>
                  <option value="">— Top Level Category —</option>
                  {parents.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="category-grid">
        {parents.map(parent => (
          <div key={parent.id} className="category-card">
            <div className="category-card-header">
              <span className="category-icon">📂</span>
              <h3>{parent.name}</h3>
              <div className="action-btns">
                <button className="btn btn-sm btn-secondary" onClick={() => startEdit(parent)}>✏️</button>
                <button className="btn btn-sm btn-danger" onClick={() => deleteCategory(parent.id)}>🗑️</button>
              </div>
            </div>
            <div className="subcategory-list">
              {subcategories.filter(s => s.parentId === parent.id).map(sub => (
                <div key={sub.id} className="subcategory-item">
                  <span>📌 {sub.name}</span>
                  <div className="action-btns">
                    <button className="btn btn-sm btn-secondary" onClick={() => startEdit(sub)}>✏️</button>
                    <button className="btn btn-sm btn-danger" onClick={() => deleteCategory(sub.id)}>🗑️</button>
                  </div>
                </div>
              ))}
              <button className="btn-add-sub" onClick={() => { setShowForm(true); setEditing(null); setForm({ name: '', parentId: parent.id }); }}>
                + Add Subcategory
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
