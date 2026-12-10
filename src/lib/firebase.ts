import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyDJ33JSQ4CLpLQxQaCod2RQUQTtQM8s_Pk',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'personaliza-moveis.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'personaliza-moveis',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'personaliza-moveis.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '245809895563',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:245809895563:web:7d585bd8ab8ad915765c8e',
};

export const isFirebaseConfigured = true;

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });