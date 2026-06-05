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

async function verify() {
  console.log('=== VERIFYING FIRESTORE STATE ===');
  
  const usersSnap = await getDocs(collection(db, 'users'));
  const profilesSnap = await getDocs(collection(db, 'profiles'));
  
  const usersMap = new Map();
  usersSnap.forEach(d => usersMap.set(d.id, { id: d.id, ...d.data() }));
  
  const profilesMap = new Map();
  profilesSnap.forEach(d => profilesMap.set(d.id, { id: d.id, ...d.data() }));

  let errors = 0;
  let missingFieldsCount = 0;
  let alignmentMismatches = 0;

  console.log('\n--- Checking User Documents ---');
  for (const [uid, user] of usersMap) {
    const missing = [];
    if (!user.gender) missing.push('gender');
    if (!user.age) missing.push('age');
    if (!user.denomination) missing.push('denomination');
    if (!user.location) missing.push('location');
    if (!user.dob) missing.push('dob');
    
    if (missing.length > 0) {
      console.error(`❌ User ${user.fullName} (${uid}) is missing fields: ${missing.join(', ')}`);
      missingFieldsCount++;
      errors++;
    } else {
      console.log(`✅ User ${user.fullName} (${uid}) has all core fields. Gender: ${user.gender}, Age: ${user.age}, Location: ${user.location}`);
    }

    // Check profile alignment
    const profile = profilesMap.get(uid);
    if (!profile) {
      console.error(`❌ No profile doc found with matching ID ${uid} for user ${user.fullName}`);
      alignmentMismatches++;
      errors++;
    } else {
      // Check if status is trimmed
      if (profile.status !== profile.status.trim()) {
        console.error(`❌ Profile ${profile.fullName} has untrimmed status: "${profile.status}"`);
        errors++;
      }
    }
  }

  console.log('\n--- Checking Profile Documents ---');
  for (const [pid, profile] of profilesMap) {
    const user = usersMap.get(pid);
    if (!user) {
      // It might be a demo profile without a user document, check if it's correct
      console.log(`ℹ️ Profile ${profile.fullName} (${pid}) has no matching user document (expected for some offline/mock profiles).`);
    } else {
      console.log(`✅ Profile ${profile.fullName} (${pid}) matches user document ID.`);
    }
  }

  console.log('\n--- CURATED MATCHES MOCK POOL CHECK ---');
  let malesCount = 0;
  let femalesCount = 0;
  for (const [pid, profile] of profilesMap) {
    if (profile.status === 'approved') {
      if (profile.gender === 'Male') malesCount++;
      if (profile.gender === 'Female') femalesCount++;
    }
  }
  console.log(`Approved Candidates Pool: Male count = ${malesCount}, Female count = ${femalesCount}`);

  if (malesCount > 0 && femalesCount > 0) {
    console.log(`✅ Curated matches candidate pool is set up correctly (has both genders).`);
  } else {
    console.error(`❌ Curated matches candidate pool does not have both genders: Male = ${malesCount}, Female = ${femalesCount}`);
    errors++;
  }

  console.log('\n=== VERIFICATION SUMMARY ===');
  if (errors === 0) {
    console.log('✅ ALL CHECKS PASSED SUCCESSFULLY!');
  } else {
    console.error(`❌ FAILED WITH ${errors} ERRORS.`);
    console.error(`- Missing fields: ${missingFieldsCount}`);
    console.error(`- Alignment mismatches: ${alignmentMismatches}`);
  }
}

verify().then(() => process.exit(0)).catch(err => {
  console.error(err);
  process.exit(1);
});
