import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyCaexOffME6XulufmSE_G8uK-YBrq8yRzI',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'personalizamoveis.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'personalizamoveis',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'personalizamoveis.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '994558953287',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:994558953287:web:cb1118bd05c92bd9a52e62',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-G1MM7SQK5Z',
};

export const isFirebaseConfigured = true;

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });
