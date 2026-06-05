import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, updatePassword } from 'firebase/auth';
import { getFirestore, doc, setDoc } from 'firebase/firestore';

const config = {
  apiKey: 'AIzaSyCCPcpWeJAKhoGU0x3cF7rH5ACtm55vIjE',
  authDomain: 'single-pro-admin.firebaseapp.com',
  projectId: 'single-pro-admin',
  storageBucket: 'single-pro-admin.firebasestorage.app',
  messagingSenderId: '102756725321',
  appId: '1:102756725321:web:1dc51fdcc322c2982f4598'
};
const app = initializeApp(config);
const auth = getAuth(app);
const db = getFirestore(app);

const adminEmail = 'admin@singlepro.com';
const adminPass = 'admin123';

async function registerAdmin() {
  console.log(`Attempting to create admin account: ${adminEmail}...`);
  try {
    const cred = await createUserWithEmailAndPassword(auth, adminEmail, adminPass);
    const uid = cred.user.uid;
    console.log(`Success! Created user in Firebase Auth with UID: ${uid}`);
    
    // Create users doc
    await setDoc(doc(db, 'users', uid), {
      fullName: 'System Administrator',
      email: adminEmail,
      role: 'admin',
      status: 'approved',
      profileCompleted: true,
      createdAt: new Date()
    });
    console.log('Created users document.');
    
  } catch (err) {
    if (err.code === 'auth/email-already-in-use') {
      console.log('Admin account already exists in Firebase Auth. Trying to update/reset password to admin123...');
      try {
        const cred = await signInWithEmailAndPassword(auth, adminEmail, 'admin123');
        console.log('Successfully logged in with admin123. Password is correct!');
        const uid = cred.user.uid;
        await setDoc(doc(db, 'users', uid), {
          fullName: 'System Administrator',
          email: adminEmail,
          role: 'admin',
          status: 'approved',
          profileCompleted: true,
          createdAt: new Date()
        }, { merge: true });
        console.log('Updated users document with admin role.');
      } catch (loginErr) {
        console.log('Could not login with admin123. Resetting password...');
        // We will try to reset or notify, or let's create a temporary session
        console.error('Password reset not possible without existing session or admin SDK, please delete user admin@singlepro.com in Firebase Console and re-run this script.');
      }
    } else {
      console.error('Error creating admin account:', err);
    }
  }
}

registerAdmin().then(() => process.exit(0)).catch(err => {
  console.error(err);
  process.exit(1);
});
