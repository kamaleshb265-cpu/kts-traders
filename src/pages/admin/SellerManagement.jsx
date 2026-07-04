import { useEffect, useState } from 'react';
import { collection, getDocs, query, where, doc, updateDoc, deleteDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase/config';

const EMPTY_FORM = { name: '', email: '', password: '', phone: '' };

export default function SellerManagement() {
  const [sellers, setSellers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  async function load() {
    const snap = await getDocs(query(collection(db, 'users'), where('role', '==', 'seller')));
    setSellers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setFormError('');
    if (form.password.length < 6) return setFormError('Password must be at least 6 characters.');
    setSaving(true);
    try {
      await addDoc(collection(db, 'users'), {
        name: form.name,
        email: form.email,
        _pwd: form.password,
        phone: form.phone,
        role: 'seller',
        status: 'active',
        createdAt: serverTimestamp(),
      });
      setForm(EMPTY_FORM);
      setShowForm(false);
      await load();
    } catch (err) {
      setFormError('Failed to create account: ' + err.message);
    }
    setSaving(false);
  }

  async function toggleStatus(seller) {
    const newStatus = seller.status === 'active' ? 'inactive' : 'active';
    await updateDoc(doc(db, 'users', seller.id), { status: newStatus });
    setSellers(s => s.map(x => x.id === seller.id ? { ...x, status: newStatus } : x));
  }

  async function deleteSeller(id) {
    if (!confirm('Delete this seller?')) return;
    await deleteDoc(doc(db, 'users', id));
    setSellers(s => s.filter(x => x.id !== id));
  }

  const filtered = sellers.filter(s =>
    s.name?.toLowerCase().includes(search.toLowerCase()) ||
    s.email?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="page-loading">Loading sellers...</div>;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Seller Management</h1>
          <p className="page-subtitle">{sellers.length} registered sellers</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setShowForm(true); setForm(EMPTY_FORM); setFormError(''); }}>
          + Create Seller Account
        </button>
      </div>

      {/* Create Seller Modal */}
      {showForm && (
        <div className="modal-overlay">
          <div className="modal">
            <h3 className="modal-title">🏪 Create Seller Account</h3>
            {formError && <div className="alert alert-error">{formError}</div>}
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Seller / Shop Name" required />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address *</label>
                <input type="email" className="form-input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="seller@example.com" required />
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input className="form-input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="10-digit mobile" />
              </div>
              <div className="form-group">
                <label className="form-label">Password *</label>
                <input type="password" className="form-input" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} placeholder="Min 6 characters" required />
              </div>
              <div className="alert" style={{ background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e', padding: 12, borderRadius: 10, fontSize: 13 }}>
                💡 Share these credentials with the seller so they can login.
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Creating...' : 'Create Account'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-toolbar">
          <input className="form-input search-input" placeholder="🔍 Search sellers..." value={search} onChange={e => setSearch(e.target.value)} />
          <span className="chip">{filtered.length} results</span>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <span style={{ fontSize: 48 }}>🏪</span>
            <h3>No sellers yet</h3>
            <p>Click "Create Seller Account" to add your first seller.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>#</th><th>Name</th><th>Email</th><th>Phone</th><th>Status</th><th>Joined</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {filtered.map((s, i) => (
                  <tr key={s.id}>
                    <td>{i + 1}</td>
                    <td>
                      <div className="user-cell">
                        <div className="user-avatar">{s.name?.[0]?.toUpperCase()}</div>
                        {s.name}
                      </div>
                    </td>
                    <td>{s.email}</td>
                    <td>{s.phone || '—'}</td>
                    <td><span className={`badge ${s.status === 'active' ? 'badge-delivered' : 'badge-cancelled'}`}>{s.status || 'active'}</span></td>
                    <td>{s.createdAt?.toDate?.()?.toLocaleDateString() || 'N/A'}</td>
                    <td>
                      <div className="action-btns">
                        <button className={`btn btn-sm ${s.status === 'active' ? 'btn-warning' : 'btn-success'}`} onClick={() => toggleStatus(s)}>
                          {s.status === 'active' ? 'Deactivate' : 'Activate'}
                        </button>
                        <button className="btn btn-sm btn-danger" onClick={() => deleteSeller(s.id)}>Delete</button>
                      </div>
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
