// =====================================================
// MOCK FIREBASE AUTH — works with localStorage
// Demo accounts: admin@ktstraders.com / Admin@123
//                seller@ktstraders.com / Seller@123
//                buyer@ktstraders.com  / Buyer@123
// =====================================================

const DEMO_ACCOUNTS = {
  'admin@ktstraders.com':  { uid: 'admin-uid-001',  email: 'admin@ktstraders.com',  password: 'Admin@123'  },
  'seller@ktstraders.com': { uid: 'seller-uid-001', email: 'seller@ktstraders.com', password: 'Seller@123' },
  'buyer@ktstraders.com':  { uid: 'buyer-uid-001',  email: 'buyer@ktstraders.com',  password: 'Buyer@123'  },
};

let _currentUser = null;
const _listeners = new Set();

// Restore session from localStorage
try {
  const saved = localStorage.getItem('kts_auth_user');
  if (saved) _currentUser = JSON.parse(saved);
} catch {}

function _notify() {
  _listeners.forEach(cb => cb(_currentUser));
}

export function getAuth() {
  return { _type: 'mockAuth' };
}

export async function signInWithEmailAndPassword(auth, email, password) {
  // Check demo accounts
  const demo = DEMO_ACCOUNTS[email];
  if (demo && demo.password === password) {
    _currentUser = { uid: demo.uid, email: demo.email };
    localStorage.setItem('kts_auth_user', JSON.stringify(_currentUser));
    _notify();
    return { user: _currentUser };
  }
  // Check registered users in localStorage
  const users = JSON.parse(localStorage.getItem('kts_col_users') || '[]');
  const found = users.find(u => u.email === email && u._pwd === password);
  if (found) {
    _currentUser = { uid: found._id, email: found.email };
    localStorage.setItem('kts_auth_user', JSON.stringify(_currentUser));
    _notify();
    return { user: _currentUser };
  }
  throw { code: 'auth/wrong-password', message: 'Invalid email or password. Please try again.' };
}

export async function createUserWithEmailAndPassword(auth, email, password) {
  const users = JSON.parse(localStorage.getItem('kts_col_users') || '[]');
  if (users.some(u => u.email === email) || DEMO_ACCOUNTS[email]) {
    throw { code: 'auth/email-already-in-use', message: 'Email already in use.' };
  }
  const uid = 'user-' + Date.now();
  users.push({ _id: uid, email, _pwd: password });
  localStorage.setItem('kts_col_users', JSON.stringify(users));
  _currentUser = { uid, email };
  localStorage.setItem('kts_auth_user', JSON.stringify(_currentUser));
  _notify();
  return { user: _currentUser };
}

export async function signOut() {
  _currentUser = null;
  localStorage.removeItem('kts_auth_user');
  _notify();
}

export function onAuthStateChanged(auth, callback) {
  _listeners.add(callback);
  setTimeout(() => callback(_currentUser), 0);
  return () => _listeners.delete(callback);
}

export async function sendPasswordResetEmail(auth, email) {
  return Promise.resolve();
}
