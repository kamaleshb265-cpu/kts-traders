import { useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function Profile() {
  const { userProfile, currentUser, logout, fetchUserProfile } = useAuth();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: userProfile?.name || '', phone: userProfile?.phone || '' });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const navigate = useNavigate();

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    await updateDoc(doc(db, 'users', currentUser.uid), { name: form.name, phone: form.phone });
    await fetchUserProfile(currentUser.uid);
    setSaving(false);
    setEditing(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="page">
      <h1 className="page-title">My Profile</h1>

      <div className="profile-layout">
        <div className="profile-card">
          <div className="profile-avatar-large">{userProfile?.name?.[0]?.toUpperCase() || 'U'}</div>
          <h2 className="profile-name">{userProfile?.name}</h2>
          <span className="badge badge-delivered" style={{ fontSize: 13, padding: '4px 12px' }}>
            {userProfile?.role?.toUpperCase()}
          </span>
          <p className="profile-email">{userProfile?.email}</p>
          <p style={{ fontSize: 13, color: '#9ca3af' }}>
            Member since {userProfile?.createdAt?.toDate?.()?.toLocaleDateString() || 'N/A'}
          </p>
        </div>

        <div className="profile-details">
          {saved && <div className="alert alert-success">Profile updated successfully!</div>}

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 className="card-title" style={{ margin: 0 }}>Personal Information</h3>
              {!editing && (
                <button className="btn btn-secondary" onClick={() => setEditing(true)}>✏️ Edit</button>
              )}
            </div>

            {editing ? (
              <form onSubmit={handleSave}>
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <input className="form-input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="10-digit mobile" />
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
                  <button type="button" className="btn btn-secondary" onClick={() => setEditing(false)}>Cancel</button>
                </div>
              </form>
            ) : (
              <div className="profile-info-grid">
                <div className="profile-info-item">
                  <span className="profile-info-label">Full Name</span>
                  <span className="profile-info-value">{userProfile?.name || '—'}</span>
                </div>
                <div className="profile-info-item">
                  <span className="profile-info-label">Email</span>
                  <span className="profile-info-value">{userProfile?.email}</span>
                </div>
                <div className="profile-info-item">
                  <span className="profile-info-label">Phone</span>
                  <span className="profile-info-value">{userProfile?.phone || '—'}</span>
                </div>
                <div className="profile-info-item">
                  <span className="profile-info-label">Account Type</span>
                  <span className="profile-info-value">{userProfile?.role?.toUpperCase()}</span>
                </div>
                <div className="profile-info-item">
                  <span className="profile-info-label">Status</span>
                  <span className="profile-info-value">
                    <span className="badge badge-delivered">{userProfile?.status || 'active'}</span>
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="card" style={{ marginTop: 16 }}>
            <h3 className="card-title">Account Actions</h3>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <button className="btn btn-secondary" onClick={() => navigate('/')}>🛍️ Shop Now</button>
              <button className="btn btn-secondary" onClick={() => navigate('/orders')}>📋 My Orders</button>
              <button className="btn btn-danger" onClick={handleLogout}>🚪 Logout</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
