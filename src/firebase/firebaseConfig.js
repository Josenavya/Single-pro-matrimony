import { initializeApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyCCPcpWeJAKhoGU0x3cF7rH5ACtm55vIjE",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "single-pro-admin.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "single-pro-admin",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "single-pro-admin.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "102756725321",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:102756725321:web:1dc51fdcc322c2982f4598"
};

// Check if Firebase configuration is complete.
// If any key is missing, or is placeholders, or VITE_FORCE_MOCK_MODE is true, we'll run in mock mode.
const isConfigValid = 
  import.meta.env.VITE_FORCE_MOCK_MODE !== "true" &&
  firebaseConfig.apiKey && 
  firebaseConfig.apiKey !== "YOUR_API_KEY" &&
  firebaseConfig.projectId;

let app;
let auth;
let db;
let storage;
let isMockMode = true;

if (isConfigValid) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
    auth = getAuth(app);
    db = getFirestore(app);
    storage = getStorage(app);
    isMockMode = false;
    console.log("🔥 Firebase initialized successfully!");
  } catch (error) {
    console.error("❌ Failed to initialize Firebase, falling back to Mock Mode:", error);
    isMockMode = true;
  }
} else {
  console.log("ℹ️ Firebase credentials missing or incomplete. Running in Local Mock/Demo Mode.");
}

export { app, auth, db, storage, isMockMode };

