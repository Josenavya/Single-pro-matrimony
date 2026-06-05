import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { signOut } from "firebase/auth";
import {
  ArrowRight,
  Info,
  CheckCircle,
  X,
  Menu,
  ShieldAlert,
  Save,
  Lock,
  Mail,
  User,
  Heart,
  Settings,
  Star,
  Award,
  BookOpen,
  Briefcase,
  Send,
  Bell,
  Trash2,
  Bookmark,
  Activity,
  Smile,
  ShieldCheck,
  UserCheck,
  Loader2,
  PlusCircle,
  Sparkles,
  AlertTriangle,
  Calendar,
  Ban,
  HeartOff
} from "lucide-react";
import { auth, db } from "../firebase";
import { doc, onSnapshot, updateDoc, setDoc, getDoc, collection, query, where } from "firebase/firestore";
import { useApp } from '../context/AppContext';
import Sidebar from "../components/Sidebar";
import { GlobalCallUI } from '../components/GlobalCallUI';
import { PasswordValidator } from '../components/PasswordValidator';
import { isValidPassword } from '../utils/passwordValidator';
import { updatePassword, EmailAuthProvider, reauthenticateWithCredential } from "firebase/auth";
import { MatchCard } from "../components/MatchCard";
import { VisitorCard } from "../components/VisitorCard";
import PremiumBanner from "../components/PremiumBanner";
import { ProfileDetailsModal } from "../components/ProfileDetailsModal";
import { CertificateUploader } from "../components/CertificateUploader";
import {
  MatchProfile,
  VisitorInfo
} from "../data/dummyProfiles";
import { Profile } from "../types";
import { motion, AnimatePresence } from "motion/react";

export const DashboardPage: React.FC = () => {
  // Navigation & URL sync
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryTab = searchParams.get("tab");

  // Application State
  const { 
    currentUser, 
    setCurrentUser, 
    profiles, 
    savedMatches, 
    toggleSaveMatch, 
    sentInterests, 
    acceptedInterests,
    sendInterest,
    blockUser,
    reportUser
  } = useApp();

  const [activeTab, setActiveTab] = useState(queryTab || "dashboard");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [moderationStatus, setModerationStatus] = useState<string | null>(null);
  const [userStatus, setUserStatus] = useState<string>('approved');
  const [warningReason, setWarningReason] = useState<string | null>(null);
  const [warningDismissed, setWarningDismissed] = useState<boolean>(false);
  const [selectedProfile, setSelectedProfile] = useState<Profile | null>(null);
  const warningDismissKey = currentUser?.uid ? `sda_warningDismissed_${currentUser.uid}` : null;

  useEffect(() => {
    if (!warningDismissKey) {
      setWarningDismissed(false);
      return;
    }

    if (!warningReason || userStatus !== 'warned') {
      localStorage.removeItem(warningDismissKey);
      setWarningDismissed(false);
      return;
    }

    const storedReason = localStorage.getItem(warningDismissKey);
    setWarningDismissed(storedReason === warningReason);
  }, [warningDismissKey, warningReason, userStatus]);

  const handleWarningAcknowledge = () => {
    setWarningDismissed(true);
    if (currentUser?.uid && warningReason) {
      localStorage.setItem(warningDismissKey, warningReason);
    }
  };

  // Report Modal States
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('Inaccurate Denomination / Faith Claims');
  const [reportDetails, setReportDetails] = useState('');
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);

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
      alert("Failed to submit report. Please try again.");
    } finally {
      setIsSubmittingReport(false);
    }
  };

  // Aligned user states
  const [curatedMatches, setCuratedMatches] = useState<any[]>([]);
  const [verificationData, setVerificationData] = useState<any>(null);
  const [loadingVerification, setLoadingVerification] = useState(true);

  // Dynamically derive recommendedMatches, recentVisitors, and shortlistedYou from the filtered profiles list!
  const recommendedMatches: MatchProfile[] = React.useMemo(() => {
    if (profiles.length === 0) return [];
    const list: MatchProfile[] = [];
    for (let i = 0; i < Math.min(3, profiles.length); i++) {
      const p = profiles[i];
      const rawLocation = p.location || p.workLocation || '';
      const parts = rawLocation.split(',');
      list.push({
        id: p.id,
        name: p.fullName,
        age: p.age,
        height: p.height || '',
        denomination: p.denomination || '',
        profession: p.occupation || p.employedIn || '',
        city: parts[0]?.trim() || '',
        state: parts[1]?.trim() || '',
        image: p.image,
        verified: p.verified
      });
    }
    return list;
  }, [profiles]);

  const recentVisitors: VisitorInfo[] = React.useMemo(() => {
    if (profiles.length === 0) return [];
    const list: VisitorInfo[] = [];
    const times = ["2 hours ago", "5 hours ago", "Yesterday", "2 days ago"];
    for (let i = 0; i < Math.min(3, profiles.length); i++) {
      const p = profiles[(i + 1) % profiles.length];
      list.push({
        id: p.id + '_vis',
        profileId: p.id,
        name: p.fullName.split(' ')[0] + ' ' + (p.fullName.split(' ')[1] ? p.fullName.split(' ')[1][0] + '.' : 'K.'),
        image: p.image,
        timeAgo: times[i % times.length],
        denomination: p.denomination
      });
    }
    return list;
  }, [profiles]);


  // Subscribe to curated matches for the dashboard curated matches widget
  useEffect(() => {
    if (!auth.currentUser?.uid) return;
    const q = query(
      collection(db, 'matches'),
      where('status', '==', 'accepted'),
      where('creator', '==', 'admin')
    );
    const unsub = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));
      const myCurated = list.filter((m: any) => m.user1Id === auth.currentUser?.uid || m.user2Id === auth.currentUser?.uid);
      setCuratedMatches(myCurated);
    }, (error) => {
      console.warn("Failed to subscribe to curated matches on dashboard:", error);
    });
    return () => unsub();
  }, [auth.currentUser?.uid]);

  // Subscribe to verification document
  useEffect(() => {
    if (!auth.currentUser?.uid) return;
    setLoadingVerification(true);
    const unsub = onSnapshot(doc(db, 'verifications', auth.currentUser.uid), async (docSnap) => {
      let data = null;
      if (docSnap.exists()) {
        data = docSnap.data();
      }

      // Fallback: If verifications doc is empty/missing, read from the 'users' document!
      if (!data || !data.governmentIdImage) {
        try {
          const userSnap = await getDoc(doc(db, 'users', auth.currentUser.uid));
          if (userSnap.exists()) {
            const uData = userSnap.data();
            if (uData.governmentIdImage) {
              data = {
                governmentIdImage: uData.governmentIdImage,
                governmentIdType: uData.governmentIdType || 'Govt ID / Aadhaar',
                verificationStatus: uData.verificationStatus || 'Needs Review',
                verificationScore: uData.verificationScore || 0,
                extractedData: uData.extractedData || null,
                submittedAt: uData.updatedAt || new Date().toISOString()
              };
            }
          }
        } catch (e) {
          console.warn("Failed to load fallback user doc for verification status:", e);
        }
      }

      setVerificationData(data);
      setLoadingVerification(false);
    }, (error) => {
      console.warn("Failed to read user verification status:", error);
      setLoadingVerification(false);
    });
    return () => unsub();
  }, [auth.currentUser?.uid]);

  // Filter profiles matching the curated matches and map to MatchProfile structure
  const curatedProfiles: MatchProfile[] = profiles
    .filter(p => {
      if (auth.currentUser && p.id === auth.currentUser.uid) return false;
      return curatedMatches.some(m => 
        (m.user1Id === auth.currentUser?.uid && m.user2Id === p.id) ||
        (m.user2Id === auth.currentUser?.uid && m.user1Id === p.id)
      );
    })
    .map(p => {
      const rawLocation = p.location || p.workLocation || '';
      const parts = rawLocation.split(',');
      const city = parts[0]?.trim() || '';
      const state = parts[1]?.trim() || '';
      return {
        id: p.id,
        name: p.fullName,
        age: p.age,
        height: p.height || '',
        denomination: p.denomination || '',
        profession: p.occupation || p.employedIn || '',
        city,
        state,
        image: p.image,
        verified: p.verified
      };
    });


  // Premium status state (persisted locally & synced with firebase user)
  const [isPremium, setIsPremium] = useState<boolean>(() => {
    const saved = localStorage.getItem('sda_isPremium');
    return saved === 'true';
  });
  const [upgradingPlan, setUpgradingPlan] = useState<string | null>(null);

  // Partner Preferences form states
  const [prefMinAge, setPrefMinAge] = useState<number>(20);
  const [prefMaxAge, setPrefMaxAge] = useState<number>(40);
  const [prefDenomination, setPrefDenomination] = useState<string>("General Conference SDA");
  const [prefDivision, setPrefDivision] = useState<string>("North American Division");
  const [prefMaritalStatus, setPrefMaritalStatus] = useState<string>("Unmarried");
  const [prefDiet, setPrefDiet] = useState<string>("Veg");
  const [savingPrefs, setSavingPrefs] = useState<boolean>(false);

  // Settings form states
  const [notifyProposals, setNotifyProposals] = useState<boolean>(true);
  const [notifyEmails, setNotifyEmails] = useState<boolean>(true);
  const [profileHidden, setProfileHidden] = useState<boolean>(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordChangeLoading, setPasswordChangeLoading] = useState(false);
  const [isSettingsPasswordFocused, setIsSettingsPasswordFocused] = useState(false);

  // Filtered lists for saved
  const savedList = profiles.filter((p) => savedMatches.includes(p.id));

  // Sync tab state with query param
  useEffect(() => {
    if (queryTab) {
      setActiveTab(queryTab);
    } else {
      setActiveTab("dashboard");
    }
  }, [queryTab]);

  // Load user data from Firestore on mount
  useEffect(() => {
    if (auth.currentUser) {
      const unsub = onSnapshot(doc(db, 'users', auth.currentUser.uid), (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          setModerationStatus(data.moderationStatus || 'clear');
          setUserStatus(data.status || 'approved');
          setWarningReason((prev) => {
            const nextVal = data.warningReason || null;
            if (nextVal !== prev) {
              setWarningDismissed(false);
            }
            return nextVal;
          });
          if (data.membershipType === 'Premium Plus' || data.isPremium) {
            setIsPremium(true);
            localStorage.setItem('sda_isPremium', 'true');
          }
          if (data.prefMinAge) setPrefMinAge(data.prefMinAge);
          if (data.prefMaxAge) setPrefMaxAge(data.prefMaxAge);
          if (data.prefDenomination) setPrefDenomination(data.prefDenomination);
          if (data.prefDivision) setPrefDivision(data.prefDivision);
          if (data.prefMaritalStatus) setPrefMaritalStatus(data.prefMaritalStatus);
          if (data.vegNonVeg) setPrefDiet(data.vegNonVeg);
          if (data.profileHidden !== undefined) setProfileHidden(data.profileHidden);
          
          // Sync current user's profile image globally across the user-side
          const newImage = data.photoURL || data.image;
          if (newImage) {
            setCurrentUser((prev: any) => {
              if (prev && prev.image !== newImage) {
                return { ...prev, image: newImage };
              }
              return prev;
            });
          }
        }
      });
      return () => unsub();
    }
  }, []);

  // Helper trigger to show alerts/toasts
  const triggerToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  };

  // Tab change handler mapping
  const handleTabChange = (tabId: string) => {
    setIsMobileMenuOpen(false);
    if (tabId === "matches") {
      navigate("/matches");
    } else if (tabId === "interests") {
      navigate("/interests");
    } else if (tabId === "edit_profile") {
      navigate("/profile");
    } else if (tabId === "help") {
      navigate("/help");
    } else {
      setSearchParams({ tab: tabId });
      setActiveTab(tabId);
    }
  };

  // Actions
  const handleConnect = async (matchId: string) => {
    if (acceptedInterests.includes(matchId)) {
      triggerToast('You already have an active connection with this member.');
      return;
    }
    const match = recommendedMatches.find((m) => m.id === matchId) || profiles.find((p) => p.id === matchId);
    if (match) {
      const name = 'name' in match ? match.name : match.fullName;
      if (profiles.some(p => p.id === matchId)) {
        const success = await sendInterest(matchId);
        if (success) {
          triggerToast(`Connection request sent prayerfully to ${name}!`);
        }
      }
    }
  };

  const handleUpgrade = (planName: string = "Premium Plus") => {
    setUpgradingPlan(planName);
    setTimeout(async () => {
      setIsPremium(true);
      localStorage.setItem('sda_isPremium', 'true');
      setUpgradingPlan(null);
      triggerToast(`Praise God! You have successfully upgraded to ${planName}!`);
      
      // Update Firestore user document
      if (auth.currentUser) {
        try {
          await updateDoc(doc(db, 'users', auth.currentUser.uid), {
            membershipType: planName,
            isPremium: true
          });
          if (currentUser) {
            setCurrentUser({ ...currentUser, membershipType: planName, isPremium: true });
          }
        } catch (e) {
          console.error("Firestore premium update failed", e);
        }
      }
    }, 2000);
  };

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      const uid = auth.currentUser?.uid;
      if (uid) {
        // Update user matching preferences in both users & profiles collection
        await updateDoc(doc(db, 'users', uid), {
          prefMinAge,
          prefMaxAge,
          prefDenomination,
          prefDivision,
          prefMaritalStatus,
        });

        await setDoc(doc(db, 'profiles', uid), {
          prefMinAge,
          prefMaxAge,
          prefDenomination,
          prefDivision,
          prefMaritalStatus,
          vegNonVeg: prefDiet,
        }, { merge: true });

        triggerToast("Covenant match preferences saved and updated in the system!");
      } else {
        triggerToast("Preferences updated locally.");
      }
    } catch (err) {
      console.error(err);
      triggerToast("Error updating preferences. Try again.");
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const uid = auth.currentUser?.uid;
      if (uid) {
        await updateDoc(doc(db, 'users', uid), {
          profileHidden,
          notifyProposals,
          notifyEmails,
        });

        // Hide profile in profiles collection
        await updateDoc(doc(db, 'profiles', uid), {
          status: profileHidden ? 'inactive' : 'approved',
        });

        triggerToast(profileHidden 
          ? "Settings saved. Your profile is now hidden from matching indexes." 
          : "Settings saved. Your profile is active and visible."
        );
      } else {
        triggerToast("Account settings saved successfully.");
      }
    } catch (err) {
      console.error(err);
      triggerToast("Error saving settings.");
    } finally {
      setSavingSettings(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setCurrentUser(null);
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('sda_isPremium');
    setIsPremium(false);
    setIsMobileMenuOpen(false);
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-transparent flex flex-col font-sans text-slate-800 dark:text-slate-100 theme-transition">
      
      {/* Dynamic Toast System */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm flex items-center justify-between gap-3 bg-[#004896] text-white py-3 px-5 rounded-xl shadow-2xl border border-white/15 animate-fade-in-up">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />
            <span className="text-xs font-sans font-bold">{toastMessage}</span>
          </div>
          <button onClick={() => setToastMessage(null)} className="text-white/70 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Container Wrapper */}
      <main className="max-w-[1400px] w-full mx-auto px-4 md:px-8 pt-6 pb-10 flex-1 flex flex-col">

        {/* Mobile sidebar trigger — visible only on small screens */}
        <div className="lg:hidden flex items-center justify-between mb-5">
          <h1 className="text-base font-bold text-[#004896] capitalize">
            {activeTab.replace("_", " ")}
          </h1>
          <button
            onClick={() => setIsMobileMenuOpen(true)}
            className="flex items-center gap-2 px-3 py-1.5 glass-card rounded-xl text-sm font-semibold text-slate-600 shadow-sm transition-colors"
          >
            <Menu className="w-4 h-4" /> Menu
          </button>
        </div>

        {/* Mobile menu wrapper drawer overlay */}
        {isMobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden bg-slate-900/40 backdrop-blur-xs flex">
            <div className="glass-card w-[300px] h-full p-6 shadow-2xl overflow-y-auto flex flex-col relative">
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="absolute top-5 right-5 p-2 text-slate-500 hover:bg-slate-100 rounded-lg"
              >
                <X className="w-6 h-6" />
              </button>
              <div className="mt-8 flex justify-center">
                <Sidebar
                  activeTab={activeTab}
                  setActiveTab={handleTabChange}
                  onLogout={handleLogout}
                  onUpgradeClick={() => handleTabChange("premium")}
                  completionPercentage={currentUser?.completionPercentage || 60}
                />
              </div>
            </div>
            <div className="flex-1" onClick={() => setIsMobileMenuOpen(false)}></div>
          </div>
        )}

        {/* Desktop 2-Column Master-Detail Grid */}
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          
          {/* Left Sidebar column (25% width boundary) */}
          <div className="hidden lg:block w-full lg:w-[280px] shrink-0">
            <Sidebar
              activeTab={activeTab}
              setActiveTab={handleTabChange}
              onLogout={handleLogout}
              onUpgradeClick={() => handleTabChange("premium")}
              completionPercentage={currentUser?.completionPercentage || 60}
            />
          </div>

          {/* Right Content column (75% width flow) */}
          <div className="flex-1 w-full space-y-8">
            
            {/* Condition: Show relevant pane depending on sidebar select, default is Dashboard */}
            {activeTab === "dashboard" ? (
              <>
                {/* Moderation Alert Badge */}
                {moderationStatus === 'pending_review' && (
                  <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex items-center gap-3 mb-6 animate-pulse">
                    <ShieldAlert className="w-5 h-5 text-amber-500" />
                    <div>
                      <p className="text-sm font-bold text-amber-900">Profile Under Review</p>
                      <p className="text-xs text-amber-700">Our automated detection system has flagged your profile for manual review. Some features may be restricted.</p>
                    </div>
                  </div>
                )}

                {/* Flagged Status Banner */}
                {userStatus === 'flagged' && (
                  <div className="bg-pink-50 border border-pink-200 p-4 rounded-2xl flex items-center gap-3 mb-6 animate-pulse">
                    <ShieldAlert className="w-5 h-5 text-pink-500" />
                    <div>
                      <p className="text-sm font-bold text-pink-900">Profile Flagged & Frozen</p>
                      <p className="text-xs text-pink-700">Your profile has been flagged by the administrator for review. Other members cannot discover your profile at this time.</p>
                    </div>
                  </div>
                )}

                {/* Warning Status Banner */}
                {userStatus === 'warned' && !warningDismissed && (
                  <div className="bg-amber-50 border border-amber-200 p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 shadow-sm">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="w-6 h-6 text-amber-500 shrink-0 mt-0.5 animate-bounce" />
                      <div>
                        <p className="text-sm font-extrabold text-amber-900">Account Under Active Warning</p>
                        <p className="text-xs text-amber-700 mt-0.5">
                          An administrator has issued a warning to your profile. Please review the reason below and comply with community guidelines to prevent account suspension.
                        </p>
                        {warningReason && (
                          <div className="mt-2 bg-amber-100/50 border border-amber-200/50 p-3 rounded-xl text-xs font-semibold text-amber-800 italic">
                            "Reason: {warningReason}"
                          </div>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={handleWarningAcknowledge}
                      className="shrink-0 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition shadow-sm cursor-pointer"
                    >
                      Acknowledge & Dismiss
                    </button>
                  </div>
                )}

                {/* SECTION 1.5: Admin Curated Matches */}
                {curatedProfiles.length > 0 && (
                  <section id="curated-matches" className="space-y-4 p-6 glass-card rounded-3xl mb-8">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="font-serif text-lg md:text-xl text-indigo-950 font-bold flex items-center gap-1.5">
                          <Sparkles className="w-5 h-5 text-indigo-600 animate-pulse" />
                          <span>Admin Curated Selection</span>
                        </h2>
                        <p className="text-xs text-indigo-700 font-medium">
                          Spiritual matches prayerfully handpicked for you by the administrative committee
                        </p>
                      </div>
                      <button
                        onClick={() => navigate("/matches?tab=curated")}
                        className="flex items-center gap-1.5 text-xs font-bold text-indigo-700 hover:text-indigo-900 hover:underline"
                      >
                        <span>View All Curated</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {curatedProfiles.slice(0, 3).map((match) => (
                        <MatchCard
                          key={match.id}
                          match={match}
                          onConnectClick={handleConnect}
                          isSent={sentInterests.includes(match.id)}
                          isConnected={acceptedInterests.includes(match.id)}
                          onClick={() => {
                            const fullP = profiles.find(p => p.id === match.id);
                            if (fullP) setSelectedProfile(fullP);
                          }}
                        />
                      ))}
                    </div>
                  </section>
                )}

                {/* SECTION 2: Recommended Matches */}
                <section id="recommended-matches" className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-sans font-bold text-lg md:text-xl text-[#004896]">
                        Daily Recommended Matches
                      </h2>
                      <p className="text-xs font-sans text-slate-500 font-medium">
                        Handpicked based on your faith and lifestyle preferences
                      </p>
                    </div>
                    <button
                      onClick={() => navigate("/matches")}
                      className="flex items-center gap-1.5 text-xs font-sans font-bold text-[#0F5FBF] hover:text-[#004896] hover:underline"
                    >
                      <span>View All</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* 3-Column responsive grid */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {recommendedMatches.map((match) => (
                      <MatchCard
                        key={match.id}
                        match={match}
                        onConnectClick={handleConnect}
                        isSent={sentInterests.includes(match.id)}
                        isConnected={acceptedInterests.includes(match.id)}
                        onClick={(id) => {
                          const p = profiles.find(profile => profile.id === id);
                          if (p) setSelectedProfile(p);
                        }}
                      />
                    ))}
                  </div>
                </section>

                {/* VISITOR SECTIONS: Recent Visitors */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  
                  {/* SECTION 3: Recent Visitors */}
                  <section id="recent-visitors" className="lg:col-span-12 glass-card p-6 rounded-[24px] space-y-4">
                    <div>
                      <h3 className="font-sans font-bold text-base text-[#004896]">
                        Recent Visitors
                      </h3>
                      <p className="text-xs font-sans text-slate-400 font-semibold mt-0.5">
                        People who reviewed your profile recently
                      </p>
                    </div>

                    <div className="flex items-center gap-3 overflow-x-auto pb-1.5 scrollbar-thin">
                      {recentVisitors.map((visitor) => (
                        <VisitorCard
                          key={visitor.id}
                          person={visitor}
                          variant="visitor"
                          onClick={() => {
                            const p = profiles.find(profile => profile.id === visitor.profileId);
                            if (p) setSelectedProfile(p);
                          }}
                        />
                      ))}
                    </div>
                  </section>
                </div>

                {/* SECTION 5: Premium Membership Banner */}
                {!isPremium && (
                  <section id="premium-banner">
                    <PremiumBanner onUpgradeClick={() => handleTabChange("premium")} />
                  </section>
                )}
              </>
            ) : activeTab === "verify_profile" ? (
              <div className="space-y-6">
                <div className="border-b border-slate-150 pb-4 flex justify-between items-center flex-wrap gap-2">
                  <div>
                    <h2 className="font-serif text-xl font-bold text-slate-800">Profile Verification Hub</h2>
                    <p className="text-xs text-slate-400 mt-1">Submit institutional letters and certifications to earn your verified badge and elevate matrimony matchmaking trust.</p>
                  </div>
                  {verificationData && (
                    <button
                      onClick={() => setVerificationData(null)}
                      className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>Submit New Document</span>
                    </button>
                  )}
                </div>

                {loadingVerification ? (
                  <div className="flex flex-col items-center justify-center py-12 space-y-3">
                    <Loader2 className="w-8 h-8 text-sda-blue animate-spin" />
                    <p className="text-xs text-slate-405 font-bold">Synchronizing verification ledger...</p>
                  </div>
                ) : !verificationData ? (
                  <CertificateUploader 
                    profileId={auth.currentUser?.uid || currentUser?.uid || 'user-1'} 
                    onUploadSuccess={(cert) => {
                      triggerToast(`Successfully uploaded ${cert.document_type.replace(/_/g, ' ')} for administrative review!`);
                    }} 
                  />
                ) : (
                  <div className="space-y-6">
                    {/* Status Alert Banner */}
                    {verificationData.verificationStatus === 'Approved' || verificationData.verificationStatus === 'verified' ? (
                      <div className="bg-emerald-50 border border-emerald-250 p-6 rounded-3xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xs">
                        <div className="flex items-start gap-4">
                          <div className="w-12 h-12 bg-emerald-100 border border-emerald-200 text-emerald-600 rounded-full flex items-center justify-center shrink-0">
                            <ShieldCheck className="w-6 h-6" />
                          </div>
                          <div>
                            <h3 className="text-base font-bold text-emerald-950 flex items-center gap-1.5">
                              <span>Identity Verification Approved!</span>
                              <span className="bg-emerald-200/50 text-emerald-700 text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full">Active Badge</span>
                            </h3>
                            <p className="text-xs text-emerald-800 leading-relaxed mt-1">
                              Your profile has been officially badged as verified by the matchmaking administrator. Other members can see your badge.
                            </p>
                          </div>
                        </div>
                        {verificationData.verificationScore !== undefined && (
                          <div className="text-center bg-white/60 px-4 py-2 border border-emerald-150 rounded-2xl shrink-0">
                            <span className="block text-[8px] font-bold text-slate-400 uppercase tracking-wider">AI Trust Score</span>
                            <span className="text-xl font-black text-emerald-600">{verificationData.verificationScore}%</span>
                          </div>
                        )}
                      </div>
                    ) : verificationData.verificationStatus === 'Rejected' || verificationData.verificationStatus === 'rejected' ? (
                      <div className="bg-rose-50 border border-rose-250 p-6 rounded-3xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xs">
                        <div className="flex items-start gap-4">
                          <div className="w-12 h-12 bg-rose-100 border border-rose-200 text-rose-600 rounded-full flex items-center justify-center shrink-0">
                            <ShieldAlert className="w-6 h-6" />
                          </div>
                          <div>
                            <h3 className="text-base font-bold text-rose-950">Identity Verification Rejected</h3>
                            <p className="text-xs text-rose-800 leading-relaxed mt-1">
                              Your document could not be verified by the administrator. 
                              {verificationData.rejectionReason && (
                                <span className="block mt-2 bg-rose-100/50 p-3 rounded-xl border border-rose-150 text-rose-900 font-sans italic">
                                  <strong>Reason:</strong> "{verificationData.rejectionReason}"
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => setVerificationData(null)}
                          className="px-5 py-3 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs shrink-0 shadow transition-all hover:scale-[1.02] cursor-pointer"
                        >
                          Re-submit Document
                        </button>
                      </div>
                    ) : (
                      <div className="bg-amber-50 border border-amber-250 p-6 rounded-3xl flex items-start gap-4 shadow-xs animate-pulse">
                        <div className="w-12 h-12 bg-amber-100 border border-amber-200 text-amber-600 rounded-full flex items-center justify-center shrink-0">
                          <Activity className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-base font-bold text-amber-950">Awaiting Administrative AI Review</h3>
                          <p className="text-xs text-amber-800 leading-relaxed mt-1">
                            Your document has been submitted. The matchmaking committee is currently running OCR scanner checks and verification. This typically takes up to 24 hours.
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Document Info Card */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                      
                      {/* Document Details (7 Cols) */}
                      <div className="md:col-span-7 glass-card rounded-[24px] p-6 space-y-4">
                        <h4 className="text-xs font-extrabold text-[#004896] uppercase tracking-wider border-b border-slate-50 pb-2">
                          Submitted Document Details
                        </h4>

                        <div className="grid grid-cols-2 gap-4 text-xs font-sans">
                          <div>
                            <span className="block text-slate-400 font-medium">Document Type</span>
                            <span className="font-bold text-slate-800 mt-0.5">{verificationData.governmentIdType || 'Govt ID / Aadhaar'}</span>
                          </div>
                          <div>
                            <span className="block text-slate-400 font-medium">Submission Date</span>
                            <span className="font-bold text-slate-800 mt-0.5">
                              {verificationData.submittedAt ? new Date(verificationData.submittedAt).toLocaleDateString() : 'Not Submitted'}
                            </span>
                          </div>
                          {verificationData.governmentIdImage && (
                            <div className="col-span-2">
                              <span className="block text-slate-400 font-medium">Document Source Link</span>
                              <a
                                href={verificationData.governmentIdImage}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-bold text-sda-blue hover:underline mt-0.5 break-all inline-flex items-center gap-1"
                              >
                                <span>{verificationData.governmentIdImage}</span>
                                <PlusCircle className="w-3 h-3 rotate-45 shrink-0" />
                              </a>
                            </div>
                          )}
                        </div>

                        {/* OCR Extracted Data (if available) */}
                        {verificationData.extractedData && (
                          <div className="mt-6 pt-6 border-t border-slate-100 space-y-3.5">
                            <h5 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                              <span>AI OCR Extracted Credentials</span>
                            </h5>
                            <div className="bg-indigo-50/30 border border-indigo-100/50 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                              {Object.entries(verificationData.extractedData).map(([key, val]) => {
                                if (val === null || typeof val === 'object') return null;
                                return (
                                  <div key={key}>
                                    <span className="block text-slate-450 font-bold uppercase tracking-wider text-[9px]">
                                      {key.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ').toUpperCase()}
                                    </span>
                                    <span className="font-bold text-indigo-950 mt-0.5 block">{String(val)}</span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Document Preview (5 Cols) */}
                      <div className="md:col-span-5 glass-card rounded-[24px] p-6 flex flex-col justify-between">
                        <h4 className="text-xs font-extrabold text-[#004896] uppercase tracking-wider border-b border-slate-50 pb-2">
                          Document Preview
                        </h4>
                        
                        {verificationData.governmentIdImage ? (
                          <div className="rounded-2xl overflow-hidden border border-slate-100 bg-slate-50 aspect-square flex items-center justify-center mt-4">
                            <img
                              src={
                                verificationData.governmentIdImage.includes('drive.google.com')
                                  ? verificationData.governmentIdImage.replace(/\/file\/d\/([a-zA-Z0-9_-]+)\/.*/, '/uc?id=$1').replace(/([?&]id=)([a-zA-Z0-9_-]+)/, '$1$2').replace(/^.*[\/d\/]([a-zA-Z0-9_-]+).*$/, 'https://lh3.googleusercontent.com/d/$1')
                                  : verificationData.governmentIdImage
                              }
                              alt="Verification Proof"
                              className="max-h-full max-w-full object-contain"
                              onError={(e) => {
                                (e.target as any).src = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=300';
                              }}
                            />
                          </div>
                        ) : (
                          <div className="text-center py-10 text-xs text-slate-400 mt-4">
                            No preview available.
                          </div>
                        )}
                      </div>

                    </div>
                  </div>
                )}
              </div>
            ) : activeTab === "saved" ? (
              <div className="space-y-6">
                <div className="border-b border-slate-150 pb-4">
                  <h2 className="font-serif text-xl font-bold text-slate-800">Saved Profiles</h2>
                  <p className="text-xs text-slate-400 mt-1">SDA matrimony candidates bookmarked for future consideration.</p>
                </div>

                {savedList.length === 0 ? (
                  <div className="glass-card p-12 rounded-[24px] text-center flex flex-col items-center justify-center space-y-4">
                    <div className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center text-slate-400">
                      <Bookmark className="w-8 h-8" />
                    </div>
                    <h3 className="font-sans font-extrabold text-[#004896] text-base">No Saved Profiles</h3>
                    <p className="text-slate-500 text-xs max-w-sm">
                      Browse matches and click the bookmark heart icon on any card to save profiles you'd like to return to.
                    </p>
                    <button
                      onClick={() => navigate("/matches")}
                      className="px-6 py-2 rounded-lg bg-[#004896] hover:bg-[#0F5FBF] text-white font-sans font-bold text-xs"
                    >
                      Browse Candidate Matches
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {savedList.map((p) => (
                      <div key={p.id} className="glass-card rounded-[24px] overflow-hidden transition-all duration-300 flex flex-col justify-between h-full">
                        <div className="relative aspect-[4/3] bg-slate-50">
                          <img src={p.image} alt={p.fullName} className="w-full h-full object-cover" />
                          <button
                            onClick={() => toggleSaveMatch(p.id)}
                            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-md text-rose-500 hover:scale-105 active:scale-95 transition-all"
                            title="Remove bookmark"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="p-4 flex-1 flex flex-col justify-between">
                          <div>
                            <h3 className="font-sans font-bold text-sm text-slate-800">{p.fullName}, {p.age}</h3>
                            <p className="text-[11px] text-slate-400 mt-1">{p.highestEducation} • {p.denomination}</p>
                            <p className="text-xs text-slate-500 italic mt-2 line-clamp-2">"{p.bio}"</p>
                          </div>
                          <div className="flex gap-2 mt-4 pt-2 border-t border-slate-100">
                            <button
                              onClick={() => setSelectedProfile(p)}
                              className="flex-1 py-1.5 rounded-lg border border-slate-200 text-[11px] font-bold text-slate-700 hover:bg-slate-50 text-center"
                            >
                              Details
                            </button>
                            <button
                              onClick={() => handleConnect(p.id)}
                              disabled={sentInterests.includes(p.id) || acceptedInterests.includes(p.id)}
                              className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold text-white text-center shadow ${
                                sentInterests.includes(p.id) || acceptedInterests.includes(p.id)
                                  ? 'bg-slate-300'
                                  : 'bg-[#004896] hover:bg-[#0F5FBF]'
                              }`}
                            >
                              {sentInterests.includes(p.id) ? 'Sent' : acceptedInterests.includes(p.id) ? 'Connected' : 'Connect'}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : activeTab === "premium" ? (
              <div className="space-y-8">
                <div className="border-b border-slate-150 pb-4">
                  <h2 className="font-serif text-xl font-bold text-slate-800">Premium Membership Hub</h2>
                  <p className="text-xs text-slate-400 mt-1">Accelerate your covenant matrimony journey with verified tools and priority visibility.</p>
                </div>

                {/* Tier status card */}
                <div className="bg-gradient-to-r from-slate-900 to-[#004896] p-6 md:p-8 rounded-3xl text-white shadow-xl relative overflow-hidden">
                  <div className="absolute right-[-40px] top-[-40px] w-48 h-48 rounded-full bg-white/5 blur-[40px]"></div>
                  <div className="relative z-10 space-y-4">
                    <div className="flex items-center gap-2">
                      <Award className="w-6 h-6 text-amber-400" />
                      <span className="text-xs uppercase tracking-widest font-extrabold text-amber-400">Current Standing</span>
                    </div>
                    <div>
                      <h3 className="font-serif text-2xl md:text-3xl font-extrabold">
                        {isPremium ? "Premium Plus Member" : "Grace (Free) Member"}
                      </h3>
                      <p className="text-xs text-white/80 mt-1">
                        {isPremium 
                          ? "Congratulations! You have unlocked all premium messaging and matching privileges." 
                          : "Upgrade to establish direct connections and stand out in candidate search indices."}
                      </p>
                    </div>
                    {isPremium && (
                      <span className="inline-flex items-center gap-1.5 bg-emerald-500/20 text-emerald-300 px-3 py-1 rounded-full text-xs font-bold border border-emerald-500/30">
                        <CheckCircle className="w-3.5 h-3.5" /> Active &amp; Fully Verified
                      </span>
                    )}
                  </div>
                </div>

                {/* Simulated payment plans grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  
                  {/* Plan 1 */}
                  <div className="glass-card rounded-[24px] p-6 flex flex-col justify-between relative">
                    <div className="space-y-4">
                      <h4 className="font-bold text-slate-800 text-base">Basic Covenant</h4>
                      <p className="text-xs text-slate-400 leading-relaxed">Essential features for browsing matches locally in your division.</p>
                      <div className="pt-2">
                        <span className="text-2xl font-extrabold text-slate-900">$9.99</span>
                        <span className="text-slate-400 text-xs"> / month</span>
                      </div>
                      <hr className="border-slate-100" />
                      <ul className="text-xs text-slate-600 space-y-2">
                        <li className="flex items-center gap-1.5">✓ 15 connection proposals/mo</li>
                        <li className="flex items-center gap-1.5">✓ Send basic church details</li>
                        <li className="flex items-center gap-1.5">✓ Division specific filters</li>
                      </ul>
                    </div>
                    <button
                      onClick={() => handleUpgrade("Basic Covenant")}
                      disabled={isPremium || upgradingPlan !== null}
                      className="w-full mt-6 py-2.5 rounded-xl font-bold text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors shadow-2xs"
                    >
                      {isPremium ? "Already Premium" : "Upgrade"}
                    </button>
                  </div>

                  {/* Plan 2 - Recommended */}
                  <div className="glass-card rounded-[24px] border-2 border-[#004896] p-6 flex flex-col justify-between relative">
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#004896] text-white px-3 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-widest">Recommended</span>
                    <div className="space-y-4">
                      <h4 className="font-bold text-[#004896] text-base">Premium Plus</h4>
                      <p className="text-xs text-slate-400 leading-relaxed">Full access for global matching, unlimited proposal sends and messaging.</p>
                      <div className="pt-2">
                        <span className="text-2xl font-extrabold text-slate-900">$19.99</span>
                        <span className="text-slate-400 text-xs"> / month</span>
                      </div>
                      <hr className="border-slate-100" />
                      <ul className="text-xs text-slate-600 space-y-2">
                        <li className="flex items-center gap-1.5 font-semibold text-slate-900">✓ Unlimited matchmaking proposals</li>
                        <li className="flex items-center gap-1.5">✓ Direct chat messenger unlocking</li>
                        <li className="flex items-center gap-1.5">✓ Priority listing (3x more views)</li>
                        <li className="flex items-center gap-1.5">✓ Upload letters and verification</li>
                      </ul>
                    </div>
                    <button
                      onClick={() => handleUpgrade("Premium Plus")}
                      disabled={isPremium || upgradingPlan !== null}
                      className={`w-full mt-6 py-2.5 rounded-xl font-bold text-xs text-white transition-all shadow ${
                        upgradingPlan === "Premium Plus" 
                          ? "bg-slate-600" 
                          : isPremium 
                            ? "bg-slate-300 cursor-not-allowed" 
                            : "bg-[#004896] hover:bg-[#0F5FBF]"
                      }`}
                    >
                      {upgradingPlan === "Premium Plus" ? (
                        <span className="flex items-center justify-center gap-1"><Loader2 className="w-3.5 h-3.5 animate-spin" /> Upgrading...</span>
                      ) : isPremium ? (
                        "Current Member"
                      ) : (
                        "Select Plan"
                      )}
                    </button>
                  </div>

                  {/* Plan 3 */}
                  <div className="glass-card rounded-[24px] p-6 flex flex-col justify-between relative">
                    <div className="space-y-4">
                      <h4 className="font-bold text-slate-800 text-base">Grace Life</h4>
                      <p className="text-xs text-slate-400 leading-relaxed">Premium Plus benefits plus personalized help from church matchmaking advisors.</p>
                      <div className="pt-2">
                        <span className="text-2xl font-extrabold text-slate-900">$29.99</span>
                        <span className="text-slate-400 text-xs"> / month</span>
                      </div>
                      <hr className="border-slate-100" />
                      <ul className="text-xs text-slate-600 space-y-2">
                        <li className="flex items-center gap-1.5">✓ All Premium Plus features</li>
                        <li className="flex items-center gap-1.5">✓ Dedicated church elder advisor</li>
                        <li className="flex items-center gap-1.5">✓ Background authentication boost</li>
                      </ul>
                    </div>
                    <button
                      onClick={() => handleUpgrade("Grace Life")}
                      disabled={isPremium || upgradingPlan !== null}
                      className="w-full mt-6 py-2.5 rounded-xl font-bold text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors shadow-2xs"
                    >
                      {isPremium ? "Already Premium" : "Upgrade"}
                    </button>
                  </div>

                </div>
              </div>
            ) : activeTab === "preferences" ? (
              <div className="space-y-6 max-w-2xl">
                <div className="border-b border-slate-150 pb-4">
                  <h2 className="font-serif text-xl font-bold text-slate-800">Partner Matching Preferences</h2>
                  <p className="text-xs text-slate-400 mt-1">Configure target constraints so our matching search engine brings compatible souls to your feed.</p>
                </div>

                <form onSubmit={handleSavePreferences} className="glass-card p-6 md:p-8 rounded-[24px] space-y-6">
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs font-semibold text-slate-700">
                    
                    {/* Age constraints */}
                    <div className="space-y-2">
                      <label className="block text-[10px] uppercase text-slate-400 font-bold">Preferred Age Range</label>
                      <div className="flex items-center gap-3">
                        <input
                          type="number"
                          value={prefMinAge}
                          onChange={(e) => setPrefMinAge(Number(e.target.value))}
                          className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-center"
                          min={18}
                        />
                        <span className="text-slate-400 font-normal">to</span>
                        <input
                          type="number"
                          value={prefMaxAge}
                          onChange={(e) => setPrefMaxAge(Number(e.target.value))}
                          className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-center"
                          max={70}
                        />
                      </div>
                    </div>

                    {/* Denomination preference */}
                    <div className="space-y-2">
                      <label className="block text-[10px] uppercase text-slate-400 font-bold">Denomination Standard</label>
                      <select
                        value={prefDenomination}
                        onChange={(e) => setPrefDenomination(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl font-medium"
                      >
                        <option value="General Conference SDA">General Conference SDA</option>
                        <option value="SDA Reform Movement">SDA Reform Movement</option>
                        <option value="Seventh-day Adventist Church (Traditional)">Traditional SDA</option>
                        <option value="Any">Any Adventist Group</option>
                      </select>
                    </div>

                    {/* Church Division */}
                    <div className="space-y-2">
                      <label className="block text-[10px] uppercase text-slate-400 font-bold">Global Church Division</label>
                      <select
                        value={prefDivision}
                        onChange={(e) => setPrefDivision(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl font-medium"
                      >
                        <option value="North American Division">North American Division (NAD)</option>
                        <option value="Southern Asia-Pacific Division">Southern Asia-Pacific (SSD)</option>
                        <option value="Euro-Asia Division">Euro-Asia Division (ESD)</option>
                        <option value="Inter-American Division">Inter-American Division (IAD)</option>
                        <option value="Any">Any World Division</option>
                      </select>
                    </div>

                    {/* Marital status */}
                    <div className="space-y-2">
                      <label className="block text-[10px] uppercase text-slate-400 font-bold">Acceptable Marital Status</label>
                      <select
                        value={prefMaritalStatus}
                        onChange={(e) => setPrefMaritalStatus(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl font-medium"
                      >
                        <option value="Unmarried">Unmarried / Single</option>
                        <option value="Divorced">Divorced</option>
                        <option value="Widow">Widowed</option>
                        <option value="Any">Any Status</option>
                      </select>
                    </div>

                    {/* Diet preference */}
                    <div className="space-y-2">
                      <label className="block text-[10px] uppercase text-slate-400 font-bold">Diet / Health Standard</label>
                      <select
                        value={prefDiet}
                        onChange={(e) => setPrefDiet(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl font-medium"
                      >
                        <option value="Veg">Vegetarian / Vegan Only</option>
                        <option value="Non-Veg">Non-Vegetarian Accepted</option>
                        <option value="Any">No Preference</option>
                      </select>
                    </div>

                  </div>

                  <div className="pt-4 border-t border-slate-100 flex justify-end">
                    <button
                      type="submit"
                      disabled={savingPrefs}
                      className="px-6 py-3 bg-[#004896] hover:bg-[#0F5FBF] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow"
                    >
                      {savingPrefs ? (
                        <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving...</>
                      ) : (
                        <><Save className="w-4 h-4" /> Save Match Criteria</>
                      )}
                    </button>
                  </div>

                </form>
              </div>
            ) : activeTab === "settings" ? (
              <div className="space-y-6 max-w-2xl">
                <div className="border-b border-slate-150 pb-4">
                  <h2 className="font-serif text-xl font-bold text-slate-800">Account Settings</h2>
                  <p className="text-xs text-slate-400 mt-1">Manage notifications, security configurations, and search visibility.</p>
                </div>

                <form onSubmit={handleSaveSettings} className="glass-card p-6 md:p-8 rounded-[24px] space-y-6 text-xs font-semibold text-slate-700">
                  
                  {/* Notifications config */}
                  <div className="space-y-4">
                    <h3 className="font-extrabold text-sm text-[#004896] pb-2 border-b border-slate-100">Match Notifications</h3>
                    
                    <div className="flex items-center justify-between py-1">
                      <div>
                        <p className="text-slate-800">Interest Proposals Alerts</p>
                        <p className="text-[10px] text-slate-400 font-medium">Get notified immediately when a candidate sends a match proposal.</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={notifyProposals}
                        onChange={(e) => setNotifyProposals(e.target.checked)}
                        className="w-4 h-4 text-[#004896] focus:ring-sda-blue border-slate-300 rounded"
                      />
                    </div>

                    <div className="flex items-center justify-between py-1">
                      <div>
                        <p className="text-slate-800">Weekly Recommended Digests</p>
                        <p className="text-[10px] text-slate-400 font-medium">Receive weekly email updates of highly compatible Seventh-day Adventist singles.</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={notifyEmails}
                        onChange={(e) => setNotifyEmails(e.target.checked)}
                        className="w-4 h-4 text-[#004896] focus:ring-sda-blue border-slate-300 rounded"
                      />
                    </div>
                  </div>

                  {/* Privacy settings */}
                  <div className="space-y-4 pt-2">
                    <h3 className="font-extrabold text-sm text-[#004896] pb-2 border-b border-slate-100">Visibility &amp; Indexing</h3>
                    
                    <div className="flex items-center justify-between py-1">
                      <div>
                        <p className="text-slate-800">Deactivate Profile (Hide from search)</p>
                        <p className="text-[10px] text-slate-400 font-medium">Temporarily hide your candidate card from search queries and recommended feeds.</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={profileHidden}
                        onChange={(e) => setProfileHidden(e.target.checked)}
                        className="w-4 h-4 text-rose-500 focus:ring-rose-500 border-slate-300 rounded"
                      />
                    </div>
                  </div>

                  {/* Security Panel */}
                  <div className="space-y-4 pt-2">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <h3 className="font-extrabold text-sm text-[#004896]">Access Credentials</h3>
                      {!showPasswordChange && (
                        <button
                          type="button"
                          onClick={() => setShowPasswordChange(true)}
                          className="text-[10px] font-bold text-sda-purple uppercase tracking-wider hover:underline"
                        >
                          Change Password
                        </button>
                      )}
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="block text-[10px] uppercase text-slate-400 font-bold">Email Address</label>
                        <div className="relative flex items-center">
                          <input
                            type="email"
                            value={auth.currentUser?.email || "member@sda-matrimony.org"}
                            disabled
                            className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl pl-8 text-slate-550 font-medium cursor-not-allowed"
                          />
                          <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-2.5" />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[10px] uppercase text-slate-400 font-bold">Password Status</label>
                        <div className="relative flex items-center">
                          <input
                            type="password"
                            value="••••••••••••"
                            disabled
                            className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl pl-8 text-slate-550 font-medium cursor-not-allowed"
                          />
                          <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-2.5" />
                        </div>
                      </div>
                    </div>

                    {showPasswordChange && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        className="bg-slate-50/50 rounded-[24px] p-6 border border-slate-100 space-y-4 overflow-hidden mt-4"
                      >
                        <h4 className="text-[10px] uppercase text-slate-400 font-bold tracking-widest text-center">Security Verification Required</h4>
                        
                        <div className="grid grid-cols-1 gap-4">
                          <div className="space-y-1">
                            <label className="block text-[10px] font-bold text-slate-700">Current Password</label>
                            <input
                              type="password"
                              value={currentPassword}
                              onChange={(e) => setCurrentPassword(e.target.value)}
                              placeholder="Required to confirm identity"
                              className="w-full bg-white border border-slate-200 p-2.5 rounded-xl text-xs outline-none focus:ring-2 focus:ring-sda-purple/10 focus:border-sda-purple transition-all"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="block text-[10px] font-bold text-slate-700">New Strong Password</label>
                            <input
                              type="password"
                              value={newPassword}
                              onChange={(e) => setNewPassword(e.target.value)}
                              onFocus={() => setIsSettingsPasswordFocused(true)}
                              onBlur={() => setIsSettingsPasswordFocused(false)}
                              placeholder="Min 8 chars, mixed case, symbols"
                              className="w-full bg-white border border-slate-200 p-2.5 rounded-xl text-xs outline-none focus:ring-2 focus:ring-sda-purple/10 focus:border-sda-purple transition-all"
                            />
                            {(isSettingsPasswordFocused || (newPassword.length > 0 && !isValidPassword(newPassword))) && (
                              <PasswordValidator password={newPassword} />
                            )}
                          </div>

                          <div className="space-y-1">
                            <label className="block text-[10px] font-bold text-slate-700">Confirm New Password</label>
                            <input
                              type="password"
                              value={confirmNewPassword}
                              onChange={(e) => setConfirmNewPassword(e.target.value)}
                              placeholder="Match with new password"
                              className="w-full bg-white border border-slate-200 p-2.5 rounded-xl text-xs outline-none focus:ring-2 focus:ring-sda-purple/10 focus:border-sda-purple transition-all"
                            />
                          </div>
                        </div>

                        <div className="flex gap-3 pt-2">
                          <button
                            type="button"
                            disabled={passwordChangeLoading || !isValidPassword(newPassword) || newPassword !== confirmNewPassword || !currentPassword}
                            onClick={async () => {
                              if (!auth.currentUser || !auth.currentUser.email) return;
                              setPasswordChangeLoading(true);
                              try {
                                const credential = EmailAuthProvider.credential(auth.currentUser.email, currentPassword);
                                await reauthenticateWithCredential(auth.currentUser, credential);
                                await updatePassword(auth.currentUser, newPassword);
                                triggerToast("Password successfully updated!");
                                setShowPasswordChange(false);
                                setCurrentPassword('');
                                setNewPassword('');
                                setConfirmNewPassword('');
                              } catch (err: any) {
                                triggerToast(`Failed: ${err.message}`);
                              } finally {
                                setPasswordChangeLoading(false);
                              }
                            }}
                            className={`flex-1 py-2.5 rounded-xl font-bold text-[10px] uppercase tracking-wider text-white transition-all ${
                              passwordChangeLoading || !isValidPassword(newPassword) || newPassword !== confirmNewPassword || !currentPassword
                                ? 'bg-slate-300 cursor-not-allowed'
                                : 'bg-sda-purple hover:opacity-90 shadow-md'
                            }`}
                          >
                            {passwordChangeLoading ? 'Processing...' : 'Confirm Update'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowPasswordChange(false)}
                            className="px-4 py-2.5 border border-slate-200 text-slate-500 rounded-xl font-bold text-[10px] uppercase tracking-wider hover:bg-white transition-all"
                          >
                            Cancel
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex justify-end">
                    <button
                      type="submit"
                      disabled={savingSettings}
                      className="px-6 py-3 bg-[#004896] hover:bg-[#0F5FBF] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow"
                    >
                      {savingSettings ? (
                        <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving...</>
                      ) : (
                        <><Save className="w-4 h-4" /> Save Settings</>
                      )}
                    </button>
                  </div>

                </form>
              </div>
            ) : (
              // Fallback
              <div className="glass-card p-12 rounded-[24px] text-center flex flex-col items-center justify-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center text-[#0F5FBF]">
                  <Info className="w-8 h-8" />
                </div>
                <h2 className="font-sans font-extrabold text-[#004896] text-xl">
                  {activeTab.replace("_", " ").toUpperCase()} MODULE
                </h2>
                <p className="text-slate-500 font-sans max-w-md text-sm">
                  You requested files for the Dashboard Module. This page demonstrates fully functional navigation to alternative tabs of SDA Matrimony.
                </p>
                <button
                  onClick={() => handleTabChange("dashboard")}
                  className="px-6 py-2 rounded-lg bg-[#004896] hover:bg-[#0F5FBF] text-white font-sans font-bold text-xs"
                >
                  Return to Dashboard Page
                </button>
              </div>
            )}

          </div>

        </div>

      </main>

      {/* Styled Brand Footer */}
      <footer className="glass-footer py-6 mt-16 text-xs">
        <div className="max-w-[1400px] mx-auto px-4 md:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="font-sans font-semibold text-slate-500 text-center sm:text-left">
            © {new Date().getFullYear()} SDA-Matrimony. All rights reserved.
          </p>
          <div className="flex items-center gap-6 font-sans font-bold text-slate-500">
            <a href="#privacy" className="hover:text-[#0F5FBF]">Privacy Policy</a>
            <a href="#terms" className="hover:text-[#0F5FBF]">Terms of Service</a>
            <a href="#support" className="hover:text-[#0F5FBF]">Support</a>
          </div>
        </div>
      </footer>

      {/* Profile Detail Modal Sheet */}
      <AnimatePresence>
        {selectedProfile && (
          <ProfileDetailsModal
            profile={selectedProfile}
            onClose={() => setSelectedProfile(null)}
          />
        )}
      </AnimatePresence>

    </div>
  );
};

export default DashboardPage;
