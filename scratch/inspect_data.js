import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc, getDoc } from 'firebase/firestore';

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

async function inspect() {
  const targetId = '5SjsPxVAbuUK127IDiNPwM8GD5B3';
  console.log(`=== Inspecting ID: ${targetId} ===`);
  
  for (const coll of ['users', 'profiles', 'profile', 'verifications']) {
    const docRef = doc(db, coll, targetId);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      console.log(`Found in [${coll}]:`, JSON.stringify(snap.data()));
    } else {
      console.log(`Not found in [${coll}]`);
    }
  }

  console.log('\n=== Searching by name "Thaheera Naseere" ===');
  for (const coll of ['users', 'profiles', 'profile']) {
    const snap = await getDocs(collection(db, coll));
    snap.forEach(d => {
      const name = d.data().fullName || d.data().name || '';
      if (name.toLowerCase().includes('thaheera')) {
        console.log(`Found in [${coll}] with ID ${d.id}:`, JSON.stringify(d.data()));
      }
    });
  }
}

inspect().then(() => process.exit(0)).catch(err => {
  console.error(err);
  process.exit(1);
});
