import { initializeApp } from "firebase/app";
import { getFirestore, doc, getDoc, collection, getDocs } from "firebase/firestore";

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

async function check() {
  console.log("--- VERIFICATIONS ---");
  try {
    const snap = await getDocs(collection(db, "verifications"));
    console.log(`Found ${snap.size} verifications.`);
    snap.forEach(doc => {
      const d = doc.data();
      console.log(`- DocID: ${doc.id}`);
      console.log(`  governmentIdImage: ${d.governmentIdImage}`);
      console.log(`  verificationScore: ${d.verificationScore}`);
      console.log(`  verificationStatus: ${d.verificationStatus}`);
      console.log(`  extractedData:`, JSON.stringify(d.extractedData, null, 2));
    });
  } catch (err) {
    console.error("Error reading verifications:", err);
  }
}

check().then(() => process.exit(0));
