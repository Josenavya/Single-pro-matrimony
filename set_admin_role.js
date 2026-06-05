import { initializeApp } from "firebase/app";
import { getFirestore, doc, updateDoc } from "firebase/firestore";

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

async function update() {
  const uid = "ba5cYuk4cSOd2vxgn11QVf7fQht1"; // srini@wine.com
  console.log(`Attempting to set role: admin for UID: ${uid}...`);
  try {
    const userRef = doc(db, "users", uid);
    await updateDoc(userRef, { role: "admin" });
    console.log("Successfully updated role to admin!");
  } catch (err) {
    console.error("Failed to update role:", err.message);
  }
}

update().then(() => process.exit(0));
