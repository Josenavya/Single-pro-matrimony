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

const uid = "ba5cYuk4cSOd2vxgn11QVf7fQht1";

async function inspect() {
  console.log("=== INSPECTING SRINI ===");
  try {
    const pDoc = await getDoc(doc(db, "profiles", uid));
    if (pDoc.exists()) {
      const d = pDoc.data();
      console.log("Profiles - governmentIdImage:", d.governmentIdImage);
      console.log("Profiles - governmentIdType:", d.governmentIdType);
      console.log("Profiles - status:", d.status);
      console.log("Profiles - verifiedBadge:", d.verifiedBadge);
    } else {
      console.log("Profiles: Does not exist");
    }
  } catch (err) {
    console.log("Error reading profiles:", err.message);
  }

  try {
    const uDoc = await getDoc(doc(db, "users", uid));
    if (uDoc.exists()) {
      const d = uDoc.data();
      console.log("Users - governmentIdImage:", d.governmentIdImage);
      console.log("Users - governmentIdType:", d.governmentIdType);
      console.log("Users - status:", d.status);
      console.log("Users - verifiedBadge:", d.verifiedBadge);
    } else {
      console.log("Users: Does not exist");
    }
  } catch (err) {
    console.log("Error reading users:", err.message);
  }

  try {
    const vDoc = await getDoc(doc(db, "verifications", uid));
    if (vDoc.exists()) {
      const d = vDoc.data();
      console.log("Verifications - governmentIdImage:", d.governmentIdImage);
      console.log("Verifications - governmentIdType:", d.governmentIdType);
      console.log("Verifications - verificationScore:", d.verificationScore);
      console.log("Verifications - verificationStatus:", d.verificationStatus);
      console.log("Verifications - extractedData:", JSON.stringify(d.extractedData, null, 2));
    } else {
      console.log("Verifications: Does not exist");
    }
  } catch (err) {
    console.log("Error reading verifications:", err.message);
  }
}

inspect().then(() => process.exit(0));
