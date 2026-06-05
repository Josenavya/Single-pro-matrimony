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

async function check() {
  const userId = "01X4bQkTHcWWKOjjhYFJGtgrpU32";
  console.log(`Checking messages for user: ${userId}`);
  const snap = await getDocs(collection(db, "chats", userId, "messages"));
  console.log(`Found ${snap.size} messages.`);
  snap.forEach(doc => {
    console.log(doc.id, doc.data());
  });
}

check().then(() => process.exit(0));
