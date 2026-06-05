import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { collection, onSnapshot, doc, getDoc, query, where, setDoc, updateDoc, addDoc, getDocs, orderBy, increment, deleteDoc, or } from "firebase/firestore";
import { auth, db } from "../firebase";
import { signOut } from "firebase/auth";
import { RegistrationData, Profile } from '../types';
import { mockProfiles } from '../data/mockProfiles';
import { decryptMessage } from '../utils/cryptoUtils';

export interface ToastNotification {
  id: string;
  title: string;
  message: string;
  type: 'support' | 'match';
  targetId?: string;
  timestamp: number;
}

interface AppContextType {
  registration: RegistrationData;
  updateRegistration: (data: Partial<RegistrationData>) => void;
  resetRegistration: () => void;
  currentUser: any | null;
  setCurrentUser: (user: any | null) => void;
  isAdmin: boolean;
  setIsAdmin: (isAdmin: boolean) => void;
  savedMatches: string[];
  toggleSaveMatch: (profileId: string) => void;
  profiles: Profile[];
  addProfile: (profile: Profile) => void;
  // Interests State
  sentInterests: string[];
  receivedInterests: string[];
  acceptedInterests: string[];
  sendInterest: (profileId: string) => Promise<boolean>;
  acceptInterest: (profileId: string) => Promise<void>;
  declineInterest: (profileId: string) => Promise<void>;
  notification: ToastNotification | null;
  setNotification: (notification: ToastNotification | null) => void;
  supportUnreadCount: number;
  matchesUnreadCount: number;
  resetSupportUnreadCount: () => Promise<void>;
  resetMatchUnreadCount: (matchId: string) => Promise<void>;
  blockedIds: string[];
  blockUser: (targetUserId: string) => Promise<void>;
  reportUser: (targetUserId: string, reason: string, details: string) => Promise<void>;
  fixedPartnerId: string | null;
}

const defaultRegistration: RegistrationData = {
  profileFor: 'Self',
  fullName: '',
  email: '',
  mobile: '',
};

const getDefaultProfileImage = (gender?: string) => {
  const low = (gender || '').toLowerCase();
  return low.startsWith('f')
    ? 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150'
    : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150';
};

const normalizeArrayField = (value: any) => {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    return value.split(',').map((item) => item.trim()).filter(Boolean);
  }
  return [];
};

const isActiveProfileData = (item: any) => {
  if (!item) return false;
  const status = String(item.status || '').toLowerCase();
  return status !== 'deleted' && status !== 'banned' && status !== 'suspended' && status !== 'flagged';
};

const isMockImage = (imageStr?: string) => {
  if (!imageStr) return false;
  if (!imageStr.startsWith("data:image")) return false;
  
  let hash = 0;
  for (let i = 0; i < imageStr.length; i++) {
    hash = (hash << 5) - hash + imageStr.charCodeAt(i);
    hash |= 0;
  }
  
  const badHashes = [
    2105601434,   // Aanish A (monument scenery)
    -1008216757,  // sara / Angel (wave scenery)
    -32137590,    // Clara / Sangeetha / Ria / Maria / ram (church altar scenery)
    -1680381518,  // Thaheera Naseere (bridge scenery)
    1731371068,   // suresh (checklist screenshot)
    -174884205,   // mala / ashwin (placeholder scenery)
    -225789033,   // karan (placeholder scenery)
    -997920516,   // sarath / arjun (placeholder)
    698092774,    // leo Cartal (placeholder)
    -1353631673,  // Anthony (placeholder)
    767395204,    // Alex (placeholder)
    -957672186,   // Srinivasan (placeholder)
    37147684,     // ashwin (placeholder)
    -1757959360,  // wine (placeholder)
    -285438718    // wine user (placeholder)
  ];
  
  return badHashes.includes(hash);
};

const mergeProfileDocuments = (profiles: any[], profileDocs: any[], users: any[]) => {
  const allProfiles = [...profiles];
  profileDocs.forEach((doc) => {
    if (!allProfiles.some((item) => item.id === doc.id)) {
      allProfiles.push(doc);
    }
  });

  const unified: any[] = [];
  const matchedUserIds = new Set<string>();
  const activeUsers = users.filter(isActiveProfileData);
  const activeUserIds = new Set(activeUsers.map((user) => user.id));

  allProfiles.forEach((profile) => {
    if (!isActiveProfileData(profile)) {
      return;
    }

    // Match strictly by ID (UID) to avoid name-based duplicates
    const matchingUser = activeUsers.find((user) => user.id === profile.id);

    // Drop orphaned profile records that no longer have a parent active user document.
    if (!matchingUser && !activeUserIds.has(profile.id)) {
      return;
    }

    const gender = (profile.gender || matchingUser?.gender || '').toLowerCase();
    const defaultPhoto = getDefaultProfileImage(gender);
    const profilePhoto = profile.image || matchingUser?.photoURL || profile.profilePhoto || matchingUser?.profilePhoto || defaultPhoto;
    const isVerified = !!(profile.verified || matchingUser?.verified || profile.verifiedBadge || matchingUser?.verifiedBadge);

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
        verified: isVerified,
        verifiedBadge: isVerified,
        status: profile.status || matchingUser.status || 'pending',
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
        verified: isVerified,
        verifiedBadge: isVerified,
        status: profile.status || 'pending',
        interests: normalizeArrayField(profile.interests),
      });
    }
  });

  activeUsers.forEach((user) => {
    if (!matchedUserIds.has(user.id)) {
      const gender = (user.gender || '').toLowerCase();
      const defaultPhoto = getDefaultProfileImage(gender);
      const profilePhoto = user.photoURL || user.profilePhoto || defaultPhoto;
      const isVerified = !!(user.verified || user.verifiedBadge);
      unified.push({
        ...user,
        id: user.id,
        image: profilePhoto,
        photoURL: profilePhoto,
        profilePhoto: profilePhoto,
        gender: gender,
        verified: isVerified,
        verifiedBadge: isVerified,
        status: user.status || 'pending',
        interests: normalizeArrayField(user.interests),
      });
    }
  });

  return unified;
};

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [registration, setRegistration] = useState<RegistrationData>(() => {
    const saved = localStorage.getItem('sda_registration');
    return saved ? JSON.parse(saved) : defaultRegistration;
  });

  const [currentUser, setCurrentUserState] = useState<any | null>(() => {
    try {
      const saved = localStorage.getItem('sda_currentUser');
      return saved && saved !== 'undefined' ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });

  const [isAdmin, setIsAdmin] = useState<boolean>(() => {
    const saved = localStorage.getItem('sda_isAdmin');
    return saved === 'true';
  });

  const [savedMatches, setSavedMatches] = useState<string[]>(() => {
    const saved = localStorage.getItem('sda_savedMatches');
    return saved ? JSON.parse(saved) : [];
  });

  // Interests real-time states
  const [rawSent, setRawSent] = useState<any[]>([]);
  const [rawReceived, setRawReceived] = useState<any[]>([]);
  const [rawMatches, setRawMatches] = useState<any[]>([]);

  // Real-time synchronization of interests from Firestore
  useEffect(() => {
    if (!currentUser?.uid) {
      setRawSent([]);
      setRawReceived([]);
      setRawMatches([]);
      return;
    }

    const myUid = currentUser.uid;

    const qSent = query(collection(db, "interests"), where("senderId", "==", myUid));
    const qReceived = query(collection(db, "interests"), where("receiverId", "==", myUid));

    const unsubSent = onSnapshot(qSent, (snap) => {
      const list = snap.docs.map(doc => ({ ...doc.data(), id: doc.id }));
      setRawSent(list);
    }, (error) => {
      console.warn("Failed to subscribe to sent interests:", error);
    });

    const unsubReceived = onSnapshot(qReceived, (snap) => {
      const list = snap.docs.map(doc => ({ ...doc.data(), id: doc.id }));
      setRawReceived(list);
    }, (error) => {
      console.warn("Failed to subscribe to received interests:", error);
    });

    return () => {
      unsubSent();
      unsubReceived();
    };
  }, [currentUser?.uid]);

  const sentInterests = React.useMemo(() => {
    return rawSent.filter(i => i.status === 'pending').map(i => i.receiverId);
  }, [rawSent]);

  const receivedInterests = React.useMemo(() => {
    return rawReceived.filter(i => i.status === 'pending').map(i => i.senderId);
  }, [rawReceived]);

  const acceptedInterests = React.useMemo(() => {
    const fromSent = rawSent.filter(i => i.status === 'accepted').map(i => i.receiverId);
    const fromReceived = rawReceived.filter(i => i.status === 'accepted').map(i => i.senderId);
    const fromMatches = rawMatches.filter(m => m.status === 'accepted').map(m => {
      return m.user1Id === currentUser?.uid ? m.user2Id : m.user1Id;
    });
    return Array.from(new Set([...fromSent, ...fromReceived, ...fromMatches]));
  }, [rawSent, rawReceived, rawMatches, currentUser?.uid]);

  const [profiles, setProfiles] = useState<Profile[]>(mockProfiles);

  // Resolved gender for the current user — fetched from Firestore if not in currentUser
  const [resolvedGender, setResolvedGender] = useState<'Male' | 'Female' | null>(null);

  // Fetch gender from Firestore 'users' collection whenever currentUser changes
  useEffect(() => {
    const stored = currentUser?.gender;
    if (stored) {
      const low = String(stored).toLowerCase();
      if (low === 'male' || low === 'female') {
        setResolvedGender(low === 'male' ? 'Male' : 'Female');
        return;
      }
    }
    if (!currentUser?.uid) {
      setResolvedGender(null);
      return;
    }
    // Fetch from Firestore to get the definitive gender value
    getDoc(doc(db, 'users', currentUser.uid)).then(snap => {
      if (snap.exists()) {
        const g = snap.data().gender;
        if (g) {
          const low = String(g).toLowerCase();
          if (low === 'male' || low === 'female') {
            setResolvedGender(low === 'male' ? 'Male' : 'Female');
            return;
          }
        }
      }
      // Final fallback: search profiles list
      const myProfile = profiles.find(p =>
        p.id === currentUser.uid ||
        p.email === currentUser.email
      );
      if (myProfile?.gender) {
        const low = String(myProfile.gender).toLowerCase();
        if (low === 'male' || low === 'female') {
          setResolvedGender(low === 'male' ? 'Male' : 'Female');
          return;
        }
      }
      setResolvedGender(null);
    }).catch(() => setResolvedGender(null));
  }, [currentUser?.uid, currentUser?.gender, profiles]);

  const [blockedByMe, setBlockedByMe] = useState<string[]>([]);
  const [blockedByOthers, setBlockedByOthers] = useState<string[]>([]);

  // Real-time block list synchronization
  useEffect(() => {
    if (!currentUser?.uid) {
      setBlockedByMe([]);
      setBlockedByOthers([]);
      return;
    }

    const q1 = query(collection(db, "blocks"), where("blockedBy", "==", currentUser.uid));
    const q2 = query(collection(db, "blocks"), where("blockedUser", "==", currentUser.uid));

    const unsub1 = onSnapshot(q1, (snap) => {
      setBlockedByMe(snap.docs.map(d => d.data().blockedUser));
    }, (err) => console.warn("Failed to listen to blocks by me:", err));

    const unsub2 = onSnapshot(q2, (snap) => {
      setBlockedByOthers(snap.docs.map(d => d.data().blockedBy));
    }, (err) => console.warn("Failed to listen to blocks by others:", err));

    return () => {
      unsub1();
      unsub2();
    };
  }, [currentUser?.uid]);

  const blockedIds = React.useMemo(() => {
    return Array.from(new Set([...blockedByMe, ...blockedByOthers]));
  }, [blockedByMe, blockedByOthers]);

  const fixedPartnerId = React.useMemo(() => {
    const myUid = currentUser?.uid;
    if (!myUid) return null;
    const fixedMatch = rawMatches.find(m => {
      const decision = m.reviews?.[myUid]?.decision;
      return m.status === 'accepted' && decision === 'fixed';
    });
    if (fixedMatch) {
      return fixedMatch.user1Id === myUid ? fixedMatch.user2Id : fixedMatch.user1Id;
    }
    return null;
  }, [rawMatches, currentUser?.uid]);

  const filteredProfiles = React.useMemo(() => {
    // Admins see every profile
    if (isAdmin) return profiles;

    let list = profiles;

    // Filter to ONLY approved, active profiles (excludes warned, pending, banned, suspended, deleted)
    list = list.filter(p => {
      const status = String(p.status || '').toLowerCase();
      if (status !== 'approved') return false;

      // Exclude database seeded mock accounts
      if (p.id && p.id.startsWith('mock_')) return false;

      // Exclude placeholder scenery or UI screenshot images
      if (isMockImage(p.image)) return false;

      return true;
    });

    // Exclude own profile from the list at all times
    if (currentUser?.uid) {
      list = list.filter(p => p.id !== currentUser.uid && p.email !== currentUser.email);
    }

    // Filter out mutually blocked profiles
    if (blockedIds.length > 0) {
      list = list.filter(p => !blockedIds.includes(p.id));
    }

    if (resolvedGender) {
      const oppositeGender = resolvedGender.toLowerCase() === 'male' ? 'female' : 'male';
      return list.filter(p => (p.gender || '').toLowerCase() === oppositeGender);
    }
    return list;
  }, [profiles, currentUser, isAdmin, resolvedGender, blockedIds]);

  // Real-time listener to check if the current user is banned/suspended/deleted
  useEffect(() => {
    if (!currentUser?.uid || isAdmin) return;

    const userRef = doc(db, "users", currentUser.uid);
    const unsub = onSnapshot(userRef, (snap) => {
      if (!snap.exists()) {
        alert("Your account has been deleted or removed from the website by the administrator.");
        signOut(auth)
          .then(() => {
            setCurrentUser(null);
            window.location.href = "/login";
          })
          .catch((err) => {
            setCurrentUser(null);
            window.location.href = "/login";
          });
        return;
      }
      const data = snap.data();
      if (data.status === "banned" || data.status === "suspended") {
        alert("This account has been banned/suspended by the administrator.");
        signOut(auth)
          .then(() => {
            setCurrentUser(null);
            window.location.href = "/login";
          })
          .catch((err) => {
            console.warn("Failed to sign out banned user:", err);
            setCurrentUser(null);
            window.location.href = "/login";
          });
      }
    }, (error) => {
      console.warn("Failed to listen to current user doc status:", error);
    });

    return () => unsub();
  }, [currentUser?.uid, isAdmin]);

  useEffect(() => {
    if (!currentUser?.uid) return;

    const userRef = doc(db, "users", currentUser.uid);
    const profileRef = doc(db, "profiles", currentUser.uid);
    const singularProfileRef = doc(db, "profile", currentUser.uid);

    const syncCurrentUser = (snapshotData: any) => {
      if (!snapshotData) return;
      setCurrentUser((prev) => ({
        ...prev,
        ...snapshotData,
      }));
    };

    const unsubUser = onSnapshot(userRef, (snap) => {
      if (snap.exists()) syncCurrentUser(snap.data());
    }, (error) => console.warn("Failed to sync current user from users collection:", error));

    const unsubProfile = onSnapshot(profileRef, (snap) => {
      if (snap.exists()) syncCurrentUser(snap.data());
    }, (error) => console.warn("Failed to sync current user from profiles collection:", error));

    const unsubProfileSingular = onSnapshot(singularProfileRef, (snap) => {
      if (snap.exists()) syncCurrentUser(snap.data());
    }, (error) => console.warn("Failed to sync current user from profile collection:", error));

    return () => {
      unsubUser();
      unsubProfile();
      unsubProfileSingular();
    };
  }, [currentUser?.uid]);

  useEffect(() => {
    let profilesList: any[] = [];
    let profileDocs: any[] = [];
    let usersList: any[] = [];

    const notify = () => {
      const merged = mergeProfileDocuments(profilesList, profileDocs, usersList);
      const hasFirebaseProfiles = profilesList.length > 0 || profileDocs.length > 0 || usersList.length > 0;
      if (hasFirebaseProfiles) {
        setProfiles(merged);
      } else {
        setProfiles(mockProfiles.map((mock) => ({
          ...mock,
          image: mock.image || getDefaultProfileImage(mock.gender)
        })));
      }
    };

    const unsubProfiles = onSnapshot(collection(db, "profiles"), (snapshot) => {
      profilesList = snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id }));
      notify();
    }, (error) => {
      console.warn("Failed to subscribe to 'profiles' collection:", error);
      notify();
    });

    const unsubProfileSingular = onSnapshot(collection(db, "profile"), (snapshot) => {
      profileDocs = snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id }));
      notify();
    }, (error) => {
      console.warn("Failed to subscribe to 'profile' collection:", error);
      notify();
    });

    const unsubUsers = onSnapshot(collection(db, "users"), (snapshot) => {
      usersList = snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id }));
      notify();
    }, (error) => {
      console.warn("Failed to subscribe to 'users' collection:", error);
      notify();
    });

    return () => {
      unsubProfiles();
      unsubProfileSingular();
      unsubUsers();
    };
  }, []);

  useEffect(() => {
    localStorage.setItem('sda_registration', JSON.stringify(registration));
  }, [registration]);

  const updateRegistration = (data: Partial<RegistrationData>) => {
    setRegistration((prev) => ({ ...prev, ...data }));
  };

  const resetRegistration = () => {
    setRegistration(defaultRegistration);
    localStorage.removeItem('sda_registration');
  };

  const setCurrentUser = (user: any | null) => {
    setCurrentUserState(user);
    if (!user) {
      localStorage.removeItem('sda_currentUser');
      localStorage.removeItem('sda_isAdmin');
      localStorage.removeItem('isLoggedIn');
      setIsAdmin(false);
    } else {
      localStorage.setItem('isLoggedIn', 'true');
    }
  };

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('sda_currentUser', JSON.stringify(currentUser));
    }
  }, [currentUser]);

  const setAdminMode = (admin: boolean) => {
    setIsAdmin(admin);
    localStorage.setItem('sda_isAdmin', admin ? 'true' : 'false');
  };

  const toggleSaveMatch = (profileId: string) => {
    setSavedMatches((prev) => {
      const updated = prev.includes(profileId)
        ? prev.filter((id) => id !== profileId)
        : [...prev, profileId];
      localStorage.setItem('sda_savedMatches', JSON.stringify(updated));
      return updated;
    });
  };

  const addProfile = (newProfile: Profile) => {
    setProfiles((prev) => [newProfile, ...prev]);
  };

  const isActiveProfileData = (item: any) => {
    if (!item) return false;
    const status = String(item.status || '').toLowerCase();
    return !['deleted', 'banned', 'suspended', 'flagged'].includes(status);
  };

  const getTargetAvailability = async (profileId: string) => {
    try {
      const userSnap = await getDoc(doc(db, 'users', profileId));
      if (!userSnap.exists()) {
        return false;
      }
      return isActiveProfileData(userSnap.data());
    } catch (err) {
      console.warn('Failed to verify target profile availability:', err);
      return false;
    }
  };

  const sendInterest = async (profileId: string) => {
    if (!currentUser?.uid) return false;
    const myUid = currentUser.uid;

    const target = profiles.find(p => p.id === profileId);
    if (!target) {
      alert('This profile is no longer available.');
      return false;
    }

    const status = String(target.status || '').toLowerCase();
    if (['deleted', 'banned', 'suspended', 'flagged'].includes(status)) {
      alert('This profile is no longer available.');
      return false;
    }

    if (target.id === myUid || target.email === currentUser.email) {
      alert('You cannot send an interest to your own profile.');
      return false;
    }

    if (!isAdmin && resolvedGender && target.gender === resolvedGender) {
      alert('You cannot send an interest to a same-gender profile.');
      return false;
    }

    if (acceptedInterests.includes(profileId)) {
      alert('You already have an active connection with this member.');
      return false;
    }

    const isAvailable = await getTargetAvailability(profileId);
    if (!isAvailable) {
      alert('This profile is no longer available.');
      return false;
    }

    try {
      await setDoc(doc(db, "interests", `${myUid}_${profileId}`), {
        senderId: myUid,
        receiverId: profileId,
        status: 'pending',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }, { merge: true });
      return true;
    } catch (err: any) {
      console.error("Failed to send interest:", err);
      alert("Failed to send interest: " + err.message + "\n\nPlease check your Firestore Security Rules for the 'interests' collection.");
      return false;
    }
  };

  const acceptInterest = async (profileId: string) => {
    if (!currentUser?.uid) return;
    const myUid = currentUser.uid;

    const docRef1 = doc(db, "interests", `${profileId}_${myUid}`);
    const docRef2 = doc(db, "interests", `${myUid}_${profileId}`);

    try {
      const snap1 = await getDoc(docRef1);
      if (snap1.exists()) {
        await updateDoc(docRef1, { status: 'accepted', updatedAt: new Date().toISOString() });
      } else {
        await setDoc(docRef2, { status: 'accepted', updatedAt: new Date().toISOString() }, { merge: true });
      }

      // Automatically create a match in the matches collection
      const myName = currentUser.fullName || currentUser.displayName || currentUser.email?.split('@')[0] || 'User';
      const myPhoto = currentUser.photoURL || currentUser.image || '';
      const myDenomination = currentUser.denomination || currentUser.church || 'SDA Member';

      const partnerProfile = profiles.find(p => p.id === profileId);
      const partnerName = partnerProfile?.fullName || 'Partner';
      const partnerPhoto = partnerProfile?.image || '';
      const partnerDenomination = partnerProfile?.denomination || 'SDA Member';

      const matchesRef = collection(db, "matches");
      const qMatches = query(matchesRef, or(where("user1Id", "==", myUid), where("user2Id", "==", myUid)));
      const snapMatches = await getDocs(qMatches);
      const matchDoc = snapMatches.docs.find(d => {
        const data = d.data();
        return (data.user1Id === myUid && data.user2Id === profileId) || 
               (data.user1Id === profileId && data.user2Id === myUid);
      });

      if (!matchDoc) {
        await addDoc(matchesRef, {
          user1Id: myUid,
          user2Id: profileId,
          user1Name: myName,
          user1Photo: myPhoto,
          user1Denomination: myDenomination,
          user2Name: partnerName,
          user2Photo: partnerPhoto,
          user2Denomination: partnerDenomination,
          status: "accepted",
          gmeetStatus: "idle",
          adminAssistance: {},
          adminAssistanceStatus: "none",
          reviews: {},
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
      }
    } catch (err: any) {
      console.error("Failed to accept interest:", err);
      alert("Failed to accept interest: " + err.message + "\n\nPlease check your Firestore Security Rules for the 'interests' and 'matches' collections.");
    }
  };

  const [supportUnreadCount, setSupportUnreadCount] = useState<number>(0);
  const [matchesUnreadCount, setMatchesUnreadCount] = useState<number>(0);
  const [notification, setNotification] = useState<ToastNotification | null>(null);

  // Helper for key derivation
  const deriveMatchKey = async (matchId: string): Promise<CryptoKey> => {
    const enc = new TextEncoder();
    const keyMaterial = await window.crypto.subtle.importKey(
      'raw', enc.encode(matchId), 'PBKDF2', false, ['deriveKey']
    );
    return window.crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: enc.encode('sda-matrimony-chat-v1'),
        iterations: 100_000,
        hash: 'SHA-256'
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  };

  const profilesRef = useRef<Profile[]>(profiles);
  useEffect(() => {
    profilesRef.current = profiles;
  }, [profiles]);

  useEffect(() => {
    if (!currentUser?.uid) {
      setNotification(null);
      setSupportUnreadCount(0);
      setMatchesUnreadCount(0);
      return;
    }

    const myUid = currentUser.uid;
    const activeListeners = new Map<string, () => void>();
    const matchKeys = new Map<string, CryptoKey>();

    // 0. Support Chat Summary Doc Listener (for unread count)
    const chatDocRef = doc(db, "chats", myUid);
    const unsubChatDoc = onSnapshot(chatDocRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setSupportUnreadCount(data.userReceivedCount || 0);
      } else {
        setSupportUnreadCount(0);
      }
    }, (error) => {
      console.warn("Support chat summary subscription error:", error);
    });

    // 1. Support Chat messages listener
    let isSupportInit = false;
    const supportQuery = query(
      collection(db, "chats", myUid, "messages"),
      orderBy("timestamp", "asc")
    );
    const unsubSupport = onSnapshot(supportQuery, (snap) => {
      if (!isSupportInit) {
        isSupportInit = true;
        return;
      }
      snap.docChanges().forEach((change) => {
        if (change.type === "added") {
          const msg = change.doc.data();
          if (msg.senderId === "admin") {
            setNotification({
              id: change.doc.id,
              title: "Administrative Support Desk",
              message: msg.text || "📷 Image attachment received",
              type: "support",
              timestamp: Date.now()
            });
          }
        }
      });
    }, (error) => {
      console.warn("Global support messages subscription error:", error);
    });

    // 2. Matches Chat messages listener
    const matchesQuery = query(collection(db, "matches"), or(where("user1Id", "==", myUid), where("user2Id", "==", myUid)));
    const unsubMatches = onSnapshot(matchesQuery, (snap) => {
      const userMatches = snap.docs.filter(d => {
        const data = d.data();
        return data.user1Id === myUid || data.user2Id === myUid;
      });

      const userMatchesData = userMatches.map(d => ({ ...d.data(), id: d.id }));
      setRawMatches(userMatchesData);

      // Calculate total match unread count!
      const totalMatchUnread = userMatches.reduce((sum, d) => {
        const data = d.data();
        const myUnread = data.user1Id === myUid ? (data.user1UnreadCount || 0) : (data.user2UnreadCount || 0);
        return sum + myUnread;
      }, 0);
      setMatchesUnreadCount(totalMatchUnread);

      const newMatchIds = new Set(userMatches.map(m => m.id));

      // Clear inactive match listeners
      for (const [matchId, unsub] of activeListeners.entries()) {
        if (!newMatchIds.has(matchId)) {
          unsub();
          activeListeners.delete(matchId);
          matchKeys.delete(matchId);
        }
      }

      // Add new match listeners
      userMatches.forEach((matchDoc) => {
        const matchId = matchDoc.id;
        if (!activeListeners.has(matchId)) {
          const matchData = matchDoc.data();
          const partnerId = matchData.user1Id === myUid ? matchData.user2Id : matchData.user1Id;
          const partnerName = matchData.user1Id === myUid ? matchData.user2Name : matchData.user1Name;

          let isMatchInit = false;

          const qMsgs = query(
            collection(db, "matches", matchId, "messages"),
            orderBy("createdAt", "asc")
          );

          const unsubMsgs = onSnapshot(qMsgs, async (msgSnap) => {
            if (!isMatchInit) {
              isMatchInit = true;
              return;
            }

            msgSnap.docChanges().forEach(async (change) => {
              if (change.type === "added") {
                const msgData = change.doc.data();
                if (msgData.senderId === partnerId) {
                  let text = "";
                  if (msgData.encryptedText && msgData.iv) {
                    try {
                      let sharedKey = matchKeys.get(matchId);
                      if (!sharedKey) {
                        sharedKey = await deriveMatchKey(matchId);
                        matchKeys.set(matchId, sharedKey);
                      }
                      text = await decryptMessage(msgData.encryptedText, msgData.iv, sharedKey);
                    } catch (err) {
                      console.warn("Failed to decrypt message in background:", err);
                      text = "🔒 Encrypted Message";
                    }
                  } else {
                    text = msgData.text || "Sent a message";
                  }

                  const partnerProfile = profilesRef.current.find(p => p.id === partnerId);
                  const dynamicPartnerName = partnerProfile?.fullName || partnerName || "New Match Message";

                  setNotification({
                    id: change.doc.id,
                    title: dynamicPartnerName,
                    message: text,
                    type: "match",
                    targetId: partnerId,
                    timestamp: Date.now()
                  });
                }
              }
            });
          });

          activeListeners.set(matchId, unsubMsgs);
        }
      });
    }, (error) => {
      console.warn("Global matches subscription error:", error);
    });

    return () => {
      unsubChatDoc();
      unsubSupport();
      unsubMatches();
      for (const unsub of activeListeners.values()) {
        unsub();
      }
    };
  }, [currentUser?.uid]);

  const resetSupportUnreadCount = async () => {
    if (!currentUser?.uid) return;
    try {
      const chatRef = doc(db, "chats", currentUser.uid);
      await updateDoc(chatRef, { userReceivedCount: 0 });
    } catch (err) {
      console.warn("Failed to reset support unread count:", err);
    }
  };

  const resetMatchUnreadCount = async (matchId: string) => {
    if (!currentUser?.uid) return;
    try {
      const matchDocRef = doc(db, "matches", matchId);
      const matchSnap = await getDoc(matchDocRef);
      if (matchSnap.exists()) {
        const matchData = matchSnap.data();
        if (matchData.user1Id === currentUser.uid) {
          await updateDoc(matchDocRef, { user1UnreadCount: 0 });
        } else if (matchData.user2Id === currentUser.uid) {
          await updateDoc(matchDocRef, { user2UnreadCount: 0 });
        }
      }
    } catch (err) {
      console.warn("Failed to reset match unread count:", err);
    }
  };

  const blockUser = async (targetUserId: string) => {
    if (!currentUser?.uid) return;
    try {
      const blockId = `${currentUser.uid}_${targetUserId}`;
      const blockRef = doc(db, "blocks", blockId);
      await setDoc(blockRef, {
        blockedBy: currentUser.uid,
        blockedUser: targetUserId,
        createdAt: new Date().toISOString()
      });

      // Clear existing interest relationships
      const myUid = currentUser.uid;
      const interestsToDelete = [
        `${myUid}_${targetUserId}`,
        `${targetUserId}_${myUid}`
      ];
      for (const id of interestsToDelete) {
        await deleteDoc(doc(db, "interests", id)).catch(() => {});
      }

      // Clear active match documents
      const matchesRef = collection(db, "matches");
      const snap = await getDocs(query(matchesRef));
      const matchDoc = snap.docs.find(d => {
        const data = d.data();
        return (
          (data.user1Id === myUid && data.user2Id === targetUserId) ||
          (data.user1Id === targetUserId && data.user2Id === myUid)
        );
      });
      if (matchDoc) {
        await deleteDoc(doc(db, "matches", matchDoc.id)).catch(() => {});
      }
    } catch (err) {
      console.warn("Failed to block user:", err);
    }
  };

  const reportUser = async (targetUserId: string, reason: string, details: string) => {
    if (!currentUser?.uid) return;
    try {
      const reportId = 'report_' + Date.now();
      const reportDoc = {
        id: reportId,
        reporterId: currentUser.uid,
        reportedId: targetUserId,
        reason: `${reason}: ${details.trim()}`,
        status: 'pending',
        createdAt: new Date().toISOString()
      };
      await setDoc(doc(db, 'reports', reportId), reportDoc);
    } catch (err) {
      console.warn("Failed to submit user report:", err);
      throw err;
    }
  };

  const declineInterest = async (profileId: string) => {
    if (!currentUser?.uid) return;
    const myUid = currentUser.uid;
    const docRef1 = doc(db, "interests", `${profileId}_${myUid}`);
    try {
      await setDoc(docRef1, { status: 'declined', updatedAt: new Date().toISOString() }, { merge: true });
    } catch (err: any) {
      console.error("Failed to decline interest:", err);
      alert("Failed to decline interest: " + err.message + "\n\nPlease check your Firestore Security Rules for the 'interests' collection.");
    }
  };

  return (
    <AppContext.Provider
      value={{
        registration,
        updateRegistration,
        resetRegistration,
        currentUser,
        setCurrentUser,
        isAdmin,
        setIsAdmin: setAdminMode,
        savedMatches,
        toggleSaveMatch,
        profiles: filteredProfiles,
        addProfile,
        sentInterests,
        receivedInterests,
        acceptedInterests,
        sendInterest,
        acceptInterest,
        declineInterest,
        notification,
        setNotification,
        supportUnreadCount,
        matchesUnreadCount,
        resetSupportUnreadCount,
        resetMatchUnreadCount,
        blockedIds,
        blockUser,
        reportUser,
        fixedPartnerId,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
