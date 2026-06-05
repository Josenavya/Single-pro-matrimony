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

async function find() {
  const cols = ["profiles", "profile"];
  for (const colName of cols) {
    console.log(`\n--- Collection: ${colName} ---`);
    try {
      const snap = await getDocs(collection(db, colName));
      snap.forEach(doc => {
        const d = doc.data();
        if (d.fullName && (d.fullName.includes("Aanish") || d.fullName.includes("sara") || d.fullName.includes("vaishu"))) {
          console.log(`- ID: ${doc.id}`);
          console.log(`  Data: ${JSON.stringify(d, null, 2)}`);
        }
      });
    } catch (e) {
      console.log(`Error reading ${colName}:`, e.message);
    }
  }
}

find().then(() => process.exit(0));
