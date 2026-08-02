import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Firebase web config is not secret — it ships inside the client bundle by
// design. Access is controlled by Firestore rules and authorised domains.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyCDvteIa2hwKpp5v4uqaOlrhJwRLvBD2Tk",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "kts-traders.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "kts-traders",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "kts-traders.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "606682102485",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:606682102485:web:da0a725edddf5c1b7c805c"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;
