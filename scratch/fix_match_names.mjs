import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, getDoc, doc, updateDoc } from 'firebase/firestore';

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

// Helper: look up a user name by ID from users or profiles collection
async function lookupName(id) {
  if (!id) return { name: 'Unknown', photo: '', denom: 'SDA Member' };
  
  // Try users collection first (keyed by auth UID)
  try {
    const snap = await getDoc(doc(db, 'users', id));
    if (snap.exists()) {
      const d = snap.data();
      return {
        name: d.fullName || d.displayName || id,
        photo: d.photoURL || d.image || '',
        denom: d.denomination || d.church || 'SDA Member'
      };
    }
  } catch (e) {}

  // Try profiles collection
  try {
    const snap = await getDoc(doc(db, 'profiles', id));
    if (snap.exists()) {
      const d = snap.data();
      return {
        name: d.fullName || id,
        photo: d.image || d.photoURL || '',
        denom: d.denomination || 'SDA Member'
      };
    }
  } catch (e) {}

  return { name: 'Unknown', photo: '', denom: 'SDA Member' };
}

async function migrate() {
  const matchesSnap = await getDocs(collection(db, 'matches'));
  let updated = 0;
  for (const matchDoc of matchesSnap.docs) {
    const data = matchDoc.data();
    const needsFix = !data.user1Name || !data.user2Name;
    if (!needsFix) {
      console.log(`SKIP ${matchDoc.id} — already has names: ${data.user1Name} / ${data.user2Name}`);
      continue;
    }
    console.log(`FIXING ${matchDoc.id} | user1: ${data.user1Id} | user2: ${data.user2Id}`);
    const u1 = data.user1Name ? null : await lookupName(data.user1Id);
    const u2 = data.user2Name ? null : await lookupName(data.user2Id);
    const patch = {};
    if (u1) {
      patch.user1Name = u1.name;
      patch.user1Photo = u1.photo;
      patch.user1Denomination = u1.denom;
    }
    if (u2) {
      patch.user2Name = u2.name;
      patch.user2Photo = u2.photo;
      patch.user2Denomination = u2.denom;
    }
    await updateDoc(doc(db, 'matches', matchDoc.id), patch);
    console.log(`  → Patched: ${patch.user1Name || data.user1Name} / ${patch.user2Name || data.user2Name}`);
    updated++;
  }
  console.log(`\nDone! Patched ${updated} match documents.`);
}

migrate().then(() => process.exit(0)).catch(err => {
  console.error(err);
  process.exit(1);
});
