import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";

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

async function inspect() {
  const cols = ["users", "profiles", "profile"];
  for (const colName of cols) {
    console.log(`\n=== Collection: ${colName} ===`);
    try {
      const snap = await getDocs(collection(db, colName));
      snap.forEach(doc => {
        const d = doc.data();
        console.log(`- DocID: ${doc.id}`);
        console.log(`  Name: ${d.fullName || d.name || "N/A"}`);
        console.log(`  Gender: ${d.gender || "N/A"}`);
        console.log(`  PhotoURL: ${d.photoURL || d.image || "N/A"}`);
        
        // Find any preference fields
        const prefKeys = Object.keys(d).filter(k => k.toLowerCase().startsWith("pref") || k.toLowerCase().includes("prefer"));
        if (prefKeys.length > 0) {
          console.log(`  Top-Level Preferences:`);
          prefKeys.forEach(k => console.log(`    ${k}: ${JSON.stringify(d[k])}`));
        }
        if (d.preferences) {
          console.log(`  Nested preferences:`, JSON.stringify(d.preferences));
        }
      });
    } catch (e) {
      console.log(`Error reading ${colName}:`, e.message);
    }
  }
}

inspect().then(() => process.exit(0));
