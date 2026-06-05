import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';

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

async function dump() {
  console.log('=== FULL MATCHES DATA ===');
  const matchesSnap = await getDocs(collection(db, 'matches'));
  matchesSnap.forEach(d => {
    const data = d.data();
    console.log(`\nMatch ID: ${d.id}`);
    console.log(`  user1Id: ${data.user1Id}`);
    console.log(`  user2Id: ${data.user2Id}`);
    console.log(`  user1Name: ${data.user1Name}`);
    console.log(`  user2Name: ${data.user2Name}`);
    console.log(`  adminAssistanceStatus: ${data.adminAssistanceStatus}`);
  });
}

dump().then(() => process.exit(0)).catch(err => { console.error(err); process.exit(1); });
