// Delete stale match documents that used the 'mock-user-id' placeholder
// These can never be resolved to a real user and should be cleaned up
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, deleteDoc, doc } from 'firebase/firestore';

const config = {
  apiKey: 'AIzaSyCCPcpWeJAKhoGU0x3cF7rH5ACtm55vIjE',
  authDomain: 'single-pro-admin.firebaseapp.com',
  projectId: 'single-pro-admin',
  storageBucket: 'single-pro-admin.firebasestorage.app',
  messagingSenderId: '102756725321',
  appId: '1:102756725321:web:1dc51fdcc322c2982f4598'
};

const app = initializeApp(config);
const db = getFirestore(app);

async function cleanup() {
  const matchesSnap = await getDocs(collection(db, 'matches'));
  let deleted = 0;
  for (const matchDoc of matchesSnap.docs) {
    const data = matchDoc.data();
    const isStale = data.user1Id === 'mock-user-id' || data.user2Id === 'mock-user-id'
                 || data.user1Id === 'user_02' || data.user1Id === 'user_13';
    if (isStale) {
      console.log(`Deleting stale match ${matchDoc.id} (user1: ${data.user1Id}, user2: ${data.user2Id})`);
      await deleteDoc(doc(db, 'matches', matchDoc.id));
      deleted++;
    } else {
      console.log(`Keeping match ${matchDoc.id} (user1: ${data.user1Id}, user2: ${data.user2Id})`);
    }
  }
  console.log(`\nDeleted ${deleted} stale match documents.`);
}

cleanup().then(() => process.exit(0)).catch(err => { console.error(err); process.exit(1); });
