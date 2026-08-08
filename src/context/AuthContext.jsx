import { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { doc, getDoc, getDocFromServer, setDoc, serverTimestamp, collection, query, where, getDocs, deleteDoc, limit } from 'firebase/firestore';
import { auth, db } from '../firebase/config';

const AuthContext = createContext();
const BOOTSTRAP_ADMIN_EMAIL = 'admin@ktstraders.com';

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState('');

  async function register(email, password, name, role = 'buyer', phone = '') {
    const userCred = await createUserWithEmailAndPassword(auth, email, password);
    await setDoc(doc(db, 'users', userCred.user.uid), {
      name,
      email,
      role,
      phone,
      status: 'active',
      createdAt: serverTimestamp(),
    });
    return userCred;
  }

  function login(email, password) {
    return signInWithEmailAndPassword(auth, email, password);
  }

  function logout() {
    return signOut(auth);
  }

  function resetPassword(email) {
    return sendPasswordResetEmail(auth, email);
  }

  async function fetchUserProfile(uid) {
    const ref = doc(db, 'users', uid);
    // Prefer the server so a stale offline cache cannot keep saying "missing".
    let snap;
    try {
      snap = await getDocFromServer(ref);
    } catch {
      snap = await getDoc(ref);
    }
    if (snap.exists()) {
      setUserProfile({ id: snap.id, ...snap.data() });
      return snap.data();
    }
    return null;
  }

  async function migrateProfileByEmail(user) {
    const snap = await getDocs(
      query(collection(db, 'users'), where('email', '==', user.email), limit(1))
    );
    if (snap.empty) return null;

    const old = snap.docs[0];
    const { _pwd, ...data } = old.data();
    const profile = { ...data, email: user.email };
    const ref = doc(db, 'users', user.uid);
    await setDoc(ref, profile);
    if (old.id !== user.uid) await deleteDoc(old.ref);
    setUserProfile({ id: user.uid, ...profile });
    return profile;
  }

  async function createDefaultProfile(user) {
    const isAdmin = user.email === BOOTSTRAP_ADMIN_EMAIL;
    const profile = {
      name: isAdmin ? 'Admin' : (user.displayName || user.email?.split('@')[0] || 'User'),
      email: user.email,
      role: isAdmin ? 'admin' : 'buyer',
      phone: '',
      status: 'active',
      createdAt: serverTimestamp(),
    };
    const ref = doc(db, 'users', user.uid);
    await setDoc(ref, profile);
    setUserProfile({ id: user.uid, ...profile });
    return profile;
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      setProfileError('');
      if (user) {
        try {
          let profile = await fetchUserProfile(user.uid);
          if (!profile) {
            profile = await migrateProfileByEmail(user);
          }
          if (!profile) {
            profile = await createDefaultProfile(user);
          }
        } catch (err) {
          // Without this the app renders a permanent "Redirecting..." screen.
          setUserProfile(null);
          setProfileError(
            err?.code === 'unavailable'
              ? 'Cannot reach the database. Check your internet connection and try again.'
              : `Could not load your profile: ${err?.message || err}`
          );
        }
      } else {
        setUserProfile(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const value = {
    currentUser,
    userProfile,
    profileError,
    register,
    login,
    logout,
    resetPassword,
    fetchUserProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
