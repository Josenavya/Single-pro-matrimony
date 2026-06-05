import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc, setDoc, deleteDoc, updateDoc } from 'firebase/firestore';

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

// Names that are clearly Male to correct
const MALE_NAMES = ['ram', 'mani', 'ashwin', 'tarun', 'aswin', 'suresh', 'krishna'];

async function migrate() {
  console.log('--- FETCHING USERS AND PROFILES ---');
  
  const usersSnap = await getDocs(collection(db, 'users'));
  const profilesSnap = await getDocs(collection(db, 'profiles'));
  
  const users = [];
  usersSnap.forEach(d => users.push({ id: d.id, ...d.data() }));
  
  const profiles = [];
  profilesSnap.forEach(d => profiles.push({ id: d.id, ...d.data() }));
  
  console.log(`Found ${users.length} users and ${profiles.length} profiles in Firestore.`);

  // 1. Unify and migrate existing profiles to use Auth UID as the document ID
  for (const user of users) {
    const uid = user.id;
    const uName = (user.fullName || '').toLowerCase().trim();
    
    // Find if a profile document exists for this user
    let matchingProfile = profiles.find(p => p.id === uid);
    if (!matchingProfile) {
      // Find by name similarity if ID does not match
      matchingProfile = profiles.find(p => (p.fullName || '').toLowerCase().trim() === uName);
    }
    
    // Determine the correct gender for this user
    let gender = user.gender || (matchingProfile ? matchingProfile.gender : '');
    const isMaleName = MALE_NAMES.some(m => uName.includes(m));
    if (isMaleName) {
      gender = 'Male';
    } else if (gender && gender.trim().toLowerCase() === 'female') {
      gender = 'Female';
    } else if (!gender) {
      // Default fallback
      gender = 'Female';
    }

    let status = (user.status || (matchingProfile ? matchingProfile.status : 'pending')).trim();
    if (!status) status = 'pending';

    if (matchingProfile) {
      console.log(`Migrating profile for user ${user.fullName} (${uid}) matched with old profile ID (${matchingProfile.id})...`);
      
      const cleanProfileData = {
        ...matchingProfile,
        fullName: user.fullName || matchingProfile.fullName,
        gender: gender,
        status: status,
        age: matchingProfile.age || user.age || 25,
        dob: matchingProfile.dob || user.dob || '01.01.2001',
        location: matchingProfile.location || user.location || 'USA',
        denomination: matchingProfile.denomination || user.denomination || 'General Conference SDA',
      };
      
      // Save profile with user's UID as document ID
      await setDoc(doc(db, 'profiles', uid), cleanProfileData);
      
      // Delete old profile if it has a different ID
      if (matchingProfile.id !== uid) {
        console.log(`Deleting old profile document ${matchingProfile.id} ...`);
        await deleteDoc(doc(db, 'profiles', matchingProfile.id));
      }
      
      // Update user document with synced fields
      console.log(`Updating user document ${uid} with synced core fields...`);
      await updateDoc(doc(db, 'users', uid), {
        gender: gender,
        age: cleanProfileData.age,
        dob: cleanProfileData.dob,
        location: cleanProfileData.location,
        denomination: cleanProfileData.denomination,
        status: status,
        profileCompleted: true
      });
      
    } else {
      // Create a default profile for users who don't have one
      console.log(`No profile found for user ${user.fullName} (${uid}). Creating a default profile...`);
      
      const defaultAge = user.age || 25;
      const defaultDob = user.dob || '01.01.2001';
      const defaultLoc = user.location || 'USA';
      const defaultDenom = user.denomination || 'General Conference SDA';
      
      const defaultProfile = {
        fullName: user.fullName || 'Anonymous User',
        gender: gender,
        age: defaultAge,
        dob: defaultDob,
        location: defaultLoc,
        denomination: defaultDenom,
        division: 'North American Division',
        maritalStatus: 'Unmarried',
        occupation: 'Professional',
        aboutMe: 'Devout SDA member seeking a spiritually supportive partner.',
        status: status,
        createdAt: new Date(),
        image: user.photoURL || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400',
        interests: ['music', 'reading', 'nature'],
        preferences: {
          minAge: 20,
          maxAge: 35,
          denominations: ['General Conference SDA', 'SDA Reform Movement'],
          locations: ['USA', 'Canada']
        }
      };
      
      await setDoc(doc(db, 'profiles', uid), defaultProfile);
      
      // Update user document
      await updateDoc(doc(db, 'users', uid), {
        gender: gender,
        age: defaultAge,
        dob: defaultDob,
        location: defaultLoc,
        denomination: defaultDenom,
        status: status,
        profileCompleted: true
      });
    }
  }

  // 2. Add high-quality mock approved MALE profiles to the database
  console.log('\n--- ADDING MOCK APPROVED MALE PROFILES ---');
  const mockMales = [
    {
      uid: 'mock_male_samuel',
      email: 'samuel@example.com',
      fullName: 'Samuel Andrews',
      gender: 'Male',
      age: 27,
      dob: '12.04.1999',
      location: 'USA',
      denomination: 'General Conference SDA',
      division: 'North American Division',
      maritalStatus: 'Unmarried',
      occupation: 'Registered Nurse',
      aboutMe: 'Active church youth leader, love outdoor hiking, playing guitar, and serving the community. Seeking a dedicated SDA partner.',
      partnerPreference: 'Looking for a kind, family-oriented, and devout SDA partner who values faith and continuous growth.',
      image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400',
      interests: ['hiking', 'music', 'technology', 'volunteering'],
      vegNonVeg: 'Veg',
      drinks: 'No',
      smoking: 'No',
      baptizedSdaMember: 'Yes',
      yearsAsSdaMember: '7',
      faithLevel: 'Strong SDA Believer',
      prefMinAge: '20',
      prefMaxAge: '30',
      acceptableMaritalStatus: ['Never Married'],
      status: 'approved'
    },
    {
      uid: 'mock_male_david',
      email: 'david@example.com',
      fullName: 'David Miller',
      gender: 'Male',
      age: 28,
      dob: '05.08.1997',
      location: 'USA',
      denomination: 'SDA Reform Movement',
      division: 'North American Division',
      maritalStatus: 'Unmarried',
      occupation: 'Civil Engineer',
      aboutMe: 'Dedicated professional active in the SDA Reform Movement. I enjoy Bible study, gardening, and healthy vegetarian cooking.',
      partnerPreference: 'Looking for a faithful and loving partner with similar spiritual standards and a quiet, supportive disposition.',
      image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=400',
      interests: ['gardening', 'hiking', 'reading', 'nature'],
      vegNonVeg: 'Veg',
      drinks: 'No',
      smoking: 'No',
      baptizedSdaMember: 'Yes',
      yearsAsSdaMember: '10',
      faithLevel: 'Strong SDA Believer',
      prefMinAge: '21',
      prefMaxAge: '29',
      acceptableMaritalStatus: ['Never Married'],
      status: 'approved'
    }
  ];

  for (const mm of mockMales) {
    const uid = mm.uid;
    console.log(`Creating mock approved male user/profile: ${mm.fullName} (${uid})...`);
    
    // Write user document
    await setDoc(doc(db, 'users', uid), {
      fullName: mm.fullName,
      email: mm.email,
      gender: mm.gender,
      age: mm.age,
      dob: mm.dob,
      location: mm.location,
      denomination: mm.denomination,
      photoURL: mm.image,
      status: mm.status,
      role: 'user',
      profileCompleted: true,
      createdAt: new Date()
    });

    // Write profile document
    await setDoc(doc(db, 'profiles', uid), {
      fullName: mm.fullName,
      gender: mm.gender,
      age: mm.age,
      dob: mm.dob,
      location: mm.location,
      denomination: mm.denomination,
      division: mm.division,
      maritalStatus: mm.maritalStatus,
      occupation: mm.occupation,
      aboutMe: mm.aboutMe,
      partnerPreference: mm.partnerPreference,
      image: mm.image,
      interests: mm.interests,
      vegNonVeg: mm.vegNonVeg,
      drinks: mm.drinks,
      smoking: mm.smoking,
      baptizedSdaMember: mm.baptizedSdaMember,
      yearsAsSdaMember: mm.yearsAsSdaMember,
      faithLevel: mm.faithLevel,
      prefMinAge: mm.prefMinAge,
      prefMaxAge: mm.prefMaxAge,
      acceptableMaritalStatus: mm.acceptableMaritalStatus,
      status: mm.status,
      createdAt: new Date(),
      preferences: {
        minAge: parseInt(mm.prefMinAge),
        maxAge: parseInt(mm.prefMaxAge),
        denominations: [mm.denomination],
        locations: [mm.location],
        interests: mm.interests
      }
    });
  }

  console.log('--- MIGRATION COMPLETE ---');
}

migrate().then(() => process.exit(0)).catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
