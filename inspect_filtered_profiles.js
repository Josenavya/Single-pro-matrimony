import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";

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

const getDefaultProfileImage = (gender) => {
  const low = (gender || '').toLowerCase();
  return low.startsWith('f')
    ? 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150'
    : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150';
};

const normalizeArrayField = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    return value.split(',').map((item) => item.trim()).filter(Boolean);
  }
  return [];
};

const isActiveProfileData = (item) => {
  if (!item) return false;
  const status = String(item.status || '').toLowerCase();
  return !['deleted', 'banned', 'suspended', 'flagged'].includes(status);
};

const mergeProfileDocuments = (profiles, profileDocs, users) => {
  const allProfiles = [...profiles];
  profileDocs.forEach((doc) => {
    if (!allProfiles.some((item) => item.id === doc.id)) {
      allProfiles.push(doc);
    }
  });

  const unified = [];
  const matchedUserIds = new Set();
  const activeUsers = users.filter(isActiveProfileData);
  const activeUserIds = new Set(activeUsers.map((user) => user.id));

  allProfiles.forEach((profile) => {
    if (!isActiveProfileData(profile)) return;
    const matchingUser = activeUsers.find((user) => user.id === profile.id || (user.fullName && profile.fullName && user.fullName === profile.fullName));
    if (!matchingUser && !activeUserIds.has(profile.id)) return;

    const gender = (profile.gender || matchingUser?.gender || '').toLowerCase();
    const defaultPhoto = getDefaultProfileImage(gender);
    const profilePhoto = profile.image || matchingUser?.photoURL || profile.profilePhoto || matchingUser?.profilePhoto || defaultPhoto;

    if (matchingUser) {
      matchedUserIds.add(matchingUser.id);
      unified.push({
        ...matchingUser,
        ...profile,
        id: profile.id || matchingUser.id,
        image: profilePhoto,
        photoURL: profilePhoto,
        profilePhoto: profilePhoto,
        gender: gender,
        interests: normalizeArrayField(profile.interests || matchingUser.interests),
      });
    } else {
      unified.push({
        ...profile,
        id: profile.id,
        image: profilePhoto,
        photoURL: profilePhoto,
        profilePhoto: profilePhoto,
        gender: gender,
        interests: normalizeArrayField(profile.interests),
      });
    }
  });

  activeUsers.forEach((user) => {
    if (!matchedUserIds.has(user.id)) {
      const gender = (user.gender || '').toLowerCase();
      const defaultPhoto = getDefaultProfileImage(gender);
      const profilePhoto = user.photoURL || user.profilePhoto || defaultPhoto;
      unified.push({
        ...user,
        id: user.id,
        image: profilePhoto,
        photoURL: profilePhoto,
        profilePhoto: profilePhoto,
        gender: gender,
        interests: normalizeArrayField(user.interests),
      });
    }
  });

  return unified;
};

async function test() {
  const pSnap = await getDocs(collection(db, "profiles"));
  const profilesList = pSnap.docs.map(doc => ({ ...doc.data(), id: doc.id }));

  const psSnap = await getDocs(collection(db, "profile"));
  const profileDocs = psSnap.docs.map(doc => ({ ...doc.data(), id: doc.id }));

  const uSnap = await getDocs(collection(db, "users"));
  const usersList = uSnap.docs.map(doc => ({ ...doc.data(), id: doc.id }));

  const merged = mergeProfileDocuments(profilesList, profileDocs, usersList);
  console.log(`Total merged profiles: ${merged.length}`);

  // Simulate filteredProfiles logic for male user "herald" (resolvedGender = "Male")
  const currentUser = { uid: "qIzLF3XdjNNVcsXF8Rp3hUE3Rfy1", email: "herald@gmail.com", gender: "Male" };
  const resolvedGender = "Male";
  const blockedIds = [];

  let list = merged;

  // Filter out banned/suspended/flagged/deleted users
  list = list.filter(p =>
    p.status !== 'banned' &&
    p.status !== 'suspended' &&
    p.status !== 'flagged' &&
    p.status !== 'deleted'
  );

  // Exclude own profile
  list = list.filter(p => p.id !== currentUser.uid && p.email !== currentUser.email);

  console.log(`List after initial filtering: ${list.length}`);

  if (resolvedGender) {
    const oppositeGender = resolvedGender === 'Male' ? 'Female' : 'Male';
    console.log(`Opposite gender is: ${oppositeGender}`);
    const finalFiltered = list.filter(p => {
      // Print comparisons for debugging
      return p.gender === oppositeGender;
    });
    console.log(`Final filtered count (matching exact oppositeGender): ${finalFiltered.length}`);
    finalFiltered.forEach(p => {
      console.log(`- ${p.fullName} (gender: ${p.gender})`);
    });

    const finalFilteredCaseInsensitive = list.filter(p => {
      return (p.gender || '').toLowerCase() === oppositeGender.toLowerCase();
    });
    console.log(`Final filtered count (case-insensitive): ${finalFilteredCaseInsensitive.length}`);
    finalFilteredCaseInsensitive.forEach(p => {
      console.log(`- ${p.fullName} (gender: ${p.gender})`);
    });
  }
}

test().then(() => process.exit(0));
