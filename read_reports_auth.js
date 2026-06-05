import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCCPcpWeJAKhoGU0x3cF7rH5ACtm55vIjE",
  authDomain: "single-pro-admin.firebaseapp.com",
  projectId: "single-pro-admin",
  storageBucket: "single-pro-admin.firebasestorage.app",
  messagingSenderId: "102756725321",
  appId: "1:102756725321:web:1dc51fdcc322c2982f4598"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

async function inspect() {
  console.log("Signing in as admin@singlepro.com...");
  try {
    const cred = await signInWithEmailAndPassword(auth, "admin@singlepro.com", "admin123");
    console.log(`Signed in successfully! UID: ${cred.user.uid}`);

    const collections = ["reports", "blocks"];
    for (const colName of collections) {
      console.log(`\n=== Collection: ${colName} ===`);
      try {
        const snap = await getDocs(collection(db, colName));
        console.log(`Found ${snap.size} documents.`);
        snap.forEach(doc => {
          console.log(`- DocID: ${doc.id}`);
          console.log(JSON.stringify(doc.data(), null, 2));
        });
      } catch (e) {
        console.log(`Error reading ${colName}:`, e.message);
      }
    }
  } catch (err) {
    console.error("Sign in failed:", err.message);
  }
}

inspect().then(() => process.exit(0));
