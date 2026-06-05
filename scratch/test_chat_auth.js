import { initializeApp } from "firebase/app";
import { getFirestore, collection, doc, getDocs, getDoc, addDoc, setDoc } from "firebase/firestore";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";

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

async function test() {
  try {
    console.log("Signing in as admin...");
    const cred = await signInWithEmailAndPassword(auth, "admin@singlepro.com", "admin123");
    console.log("Signed in. Admin UID:", cred.user.uid);

    console.log("\n=== Checking Admin Role Document ===");
    const adminDoc = await getDoc(doc(db, "users", cred.user.uid));
    if (adminDoc.exists()) {
      console.log("Admin doc data:", adminDoc.data());
    } else {
      console.log("No user document found for admin UID!");
    }

    console.log("\n=== Fetching first 5 users ===");
    const usersSnap = await getDocs(collection(db, "users"));
    console.log(`Found ${usersSnap.size} total users.`);
    const userIds = [];
    let count = 0;
    usersSnap.forEach(doc => {
      const data = doc.data();
      if (count < 5) {
        console.log(`- ${doc.id}: ${data.fullName || data.name} (${data.email}) role: ${data.role}`);
      }
      if (data.role !== "admin") {
        userIds.push(doc.id);
      }
      count++;
    });

    if (userIds.length === 0) {
      console.log("No non-admin users found to test chat with!");
      return;
    }

    const testUserId = userIds[0];
    console.log(`\nUsing non-admin user ID for test: ${testUserId}`);

    console.log(`\n=== Testing reading chats/${testUserId} (summary) ===`);
    try {
      const chatDoc = await getDoc(doc(db, "chats", testUserId));
      console.log("Summary exists?", chatDoc.exists());
      if (chatDoc.exists()) {
        console.log("Summary data:", chatDoc.data());
      }
    } catch (e) {
      console.error("Failed to read chat summary:", e.message);
    }

    console.log(`\n=== Testing reading messages for ${testUserId} ===`);
    try {
      const msgsSnap = await getDocs(collection(db, "chats", testUserId, "messages"));
      console.log(`Found ${msgsSnap.size} messages.`);
      msgsSnap.forEach(mDoc => {
        console.log(`  [${mDoc.id}] Sender: ${mDoc.data().senderId}, Text: ${mDoc.data().text}`);
      });
    } catch (e) {
      console.error("Failed to read messages:", e.message);
    }

    console.log(`\n=== Testing writing message to chats/${testUserId}/messages as admin ===`);
    try {
      const msgCollRef = collection(db, "chats", testUserId, "messages");
      const docRef = await addDoc(msgCollRef, {
        senderId: "admin",
        text: "Test admin message from node script at " + new Date().toISOString(),
        timestamp: new Date()
      });
      console.log("SUCCESS! Message written with doc ID:", docRef.id);
    } catch (e) {
      console.error("Failed to write message:", e.message);
    }

    console.log(`\n=== Testing updating chat summary chats/${testUserId} as admin ===`);
    try {
      const chatRef = doc(db, "chats", testUserId);
      await setDoc(chatRef, {
        lastMessageText: "Test admin message from node script",
        lastMessageSenderId: "admin",
        lastMessageTimestamp: new Date().toISOString()
      }, { merge: true });
      console.log("SUCCESS! Chat summary updated.");
    } catch (e) {
      console.error("Failed to update chat summary:", e.message);
    }

  } catch (err) {
    console.error("Test failed:", err);
  }
}

test().then(() => process.exit(0));
