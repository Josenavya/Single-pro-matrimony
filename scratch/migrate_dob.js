import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, doc, updateDoc } from "firebase/firestore";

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

// Helper to determine DOB based on name or age
const determineDOB = (fullName, age) => {
  const name = (fullName || "").toLowerCase().trim();
  if (name.includes("daisy")) return "21.08.2004";
  if (name.includes("vishvavasanth")) return "25.07.2003";
  if (name.includes("thaheera")) return "11.08.2005";
  
  if (age) {
    const currentYear = 2026;
    const birthYear = currentYear - parseInt(age, 10);
    return `01.01.${birthYear}`;
  }
  return "01.01.2000";
};

async function runMigration() {
  console.log("Starting DOB Migration...");
  
  // 1. Migrate "profiles" collection
  console.log("\n--- Migrating profiles collection ---");
  const profilesSnap = await getDocs(collection(db, "profiles"));
  console.log(`Found ${profilesSnap.size} documents in profiles`);
  
  let profileUpdatesCount = 0;
  for (const profileDoc of profilesSnap.docs) {
    const data = profileDoc.data();
    const dob = determineDOB(data.fullName, data.age);
    console.log(`Profile DocID: ${profileDoc.id} | Name: ${data.fullName} | Age: ${data.age} -> Calculated DOB: ${dob}`);
    
    // Update document
    const docRef = doc(db, "profiles", profileDoc.id);
    await updateDoc(docRef, { dob });
    profileUpdatesCount++;
  }
  console.log(`Successfully updated ${profileUpdatesCount} documents in profiles.`);

  // 2. Migrate "users" collection (for consistency)
  console.log("\n--- Migrating users collection ---");
  const usersSnap = await getDocs(collection(db, "users"));
  console.log(`Found ${usersSnap.size} documents in users`);
  
  let userUpdatesCount = 0;
  for (const userDoc of usersSnap.docs) {
    const data = userDoc.data();
    // Use matching profiles details if needed, or get from userDoc directly
    const dob = determineDOB(data.fullName, data.age);
    console.log(`User DocID: ${userDoc.id} | Name: ${data.fullName} | Age: ${data.age} -> Calculated DOB: ${dob}`);
    
    const docRef = doc(db, "users", userDoc.id);
    await updateDoc(docRef, { dob });
    userUpdatesCount++;
  }
  console.log(`Successfully updated ${userUpdatesCount} documents in users.`);
  
  console.log("\nMigration completed successfully!");
}

runMigration().then(() => process.exit(0)).catch(err => {
  console.error("Migration failed:", err);
  process.exit(1);
});
