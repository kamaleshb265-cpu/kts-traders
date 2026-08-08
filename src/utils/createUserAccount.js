import { initializeApp, getApps } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { firebaseConfig, db } from '../firebase/config';

function getSecondaryAuth() {
  const app = getApps().find((a) => a.name === 'AccountCreator')
    ?? initializeApp(firebaseConfig, 'AccountCreator');
  return getAuth(app);
}

// Creates a real Firebase Auth login plus a matching users/{uid} profile.
// Uses a secondary Firebase app so the admin session stays signed in.
export async function createUserAccount({ email, password, name, phone, role }) {
  const existing = await getDocs(
    query(collection(db, 'users'), where('email', '==', email))
  );
  for (const snap of existing.docs) {
    await deleteDoc(snap.ref);
  }

  const secondaryAuth = getSecondaryAuth();
  let userCred;
  try {
    userCred = await createUserWithEmailAndPassword(secondaryAuth, email, password);
  } catch (err) {
    if (err?.code === 'auth/email-already-in-use') {
      throw new Error('This email already has a login in Firebase. Use Authentication → Users to reset the password.');
    }
    throw err;
  } finally {
    await signOut(secondaryAuth).catch(() => {});
  }

  await setDoc(doc(db, 'users', userCred.user.uid), {
    name,
    email,
    phone: phone || '',
    role,
    status: 'active',
    createdAt: serverTimestamp(),
  });

  return userCred.user.uid;
}
