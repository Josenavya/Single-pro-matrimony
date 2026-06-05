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
  const uid = "MPcbB21WZ9XOtthOOh7VxBuxcdt1";
  
  const userSnap = await getDoc(doc(db, "users", uid));
  console.log("--- users ---");
  console.log(userSnap.exists() ? userSnap.data() : "Not found");
  
  const profileSnap = await getDoc(doc(db, "profiles", uid));
  console.log("--- profiles ---");
  console.log(profileSnap.exists() ? profileSnap.data() : "Not found");

  const verSnap = await getDoc(doc(db, "verifications", uid));
  console.log("--- verifications ---");
  console.log(verSnap.exists() ? verSnap.data() : "Not found");
}

inspect().then(() => process.exit(0));
