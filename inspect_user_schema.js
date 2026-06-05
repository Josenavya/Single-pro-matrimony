import { initializeApp } from "firebase/app";
import { getFirestore, doc, getDoc } from "firebase/firestore";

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
  const uid = "kUImELuEvAWKgzguSba3xviN7C23";
  console.log(`--- Inspecting UID: ${uid} ---`);
  
  const userSnap = await getDoc(doc(db, "users", uid));
  if (userSnap.exists()) {
    console.log("\n* users document data:", JSON.stringify(userSnap.data(), null, 2));
  } else {
    console.log("\n* users document does not exist");
  }
  
  const profileSnap = await getDoc(doc(db, "profiles", "1M2UFg5K1ISrvU9drU1s"));
  if (profileSnap.exists()) {
    console.log("\n* profiles document data:", JSON.stringify(profileSnap.data(), null, 2));
  } else {
    console.log("\n* profiles document does not exist");
  }
}

inspect().then(() => process.exit(0));
