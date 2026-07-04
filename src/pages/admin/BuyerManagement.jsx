import { useEffect, useState } from 'react';
import { collection, getDocs, query, where, doc, updateDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase/config';

const EMPTY_FORM = { name: '', email: '', password: '', phone: '' };

export default function BuyerManagement() {
  const [buyers, setBuyers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  async function load() {
    const snap = await getDocs(query(collection(db, 'users'), where('role', '==', 'buyer')));
    setBuyers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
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
        role: 'buyer',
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

  async function toggleStatus(buyer) {
    const newStatus = buyer.status === 'active' ? 'inactive' : 'active';
    await updateDoc(doc(db, 'users', buyer.id), { status: newStatus });
    setBuyers(b => b.map(x => x.id === buyer.id ? { ...x, status: newStatus } : x));
  }

  const filtered = buyers.filter(b =>
    b.name?.toLowerCase().includes(search.toLowerCase()) ||
    b.email?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="page-loading">Loading buyers...</div>;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Buyer Management</h1>
          <p className="page-subtitle">{buyers.length} registered buyers</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setShowForm(true); setForm(EMPTY_FORM); setFormError(''); }}>
          + Create Buyer Account
        </button>
      </div>

      {/* Create Buyer Modal */}
      {showForm && (
        <div className="modal-overlay">
          <div className="modal">
            <h3 className="modal-title">👤 Create Buyer Account</h3>
            {formError && <div className="alert alert-error">{formError}</div>}
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Customer full name" required />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address *</label>
                <input type="email" className="form-input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="buyer@example.com" required />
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
                💡 Share these credentials with the buyer so they can login.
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
          <input className="form-input search-input" placeholder="🔍 Search buyers..." value={search} onChange={e => setSearch(e.target.value)} />
          <span className="chip">{filtered.length} results</span>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <span style={{ fontSize: 48 }}>👥</span>
            <h3>No buyers yet</h3>
            <p>Click "Create Buyer Account" to add your first buyer.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>#</th><th>Name</th><th>Email</th><th>Phone</th><th>Status</th><th>Joined</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {filtered.map((b, i) => (
                  <tr key={b.id}>
                    <td>{i + 1}</td>
                    <td>
                      <div className="user-cell">
                        <div className="user-avatar" style={{ background: '#10b98120', color: '#10b981' }}>{b.name?.[0]?.toUpperCase()}</div>
                        {b.name}
                      </div>
                    </td>
                    <td>{b.email}</td>
                    <td>{b.phone || '—'}</td>
                    <td><span className={`badge ${b.status === 'active' ? 'badge-delivered' : 'badge-cancelled'}`}>{b.status || 'active'}</span></td>
                    <td>{b.createdAt?.toDate?.()?.toLocaleDateString() || 'N/A'}</td>
                    <td>
                      <button className={`btn btn-sm ${b.status === 'active' ? 'btn-warning' : 'btn-success'}`} onClick={() => toggleStatus(b)}>
                        {b.status === 'active' ? 'Deactivate' : 'Activate'}
                      </button>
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
