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

async function list() {
  console.log("Listing users...");
  try {
    const snap = await getDocs(collection(db, "users"));
    snap.forEach(doc => {
      const d = doc.data();
      console.log(`- ID: ${doc.id}, Name: ${d.fullName}, Email: ${d.email}, Gender: ${d.gender}, Status: ${d.status}`);
    });
  } catch (e) {
    console.error("Error:", e);
  }
}

list().then(() => process.exit(0));
