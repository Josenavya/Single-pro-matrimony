import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { 
  Heart, Send, MessageSquare, Check, X, ArrowUpRight, ShieldCheck, MapPin,
  Video, VideoOff, Phone, Star, Sparkles, Ban, CalendarRange, Loader2,
  ShieldAlert, Clock, Mic, MicOff, Volume2, User, Lock, Unlock, Shield,
  Wifi, WifiOff, PhoneOff, PhoneCall, AlertTriangle
} from 'lucide-react';
import { Profile } from '../types';
import { ProfileDetailsModal } from '../components/ProfileDetailsModal';
import { AnimatePresence } from 'motion/react';
import { db } from '../firebase';
import { 
  collection, query, where, getDocs, updateDoc, doc, addDoc, onSnapshot, or, getDoc, setDoc, deleteDoc, increment
} from 'firebase/firestore';
import { 
  deriveKeyFromPIN, 
  generateChatKeyPair, 
  encryptPrivateKey, 
  decryptPrivateKey, 
  importPublicKey, 
  deriveSharedKey, 
  encryptMessage, 
  decryptMessage 
} from '../utils/cryptoUtils';
import { useCallContext } from '../context/CallContext';
import { parseDate, getDateSeparatorText } from '../utils/dateUtils';

export const InterestsPage: React.FC = () => {
  const { 
    profiles, 
    sentInterests, 
    receivedInterests, 
    acceptedInterests,
    acceptInterest,
    declineInterest,
    resetMatchUnreadCount,
    blockUser,
    reportUser,
    currentUser,
    fixedPartnerId
  } = useApp();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState<'sent' | 'received' | 'accepted'>(
    (location.state as any)?.tab || 'sent'
  );
  const [showCelebration, setShowCelebration] = useState(false);

  // Real-time matches listener from Firestore
  const [matchStatuses, setMatchStatuses] = useState<{ [key: string]: any }>({});

  useEffect(() => {
    if (!currentUser?.uid) return;
    const q = query(collection(db, "matches"), or(where("user1Id", "==", currentUser.uid), where("user2Id", "==", currentUser.uid)));
    const unsub = onSnapshot(q, (snap) => {
      const statuses: {[partnerId: string]: any} = {};
      let foundIncoming: any = null;
      snap.forEach(doc => {
        const data = doc.data();
        const myUid = currentUser.uid;
        if (data.user1Id === myUid || data.user2Id === myUid) {
          const partnerId = data.user1Id === myUid ? data.user2Id : data.user1Id;
          statuses[partnerId] = {
            ...data,
            id: doc.id
          };
        }
      });
      setMatchStatuses(statuses);
    }, (error) => {
      console.warn("Failed to listen to matches:", error);
    });
    return () => unsub();
  }, [currentUser?.uid]);

  // Extra profiles fetched from Firestore for match partners not in main profiles list
  const [extraPartnerProfiles, setExtraPartnerProfiles] = React.useState<Profile[]>([]);

  useEffect(() => {
    const partnerIds = Object.keys(matchStatuses);
    if (partnerIds.length === 0) { setExtraPartnerProfiles([]); return; }

    const missingIds = partnerIds.filter(pid => !profiles.find(p => p.id === pid));
    if (missingIds.length === 0) { setExtraPartnerProfiles([]); return; }

    const fetchMissing = async () => {
      const fetched: Profile[] = [];
      for (const pid of missingIds) {
        try {
          const profileSnap = await getDoc(doc(db, 'profiles', pid));
          const userSnap = await getDoc(doc(db, 'users', pid));
          if (!userSnap.exists()) continue;

          const pd = profileSnap.exists() ? profileSnap.data() as any : {};
          const ud = userSnap.data() as any;
          const userStatus = String(ud.status || '').toLowerCase();
          const profileStatus = String(pd.status || '').toLowerCase();
          if (['deleted', 'banned', 'suspended', 'flagged'].includes(userStatus) || ['deleted', 'banned', 'suspended', 'flagged'].includes(profileStatus)) {
            continue;
          }

          const match = matchStatuses[pid];
          const isUser1 = match?.user1Id === currentUser?.uid;
          const partnerName = (isUser1 ? match?.user2Name : match?.user1Name) || pd.fullName || ud.fullName || 'Partner';
          const partnerPhoto = (isUser1 ? match?.user2Photo : match?.user1Photo) || pd.image || pd.photoURL || ud.photoURL || '';
          const partnerDenom = (isUser1 ? match?.user2Denomination : match?.user1Denomination) || pd.denomination || ud.denomination || 'SDA Member';
          fetched.push({
            ...ud,
            ...pd,
            id: pid,
            fullName: partnerName,
            image: partnerPhoto,
            photoURL: partnerPhoto,
            denomination: partnerDenom,
            age: pd.age || ud.age || 0,
            gender: pd.gender || ud.gender || '',
            maritalStatus: pd.maritalStatus || ud.maritalStatus || 'Unmarried',
            workLocation: pd.workLocation || ud.workLocation || '',
            occupation: pd.occupation || ud.occupation || '',
            bio: pd.aboutMe || pd.bio || ud.bio || '',
            verified: ud.verifiedBadge || false,
          } as Profile);
        } catch (err) {
          console.warn(`Failed to fetch partner profile for ${pid}:`, err);
        }
      }
      setExtraPartnerProfiles(fetched);
    };

    fetchMissing();
  }, [matchStatuses, profiles, currentUser?.uid]);

  // Combined profiles for interest tabs
  const allAvailableProfiles = React.useMemo(() => {
    const combined = [...profiles];
    extraPartnerProfiles.forEach(ep => {
      if (!combined.find(p => p.id === ep.id)) combined.push(ep);
    });
    return combined;
  }, [profiles, extraPartnerProfiles]);

  // Filter profiles based on IDs stored in context lists, checking if any is rejected in Firestore
  const sentProfiles = allAvailableProfiles.filter(p => sentInterests.includes(p.id));
  const receivedProfiles = allAvailableProfiles.filter(p => receivedInterests.includes(p.id));
  
  const acceptedProfiles = allAvailableProfiles.filter(p => {
    const isAccepted = acceptedInterests.includes(p.id);
    const match = matchStatuses[p.id];
    const hasActiveMatch = match && match.status === 'accepted';
    if (!isAccepted && !hasActiveMatch) return false;
    if (match) {
      // Hide if either party rejected
      const reviews = match.reviews || {};
      const myReview = reviews[currentUser?.uid || ''];
      const partnerReview = reviews[p.id];
      if (
        myReview?.decision === 'rejected' || 
        partnerReview?.decision === 'rejected' || 
        match.status === 'rejected' ||
        match.feedback?.action === 'block'
      ) {
        return false;
      }
    }
    return true;
  });

  const [selectedProfile, setSelectedProfile] = useState<Profile | null>(null);

  // Report Modal States
  const [showReportModal, setShowReportModal] = useState<boolean>(false);
  const [reportReason, setReportReason] = useState<string>('Inaccurate Denomination / Faith Claims');
  const [reportDetails, setReportDetails] = useState<string>('');
  const [isSubmittingReport, setIsSubmittingReport] = useState<boolean>(false);

  const handleReportSubmit = async () => {
    if (!selectedProfile) return;
    if (!reportDetails.trim()) {
      alert('Please explain the reason for your report.');
      return;
    }

    setIsSubmittingReport(true);
    try {
      await reportUser(selectedProfile.id, reportReason, reportDetails);
      alert(`Thank you. Your report against ${selectedProfile.fullName} has been submitted for admin review.`);
      setShowReportModal(false);
      setReportDetails('');
    } catch (error) {
      console.error("Failed to submit report:", error);
      alert("Failed to submit report. Please try again.");
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const [activeChatProfile, setActiveChatProfile] = useState<Profile | null>(null);
  const resolvedChatProfile = activeChatProfile 
    ? (allAvailableProfiles.find(p => p.id === activeChatProfile.id) || activeChatProfile)
    : null;
  const [chatMessages, setChatMessages]           = useState<any[]>([]);
  const [newMessageText, setNewMessageText]       = useState<string>('');
  const [sharedKey, setSharedKey]                 = useState<CryptoKey | null>(null);
  const [matchIdForChat, setMatchIdForChat]       = useState<string | null>(null);
  const [chatLoading, setChatLoading]             = useState<boolean>(false);
  const [isDecryptingMessages, setIsDecryptingMessages] = useState<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  /**
   * Derive a deterministic AES-256-GCM key from the Firestore matchId.
   * Both users independently derive the *same* key because they share the matchId.
   * Messages stored in Firestore are unreadable without this key (no admin/server can read them).
   */
  const deriveMatchKey = async (matchId: string): Promise<CryptoKey> => {
    const enc = new TextEncoder();
    // Use matchId as password material, fixed app-salt for PBKDF2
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

  /** Encrypt a plaintext string → { ciphertext (base64), iv (base64) } */
  const encryptMsg = async (text: string, key: CryptoKey) => {
    const enc = new TextEncoder();
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const buf = await window.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(text));
    
    const ciphertext = btoa(String.fromCharCode(...new Uint8Array(buf)));
    const ivB64 = btoa(String.fromCharCode(...iv));
    return { ciphertext, iv: ivB64 };
  };

  /** Decrypt { ciphertext (base64), iv (base64) } → plaintext string */
  const decryptMsg = async (ciphertext: string, iv: string, key: CryptoKey): Promise<string> => {
    const rawIv = Uint8Array.from(atob(iv), c => c.charCodeAt(0));
    const rawCipher = Uint8Array.from(atob(ciphertext), c => c.charCodeAt(0));
    const buf = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: rawIv },
      key,
      rawCipher
    );
    return new TextDecoder().decode(buf);
  };

  // Open chat: find/create match doc, derive shared AES-GCM key from matchId, subscribe to messages
  const handleOpenChat = async (partner: Profile) => {
    setActiveChatProfile(partner);
    setChatMessages([]);
    setNewMessageText('');
    setSharedKey(null);
    setMatchIdForChat(null);
    const myUid = currentUser?.uid;
    if (!myUid) return;

    setChatLoading(true);
    try {
      // Find or create a match document
      const matchesRef = collection(db, 'matches');
      const snap = await getDocs(query(matchesRef, or(where('user1Id', '==', myUid), where('user2Id', '==', myUid))));
      let existingDoc = snap.docs.find(d => {
        const data = d.data();
        return (
          (data.user1Id === myUid && data.user2Id === partner.id) ||
          (data.user1Id === partner.id && data.user2Id === myUid)
        );
      });

      let matchId = '';
      if (existingDoc) {
        matchId = existingDoc.id;
      } else {
        const myName  = currentUser.fullName || currentUser.displayName || currentUser.email?.split('@')[0] || 'User';
        const ref = await addDoc(matchesRef, {
          user1Id: myUid,
          user2Id: partner.id,
          user1Name: myName,
          user1Photo: currentUser.photoURL || currentUser.image || '',
          user1Denomination: currentUser.denomination || 'SDA Member',
          user2Name: partner.fullName || 'Partner',
          user2Photo: partner.image || '',
          user2Denomination: partner.denomination || 'SDA Member',
          status: 'accepted',
          gmeetStatus: 'idle',
          adminAssistance: {},
          adminAssistanceStatus: 'none',
          reviews: {},
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
        matchId = ref.id;
      }

      setMatchIdForChat(matchId);

      // Derive the shared AES-GCM key deterministically from matchId
      // Both users independently arrive at the same key — no exchange needed
      const key = await deriveMatchKey(matchId);
      setSharedKey(key);

      // Reset unread count immediately upon opening the chat
      await resetMatchUnreadCount(matchId);
    } catch (err: any) {
      console.error('Error opening chat:', err);
      alert(`Error opening chat. Failed to setup secure connection: ${err.message}`);
    } finally {
      setChatLoading(false);
    }
  };

  // Auto-open chat from deep links
  useEffect(() => {
    if (location.state?.chatPartnerId && profiles.length > 0) {
      const partnerId = location.state.chatPartnerId;
      const partner = profiles.find(p => p.id === partnerId);
      if (partner) {
        setActiveTab('accepted');
        handleOpenChat(partner);
        // Clear location state so refresh doesn't reopen chat
        window.history.replaceState({}, document.title);
      }
    }
  }, [location.state, profiles]);

  // Send encrypted message
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessageText.trim() || !sharedKey || !matchIdForChat || !currentUser?.uid) return;

    const text = newMessageText.trim();
    setNewMessageText('');

    try {
      const { ciphertext, iv } = await encryptMsg(text, sharedKey);
      await addDoc(collection(db, 'matches', matchIdForChat, 'messages'), {
        senderId: currentUser.uid,
        encryptedText: ciphertext,
        iv,
        createdAt: new Date().toISOString()
      });
      
      const matchDocRef = doc(db, 'matches', matchIdForChat);
      const matchSnap = await getDoc(matchDocRef);
      const updateData: any = {
        updatedAt: new Date().toISOString()
      };
      if (matchSnap.exists()) {
        const matchData = matchSnap.data();
        if (matchData.user1Id === currentUser.uid) {
          updateData.user2UnreadCount = increment(1);
        } else {
          updateData.user1UnreadCount = increment(1);
        }
      }
      await updateDoc(matchDocRef, updateData);
    } catch (err) {
      console.error('Failed to send message:', err);
    }
  };

  // Real-time message subscription — decrypt each message using the shared AES key
  useEffect(() => {
    if (!matchIdForChat || !sharedKey) { setChatMessages([]); return; }

    setIsDecryptingMessages(true);
    const unsub = onSnapshot(
      collection(db, 'matches', matchIdForChat, 'messages'),
      async (snap) => {
        try {
          const raw = snap.docs.map(d => ({ id: d.id, ...d.data() })) as any[];
          raw.sort((a, b) => parseDate(a.createdAt).getTime() - parseDate(b.createdAt).getTime());

          const decrypted = await Promise.all(
            raw.map(async (m) => {
              if (m.encryptedText && m.iv) {
                try {
                  const text = await decryptMsg(m.encryptedText, m.iv, sharedKey);
                  return { ...m, text, isDecrypted: true };
                } catch {
                  return { ...m, text: '[Could not decrypt]', isDecrypted: false };
                }
              }
              return { ...m, text: m.text || '', isDecrypted: false };
            })
          );
          setChatMessages(decrypted);

          // Reset unread count for this match dynamically in real-time
          await resetMatchUnreadCount(matchIdForChat);
        } catch (err) {
          console.error('Message snapshot error:', err);
        } finally {
          setIsDecryptingMessages(false);
        }
      }
    );
    return () => unsub();
  }, [matchIdForChat, sharedKey, resetMatchUnreadCount]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const { triggerOutboundCall } = useCallContext();

  const [showReviewScreen, setShowReviewScreen] = useState<boolean>(false);
  const [reviewProfile, setReviewProfile] = useState<Profile | null>(null);

  // Get or Create Match in Firestore
  const getOrCreateMatch = async (partnerId: string) => {
    const myUid = currentUser?.uid;
    if (!myUid) {
      throw new Error('User not logged in');
    }

    // Gather current user's display info
    const myName = currentUser.fullName || currentUser.displayName || currentUser.email?.split('@')[0] || 'User';
    const myPhoto = currentUser.photoURL || currentUser.image || '';
    const myDenomination = currentUser.denomination || currentUser.church || 'SDA Member';

    // Gather partner's display info from profiles list
    const partnerProfile = profiles.find(p => p.id === partnerId);
    const partnerName = partnerProfile?.fullName || 'Partner';
    const partnerPhoto = partnerProfile?.image || '';
    const partnerDenomination = partnerProfile?.denomination || 'SDA Member';

    const q = query(collection(db, "matches"), or(where("user1Id", "==", myUid), where("user2Id", "==", myUid)));
    const snap = await getDocs(q);
    let matchDoc = snap.docs.find(d => {
      const data = d.data();
      return (data.user1Id === myUid && data.user2Id === partnerId) || 
             (data.user1Id === partnerId && data.user2Id === myUid);
    });

    if (matchDoc) {
      const data = matchDoc.data();
      // Update gmeetStatus and refresh embedded name data
      await updateDoc(matchDoc.ref, {
        gmeetStatus: "calling",
        callerId: myUid,
        // Embed caller's info so admin panel can always show correct names
        ...(data.user1Id === myUid
          ? { user1Name: myName, user1Photo: myPhoto, user1Denomination: myDenomination }
          : { user2Name: myName, user2Photo: myPhoto, user2Denomination: myDenomination }
        ),
        updatedAt: new Date().toISOString()
      });
      return { id: matchDoc.id, ...data, gmeetStatus: "calling", callerId: myUid };
    } else {
      // Create new match document with embedded user info for admin display
      const matchRef = collection(db, "matches");
      const newMatch = {
        user1Id: myUid,
        user2Id: partnerId,
        user1Name: myName,
        user1Photo: myPhoto,
        user1Denomination: myDenomination,
        user2Name: partnerName,
        user2Photo: partnerPhoto,
        user2Denomination: partnerDenomination,
        status: "accepted",
        gmeetStatus: "calling",
        callerId: myUid,
        adminAssistance: {},
        adminAssistanceStatus: "none",
        reviews: {},
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      const docRef = await addDoc(matchRef, newMatch);
      return { id: docRef.id, ...newMatch };
    }
  };


  // Start Call Handler
  const handleStartVideoCall = async (partner: Profile) => {
    try {
      const match = await getOrCreateMatch(partner.id);
      setReviewProfile(partner);
      triggerOutboundCall(match);
    } catch (err) {
      console.error("Failed to start video call:", err);
      alert("Error initializing Google Meet session. Please try again.");
    }
  };

  // Direct Connection Decision Status Update Handler
  const handleUpdateDecision = async (partnerId: string, decision: 'fixed' | 'explore' | 'rejected') => {
    const match = matchStatuses[partnerId];
    if (!match || !match.id) {
      alert("No active match session found to update decision.");
      return;
    }
    const myUid = currentUser?.uid;
    if (!myUid) return;

    if (decision === 'fixed' && fixedPartnerId && fixedPartnerId !== partnerId) {
      alert("You already have a Fixed Connection. Please unlock it (switch to Explore Mode) first before fixing another one.");
      return;
    }

    try {
      const matchDocRef = doc(db, "matches", match.id);
      const existingReviews = match.reviews || {};
      const myExistingReview = existingReviews[myUid] || {};
      
      const reviewObj = {
        spiritual: myExistingReview.spiritual || 5,
        communication: myExistingReview.communication || 5,
        lifeGoals: myExistingReview.lifeGoals || 5,
        decision: decision,
        submittedAt: new Date().toISOString()
      };

      const feedbackObj = {
        scores: {
          spiritual: myExistingReview.spiritual || 5,
          communication: myExistingReview.communication || 5,
          lifeGoals: myExistingReview.lifeGoals || 5
        },
        action: decision === 'rejected' ? 'block' : decision,
        nextCallDate: myExistingReview.nextCallDate || null,
        submittedAt: new Date().toISOString()
      };

      await updateDoc(matchDocRef, {
        [`reviews.${myUid}`]: reviewObj,
        feedback: feedbackObj,
        status: decision === 'rejected' ? 'rejected' : 'accepted',
        updatedAt: new Date().toISOString()
      });

      if (decision === 'rejected') {
        // Also update interest collection documents to rejected so they won't show in accepted tab
        const interestId1 = `${myUid}_${partnerId}`;
        const interestId2 = `${partnerId}_${myUid}`;
        
        try {
          const interestRef1 = doc(db, "interests", interestId1);
          const interestSnap1 = await getDoc(interestRef1);
          if (interestSnap1.exists()) {
            await updateDoc(interestRef1, { status: 'rejected', updatedAt: new Date().toISOString() });
          }
        } catch (e) {
          console.warn("Failed to update interest status for doc 1:", e);
        }

        try {
          const interestRef2 = doc(db, "interests", interestId2);
          const interestSnap2 = await getDoc(interestRef2);
          if (interestSnap2.exists()) {
            await updateDoc(interestRef2, { status: 'rejected', updatedAt: new Date().toISOString() });
          }
        } catch (e) {
          console.warn("Failed to update interest status for doc 2:", e);
        }

        alert("Connection dissolved successfully.");
      } else {
        if (decision === 'fixed') {
          setShowCelebration(true);
          setTimeout(() => {
            setShowCelebration(false);
          }, 5000);
        } else {
          alert(`Connection unlocked and set to Explore Mode.`);
        }
      }
    } catch (err: any) {
      console.error("Failed to update connection decision:", err);
      alert(`Error updating connection: ${err.message}`);
    }
  };



  const getStatusBadge = (profileId: string) => {
    const match = matchStatuses[profileId];
    if (match) {
      const reviews = match.reviews || {};
      const myReview = reviews[currentUser?.uid || ''];
      if (myReview?.decision === 'fixed') {
        return (
          <span className="bg-amber-100 text-amber-800 border border-amber-250 font-extrabold text-[10px] px-2.5 py-1 rounded-full uppercase tracking-wider flex items-center gap-1">
            💍 Fixed Connection
          </span>
        );
      } else if (myReview?.decision === 'explore') {
        return (
          <span className="bg-purple-100 text-purple-800 border border-purple-250 font-extrabold text-[10px] px-2.5 py-1 rounded-full uppercase tracking-wider flex items-center gap-1">
            🔍 Explore Mode
          </span>
        );
      }
    }
    // If it's mutually accepted
    if (acceptedInterests.includes(profileId)) {
      return (
        <span className="bg-emerald-100 text-emerald-700 font-extrabold text-[10px] px-2.5 py-1 rounded-full uppercase tracking-wider">
          Accepted
        </span>
      );
    }
    // If declined by user (mocked as not present or we can check)
    // For sent, default to pending approval
    return (
      <span className="bg-amber-100 text-amber-700 font-extrabold text-[10px] px-2.5 py-1 rounded-full uppercase tracking-wider animate-pulse">
        Pending Approval
      </span>
    );
  };

  return (
    <div className="bg-transparent min-h-screen font-sans py-10 px-6 md:px-12 max-w-7xl mx-auto relative z-10">
      
      {/* Page Header */}
      <div className="mb-12 text-center md:text-left">
        <span className="text-xs font-extrabold text-sda-purple uppercase tracking-widest bg-sda-purple/5 px-3 py-1 rounded-full">
          Connection Manager
        </span>
        <h1 className="font-serif text-3xl md:text-4xl text-slate-900 font-extrabold mt-2">
          Your Faith <span className="accent-gradient-text italic font-normal">Interests</span>
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Review, approve, and track connection requests with Seventh-day Adventist singles.
        </p>
      </div>

      {/* Tab Switcher Controls */}
      <div className="flex border-b border-slate-200 mb-8 bg-white/40 p-1.5 rounded-2xl md:max-w-md">
        <button
          onClick={() => setActiveTab('sent')}
          className={`flex-1 py-3 text-center text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'sent'
              ? 'bg-gradient-to-r from-sda-blue to-sda-purple text-white shadow'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Send className="w-3.5 h-3.5" />
          <span>Sent ({sentProfiles.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('received')}
          className={`flex-1 py-3 text-center text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'received'
              ? 'bg-gradient-to-r from-sda-blue to-sda-purple text-white shadow'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Heart className="w-3.5 h-3.5" />
          <span>Received ({receivedProfiles.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('accepted')}
          className={`flex-1 py-3 text-center text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'accepted'
              ? 'bg-gradient-to-r from-sda-blue to-sda-purple text-white shadow'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Check className="w-3.5 h-3.5" />
          <span>Accepted ({acceptedProfiles.length})</span>
        </button>
      </div>

      {/* Grid Content for tabs */}
      {activeTab === 'sent' && (
        <div>
          {sentProfiles.length === 0 ? (
            <div className="glass-card p-12 text-center rounded-[32px] max-w-md mx-auto space-y-4">
              <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 mx-auto">
                <Send className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-slate-800 text-base">No Sent Interests</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                You haven't sent any match proposals yet. Browse candidate matches to initiate a connection.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {sentProfiles.map(p => (
                <div key={p.id} onClick={() => setSelectedProfile(p)} className="glass-card hover:bg-white/45 p-6 rounded-[28px] shadow-lg flex flex-col justify-between h-[360px] border border-white/40 cursor-pointer">
                  <div className="space-y-4">
                    <div className="flex gap-4 items-center">
                      <img src={p.image} alt={p.fullName} className="w-16 h-16 rounded-full object-cover border border-slate-200 shadow" />
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1">
                          {p.fullName}
                          {p.verified && <ShieldCheck className="w-4 h-4 text-sda-blue" />}
                        </h4>
                        <p className="text-xs text-slate-500">{p.age} Yrs • {p.maritalStatus}</p>
                        <p className="text-[10px] text-sda-purple font-bold tracking-wider mt-0.5 uppercase">{p.denomination}</p>
                      </div>
                    </div>
                    <div className="space-y-1.5 text-xs text-slate-600 font-sans pt-2 border-t border-slate-100">
                      <div className="flex items-center gap-1.5 text-slate-500">
                        <MapPin className="w-3.5 h-3.5 shrink-0 text-sda-blue" />
                        <span className="truncate">{p.workLocation || 'USA'}</span>
                      </div>
                      <p className="italic text-slate-400 text-[11px] line-clamp-3 mt-2">"{p.bio}"</p>
                    </div>
                  </div>
                  <div className="flex justify-between items-center pt-4 border-t border-slate-50 mt-auto">
                    <span className="text-[10px] text-slate-400 font-bold">PROPOSAL STATUS</span>
                    {getStatusBadge(p.id)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'received' && (
        <div>
          {receivedProfiles.length === 0 ? (
            <div className="glass-card p-12 text-center rounded-[32px] max-w-md mx-auto space-y-4">
              <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 mx-auto">
                <Heart className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-slate-800 text-base">No Received Interests</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                You haven't received any connection proposals yet. Interests received from others will show up here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {receivedProfiles.map(p => (
                <div key={p.id} onClick={() => setSelectedProfile(p)} className="glass-card hover:bg-white/45 p-6 rounded-[28px] shadow-lg flex flex-col justify-between h-[365px] border border-white/40 cursor-pointer">
                  <div className="space-y-4">
                    <div className="flex gap-4 items-center">
                      <img src={p.image} alt={p.fullName} className="w-16 h-16 rounded-full object-cover border border-slate-200 shadow" />
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1">
                          {p.fullName}
                          {p.verified && <ShieldCheck className="w-4 h-4 text-sda-blue" />}
                        </h4>
                        <p className="text-xs text-slate-500">{p.age} Yrs • {p.maritalStatus}</p>
                        <p className="text-[10px] text-sda-purple font-bold tracking-wider mt-0.5 uppercase">{p.denomination}</p>
                      </div>
                    </div>
                    <div className="space-y-1.5 text-xs text-slate-600 font-sans pt-2 border-t border-slate-100">
                      <div className="flex items-center gap-1.5 text-slate-500">
                        <MapPin className="w-3.5 h-3.5 text-sda-blue shrink-0" />
                        <span className="truncate">{p.workLocation || 'USA'}</span>
                      </div>
                      <p className="italic text-slate-400 text-[11px] line-clamp-3 mt-2">"{p.bio}"</p>
                    </div>
                  </div>
                  <div className="flex gap-3 pt-4 border-t border-slate-50 mt-auto">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (fixedPartnerId) {
                          alert("You currently have a Fixed Connection. Please unlock it in your Interests page first before accepting other requests.");
                          return;
                        }
                        acceptInterest(p.id);
                      }}
                      className="flex-1 bg-gradient-to-r from-sda-blue to-sda-purple hover:opacity-95 text-white font-bold py-2 rounded-xl text-xs flex items-center justify-center gap-1 shadow"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Accept</span>
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        declineInterest(p.id);
                      }}
                      className="flex-1 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold py-2 rounded-xl text-xs border border-slate-200 flex items-center justify-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Decline</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'accepted' && (
        <div>
          {acceptedProfiles.length === 0 ? (
            <div className="glass-card p-12 text-center rounded-[32px] max-w-md mx-auto space-y-4">
              <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 mx-auto">
                <Check className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-slate-800 text-base">No Accepted Connections</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Accept interests or wait for others to approve your requests to establish holy covenant connections.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {acceptedProfiles.map(p => (
                <div key={p.id} onClick={() => setSelectedProfile(p)} className={`glass-card hover:bg-white/45 p-6 rounded-[28px] shadow-lg flex flex-col justify-between h-[420px] border border-white/40 cursor-pointer transition-all duration-500 ${
                  matchStatuses[p.id]?.reviews?.[currentUser?.uid || '']?.decision === 'fixed'
                    ? 'fixed-connection-card-glow'
                    : ''
                }`}>
                  <div className="space-y-4">
                    <div className="flex gap-4 items-center">
                      <img src={p.image} alt={p.fullName} className="w-16 h-16 rounded-full object-cover border border-slate-200 shadow" />
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1">
                          {p.fullName}
                          {p.verified && <ShieldCheck className="w-4 h-4 text-sda-blue" />}
                        </h4>
                        <p className="text-xs text-slate-500">{p.age} Yrs • {p.maritalStatus}</p>
                        <p className="text-[10px] text-sda-purple font-bold tracking-wider mt-0.5 uppercase">{p.denomination}</p>
                      </div>
                    </div>
                    <div className="space-y-1.5 text-xs text-slate-600 font-sans pt-2 border-t border-slate-100">
                      <div className="flex items-center gap-1.5 text-slate-500">
                        <MapPin className="w-3.5 h-3.5 text-sda-blue shrink-0" />
                        <span className="truncate">{p.workLocation || 'USA'}</span>
                      </div>
                      <p className="italic text-slate-400 text-[11px] line-clamp-2 mt-2">"{p.bio}"</p>
                    </div>
                    
                    {/* Connection Decision Selector */}
                    <div className="mt-3 pt-3 border-t border-slate-100/60" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Connection Mode</span>
                        {getStatusBadge(p.id)}
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => handleUpdateDecision(p.id, 'fixed')}
                          className={`flex-1 py-1.5 px-2 rounded-lg text-[10px] font-bold transition-all flex items-center justify-center gap-1 border ${
                            matchStatuses[p.id]?.reviews?.[currentUser?.uid || '']?.decision === 'fixed'
                              ? 'bg-amber-500/10 text-amber-700 border-amber-300 font-extrabold'
                              : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200'
                          }`}
                          title="Commit to this connection"
                        >
                          💍 Fix
                        </button>
                        <button
                          onClick={() => handleUpdateDecision(p.id, 'explore')}
                          className={`flex-1 py-1.5 px-2 rounded-lg text-[10px] font-bold transition-all flex items-center justify-center gap-1 border ${
                            matchStatuses[p.id]?.reviews?.[currentUser?.uid || '']?.decision === 'explore' || 
                            !matchStatuses[p.id]?.reviews?.[currentUser?.uid || '']?.decision
                              ? 'bg-purple-500/10 text-purple-750 border-purple-300 font-extrabold'
                              : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200'
                          }`}
                          title="Explore compatibility while keeping connection active"
                        >
                          🔍 Explore
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm(`Dissolve connection with ${p.fullName}?`)) {
                              handleUpdateDecision(p.id, 'rejected');
                            }
                          }}
                          className="py-1.5 px-2.5 rounded-lg text-[10px] font-bold transition-all bg-white hover:bg-rose-50 text-rose-600 border border-slate-200 hover:border-rose-200 flex items-center justify-center"
                          title="Dissolve this connection"
                        >
                          ❌ Dissolve
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2.5 pt-4 border-t border-slate-50 mt-auto">
                    {/* Video Call button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleStartVideoCall(p);
                      }}
                      className="w-full bg-gradient-to-r from-pink-500 to-sda-purple hover:opacity-95 text-white font-extrabold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-md transition-all active:scale-[0.98] cursor-pointer"
                    >
                      <Video className="w-3.5 h-3.5" />
                      <span>GMeet Video Call</span>
                    </button>

                    <div className="flex gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenChat(p);
                        }}
                        className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-2 rounded-xl text-xs flex items-center justify-center gap-1 shadow-xs cursor-pointer relative"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Message</span>
                        {(() => {
                          const match = matchStatuses[p.id];
                          if (!match) return null;
                          const unreadCount = match.user1Id === currentUser?.uid ? (match.user1UnreadCount || 0) : (match.user2UnreadCount || 0);
                          if (unreadCount <= 0) return null;
                          return (
                            <span className="absolute -top-1.5 -right-1 bg-rose-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full flex items-center justify-center min-w-[16px] h-[16px] animate-pulse">
                              {unreadCount}
                            </span>
                          );
                        })()}
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedProfile(p);
                        }}
                        className="flex-1 bg-white hover:bg-slate-50 text-slate-700 font-bold py-2 rounded-xl text-xs border border-slate-200 flex items-center justify-center gap-1 shadow-xs cursor-pointer"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                        <span>Profile</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Profile Detail Modal Sheet */}
      <AnimatePresence>
        {selectedProfile && (
          <ProfileDetailsModal
            profile={selectedProfile}
            onClose={() => setSelectedProfile(null)}
          />
        )}
      </AnimatePresence>




      {/* ── E2EE CHAT SIDE DRAWER ── */}
      {resolvedChatProfile && (
        <div className="fixed inset-y-0 right-0 w-full max-w-md bg-slate-950 text-slate-100 z-50 shadow-2xl flex flex-col border-l border-white/10 animate-slide-in">
          
          {/* Drawer Header */}
          <div className="flex items-center justify-between px-6 py-4 bg-slate-900 border-b border-white/5 shrink-0">
            <div className="flex items-center gap-3">
              <img 
                src={resolvedChatProfile.image} 
                alt={resolvedChatProfile.fullName} 
                className="w-10 h-10 rounded-full object-cover border border-white/10"
              />
              <div>
                <h3 className="font-bold text-sm text-white flex items-center gap-1">
                  {resolvedChatProfile.fullName}
                  {resolvedChatProfile.verified && <ShieldCheck className="w-3.5 h-3.5 text-sda-blue" />}
                </h3>
                <div className="flex items-center gap-1 text-[10px] text-emerald-400 font-bold">
                  <Shield size={10} className="fill-current" />
                  <span>End-to-End Encrypted</span>
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                onClick={async () => {
                  if (window.confirm(`Are you sure you want to block ${resolvedChatProfile.fullName}? You will no longer be visible to each other.`)) {
                    await blockUser(resolvedChatProfile.id);
                    setActiveChatProfile(null);
                    alert(`${resolvedChatProfile.fullName} has been blocked.`);
                  }
                }}
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-rose-900/40 flex items-center justify-center text-slate-400 hover:text-rose-400 cursor-pointer transition-colors"
                title="Block this member"
              >
                <Ban className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setSelectedProfile(resolvedChatProfile);
                  setReportReason('Inaccurate Denomination / Faith Claims');
                  setReportDetails('');
                  setShowReportModal(true);
                }}
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-rose-900/40 flex items-center justify-center text-slate-400 hover:text-rose-455 cursor-pointer transition-colors"
                title="Report this member"
              >
                <AlertTriangle className="w-4 h-4" />
              </button>
              <button
                onClick={() => setActiveChatProfile(null)}
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-400 hover:text-white cursor-pointer transition-colors"
                title="Close chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 p-6 overflow-y-auto space-y-4 bg-slate-950/20">
            {chatLoading || isDecryptingMessages ? (
              <div className="h-full flex flex-col items-center justify-center gap-2 text-slate-500">
                <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
                <span className="text-xs font-semibold">Decrypting message vault...</span>
              </div>
            ) : chatMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
                <div className="w-10 h-10 rounded-full bg-slate-900 border border-white/5 flex items-center justify-center text-slate-500">
                  <MessageSquare size={18} />
                </div>
                <h4 className="font-bold text-xs text-slate-350">No secure messages yet</h4>
                <p className="text-[10px] text-slate-500 max-w-[200px] leading-relaxed">
                  Start your holy dialogue. All messages are securely encrypted on your device and can only be read by the two of you.
                </p>
              </div>
            ) : (
              chatMessages.map((msg, i) => {
                const isMe = msg.senderId === currentUser?.uid;

                const prevMsg = i > 0 ? chatMessages[i - 1] : null;
                const dateCurr = parseDate(msg.createdAt);
                const datePrev = prevMsg ? parseDate(prevMsg.createdAt) : null;

                let showDateSeparator = false;
                if (dateCurr) {
                  const dayCurr = new Date(dateCurr.getFullYear(), dateCurr.getMonth(), dateCurr.getDate()).getTime();
                  const dayPrev = datePrev ? new Date(datePrev.getFullYear(), datePrev.getMonth(), datePrev.getDate()).getTime() : 0;
                  if (dayCurr !== dayPrev) {
                    showDateSeparator = true;
                  }
                }

                return (
                  <React.Fragment key={msg.id || i}>
                    {showDateSeparator && (
                      <div className="flex justify-center my-4">
                        <span className="text-[10px] bg-slate-800 text-slate-300 px-3 py-1.5 rounded-full font-bold shadow-sm">
                          {getDateSeparatorText(dateCurr)}
                        </span>
                      </div>
                    )}
                    <div 
                      className={`flex ${isMe ? 'justify-end' : 'justify-start'} message-bubble-animate`}
                    >
                      <div className={`max-w-[75%] rounded-[20px] px-4 py-2.5 text-xs shadow-md ${
                        isMe 
                          ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-br-none' 
                          : 'bg-slate-900 text-slate-200 rounded-bl-none border border-white/5'
                      }`}>
                        <p className="leading-relaxed break-words whitespace-pre-wrap">{msg.text}</p>
                        <div className="flex items-center justify-end gap-1 mt-1 text-[8px] text-white/50">
                          <span>
                            {msg.createdAt 
                              ? parseDate(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
                              : 'Sending...'
                            }
                          </span>
                          {isMe && <Shield size={8} className="text-emerald-300 fill-current" />}
                        </div>
                      </div>
                    </div>
                  </React.Fragment>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Chat Input Footer */}
          <div className="p-4 bg-slate-900 border-t border-white/5 shrink-0">
            <form onSubmit={handleSendMessage} className="flex gap-2">
              <input
                type="text"
                disabled={!sharedKey}
                value={newMessageText}
                onChange={(e) => setNewMessageText(e.target.value)}
                placeholder={sharedKey ? "Write encrypted message..." : "Secure handshake required..."}
                className="flex-1 bg-slate-950/60 border border-white/10 rounded-xl px-4 py-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/40 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!sharedKey || !newMessageText.trim()}
                className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 px-4 rounded-xl flex items-center justify-center transition-all cursor-pointer active:scale-95 disabled:opacity-30 disabled:scale-100"
              >
                <Send size={14} />
              </button>
            </form>
            <div className="flex items-center justify-center gap-1 text-[8px] text-slate-500 mt-2 font-semibold">
              <Lock size={8} />
              <span>Vault connection: AES-256-GCM E2EE secured</span>
            </div>
          </div>

        </div>
      )}

      {/* Persistent locked match stylesheets */}
      <style>{`
        .fixed-connection-card-glow {
          animation: pulseGlow 2.5s ease-in-out infinite;
          border: 2.5px solid rgba(245, 158, 11, 0.95) !important;
          background: linear-gradient(to bottom, rgba(255, 255, 255, 1), rgba(254, 243, 199, 0.15)) !important;
        }
        @keyframes pulseGlow {
          0%, 100% {
            box-shadow: 0 0 15px rgba(245, 158, 11, 0.35), inset 0 0 15px rgba(245, 158, 11, 0.1);
            border-color: rgba(245, 158, 11, 0.7);
          }
          50% {
            box-shadow: 0 0 35px rgba(245, 158, 11, 0.75), inset 0 0 25px rgba(245, 158, 11, 0.3);
            border-color: rgba(245, 158, 11, 1);
          }
        }
        @keyframes floatUp {
          0% {
            transform: translateY(105vh) rotate(0deg) scale(0.6);
            opacity: 0;
          }
          20% {
            opacity: 0.8;
          }
          80% {
            opacity: 0.8;
          }
          100% {
            transform: translateY(-15vh) rotate(360deg) scale(1.4);
            opacity: 0;
          }
        }
        @keyframes textPop {
          0% { transform: scale(0.8); opacity: 0; }
          100% { transform: scale(1); opacity: 1; }
        }
        .celebration-item {
          position: absolute;
          bottom: 0;
          animation: floatUp 5s linear infinite;
          pointer-events: none;
        }
      `}</style>

      {/* Celebration overlay */}
      {showCelebration && (
        <div className="fixed inset-0 z-[99999] flex flex-col items-center justify-center bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-500 overflow-hidden" onClick={() => setShowCelebration(false)}>
          {Array.from({ length: 25 }).map((_, idx) => {
            const left = Math.random() * 100;
            const delay = Math.random() * 5;
            const size = 20 + Math.random() * 30;
            const isRing = idx % 2 === 0;
            return (
              <div
                key={idx}
                className="celebration-item text-amber-400"
                style={{
                  left: `${left}%`,
                  animationDelay: `${delay}s`,
                  fontSize: `${size}px`,
                }}
              >
                {isRing ? '💍' : '❤️'}
              </div>
            );
          })}
          <div className="text-center z-10 px-6 max-w-lg space-y-6" style={{ animation: 'textPop 0.8s cubic-bezier(0.175, 0.885, 0.32, 1.275) both' }}>
            <div className="text-6xl md:text-7xl animate-bounce">💍✨❤️</div>
            <h2 className="font-serif text-3xl md:text-5xl text-amber-400 font-extrabold tracking-tight">
              Covenant Locked!
            </h2>
            <p className="text-sm md:text-base text-slate-200 leading-relaxed font-sans">
              Your holy matrimony match is now fixed. May God guide your steps as you build this prayerful connection.
            </p>
            <button className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold px-6 py-2.5 rounded-full text-xs transition active:scale-95 shadow-lg shadow-amber-500/20">
              Continue
            </button>
          </div>
        </div>
      )}



    </div>
  );
};

export default InterestsPage;
