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
  console.log("Reading profiles...");
  try {
    const snap = await getDocs(collection(db, "profiles"));
    snap.forEach(doc => {
      const d = doc.data();
      const email = d.email || "";
      const fullName = d.fullName || "";
      const role = d.role || "";
      if (email || role || fullName.toLowerCase().includes("admin") || email.includes("wine")) {
        console.log(`DocID: ${doc.id}`);
        console.log(`  Name: ${fullName}`);
        console.log(`  Email: ${email}`);
        console.log(`  Role: ${role}`);
        console.log(`  Status: ${d.status}`);
      }
    });
  } catch (err) {
    console.error("Error reading profiles:", err.message);
  }
}

find().then(() => process.exit(0));
