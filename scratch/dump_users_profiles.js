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
  console.log('=== USERS COLLECTION ===');
  const usersSnap = await getDocs(collection(db, 'users'));
  usersSnap.forEach(d => {
    const data = d.data();
    console.log(`User ID: ${d.id} | Name: ${data.fullName} | Status: ${data.status} | Completed: ${data.profileCompleted}`);
  });

  console.log('\n=== PROFILES COLLECTION ===');
  const profilesSnap = await getDocs(collection(db, 'profiles'));
  profilesSnap.forEach(d => {
    const data = d.data();
    console.log(`Profile ID: ${d.id} | Name: ${data.fullName} | Status: ${data.status}`);
  });

  console.log('\n=== MATCHES COLLECTION ===');
  const matchesSnap = await getDocs(collection(db, 'matches'));
  matchesSnap.forEach(d => {
    const data = d.data();
    console.log(`Match ID: ${d.id} | User1: ${data.user1Id} | User2: ${data.user2Id} | adminAssistanceStatus: ${data.adminAssistanceStatus}`);
  });
}

dump().then(() => process.exit(0)).catch(err => {
  console.error(err);
  process.exit(1);
});
