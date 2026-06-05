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

async function inspect() {
  const profileId = "9v8jjDkRp2cEdcLNJsSK";
  console.log(`--- Inspecting Profile ID: ${profileId} ---`);
  
  const snap = await getDoc(doc(db, "profiles", profileId));
  if (snap.exists()) {
    console.log("Profile Data:", JSON.stringify(snap.data(), null, 2));
  } else {
    console.log("Profile Document does not exist");
  }

  // Also check if there is a corresponding verifications document
  const verSnap = await getDoc(doc(db, "verifications", profileId));
  if (verSnap.exists()) {
    console.log("Verification Data under Profile ID:", JSON.stringify(verSnap.data(), null, 2));
  } else {
    console.log("No Verification Document under Profile ID");
  }

  // Search all verifications to see if there is one that matches Bindu's name or other UIDs
  const allVer = await getDocs(collection(db, "verifications"));
  allVer.forEach(doc => {
    console.log(`Verification Doc ID: ${doc.id} -> `, JSON.stringify(doc.data(), null, 2));
  });
}

inspect().then(() => process.exit(0));
