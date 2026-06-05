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

async function inspect(uid) {
  console.log(`\n=== Inspecting UID: ${uid} ===`);
  const userSnap = await getDoc(doc(db, "users", uid));
  if (userSnap.exists()) {
    console.log("Users Col:", JSON.stringify(userSnap.data(), null, 2));
  } else {
    console.log("Users Col: NOT FOUND");
  }
  const profSnap = await getDoc(doc(db, "profiles", uid));
  if (profSnap.exists()) {
    console.log("Profiles Col:", JSON.stringify(profSnap.data(), null, 2));
  } else {
    console.log("Profiles Col: NOT FOUND");
  }
}

const targetUid = process.argv[2] || "k2cDz4viyNeFDABeRDq1iSzIjcr2";
inspect(targetUid).then(() => process.exit(0));
