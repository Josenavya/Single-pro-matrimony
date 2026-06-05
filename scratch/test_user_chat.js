import { initializeApp } from "firebase/app";
import { getFirestore, doc, collection, addDoc, setDoc, getDoc, getDocs } from "firebase/firestore";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";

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

const email = "chatuser_test_" + Math.floor(Math.random() * 100000) + "@example.com";
const password = "password123";

async function testUserChat() {
  try {
    console.log(`Creating user ${email}...`);
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    const uid = cred.user.uid;
    console.log(`User created. UID: ${uid}`);

    console.log(`\n=== 1. Testing writing to chats/${uid}/messages as standard user ===`);
    try {
      const msgCollRef = collection(db, "chats", uid, "messages");
      const docRef = await addDoc(msgCollRef, {
        senderId: uid,
        text: "Hello support! Standard user test message",
        timestamp: new Date()
      });
      console.log("SUCCESS! Message doc created:", docRef.id);
    } catch (e) {
      console.error("FAILED to write message:", e.message);
    }

    console.log(`\n=== 2. Testing writing to chats/${uid} (summary) as standard user ===`);
    try {
      const chatDocRef = doc(db, "chats", uid);
      await setDoc(chatDocRef, {
        userId: uid,
        participants: [uid, "admin"],
        lastMessageText: "Hello support! Standard user test message",
        lastMessageSenderId: uid,
        lastMessageTimestamp: new Date().toISOString()
      }, { merge: true });
      console.log("SUCCESS! Summary doc created/updated.");
    } catch (e) {
      console.error("FAILED to write summary doc:", e.message);
    }

    console.log(`\n=== 3. Testing reading chats/${uid}/messages as standard user ===`);
    try {
      const msgsSnap = await getDocs(collection(db, "chats", uid, "messages"));
      console.log(`SUCCESS! Found ${msgsSnap.size} messages.`);
    } catch (e) {
      console.error("FAILED to read messages:", e.message);
    }

    console.log(`\n=== 4. Testing reading chats/${uid} (summary) as standard user ===`);
    try {
      const chatDoc = await getDoc(doc(db, "chats", uid));
      console.log("SUCCESS! Summary read. Exists?", chatDoc.exists());
    } catch (e) {
      console.error("FAILED to read summary doc:", e.message);
    }

    console.log(`\n=== 5. Testing writing to chats/some_other_uid/messages as standard user ===`);
    try {
      const otherUid = "other_user_uid_123";
      const msgCollRef = collection(db, "chats", otherUid, "messages");
      await addDoc(msgCollRef, {
        senderId: uid,
        text: "Hack message to another user's chat",
        timestamp: new Date()
      });
      console.log("SUCCESS! Written to other user's chat (Security issue if successful)");
    } catch (e) {
      console.log("EXPECTED FAILURE - Write blocked:", e.message);
    }

  } catch (err) {
    console.error("Setup failed:", err.message);
  }
}

testUserChat().then(() => process.exit(0));
