import { initializeApp } from "firebase/app";
import { getFirestore, collection, addDoc, doc, setDoc } from "firebase/firestore";
import { getAuth, signInAnonymously } from "firebase/auth";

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
const auth = getAuth(app);

async function testFirebase() {
  try {
    console.log("Signing in anonymously...");
    const userCred = await signInAnonymously(auth);
    console.log("Signed in as:", userCred.user.uid);
    
    console.log("Attempting to write to /chats/test/messages...");
    const msgRef = collection(db, "chats", userCred.user.uid, "messages");
    await addDoc(msgRef, {
      text: "test",
      timestamp: new Date().toISOString()
    });
    console.log("SUCCESS! Write worked.");
    
    console.log("Attempting to update match...");
    const matchDocRef = doc(db, "matches", "test-match");
    await setDoc(matchDocRef, { test: true });
    console.log("SUCCESS! Match update worked.");

  } catch (err) {
    console.error("FIREBASE ERROR:", err.message);
  }
  process.exit(0);
}

testFirebase();
