import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Heart, 
  MapPin, 
  Briefcase, 
  GraduationCap, 
  Info, 
  Shuffle, 
  Check, 
  X, 
  Sparkles,
  Users,
  Compass,
  Search,
  SlidersHorizontal,
  ArrowLeft,
  Video,
  Phone,
  ShieldAlert,
  Star,
  VideoOff,
  Mic,
  MicOff,
  CalendarRange,
  Ban
} from "lucide-react";
import { DatabaseService, calculateCompatibility } from "../services/DatabaseService";
import { useWebRTC } from "../hooks/useWebRTC";
import MatchCard from "../components/MatchCard";
import CompatibilityBadge from "../components/CompatibilityBadge";

const DENOMINATIONS = ["Catholic", "Protestant", "Pentecostal", "Baptist", "Anglican", "Orthodox", "Methodist"];
const LOCATIONS = ["Mumbai", "Pune", "Bangalore", "Delhi", "Chennai", "Kolkata", "Hyderabad", "Ahmedabad", "Goa"];
const SABBATHS = ["High", "Standard", "Low"];
const PRAYERS = ["Daily", "Multiple times a day", "Weekly", "Occasionally"];
const MINISTRIES = ["Choir Member", "Youth Group", "Sunday School Teacher", "Regular Attendee", "Active Leader", "None"];
const INTERESTS = ["Bible Study", "Church choir", "Violin", "Hiking", "Cooking", "Sketching", "Chess", "Gospel Music", "Worship Leader", "Salsa", "Football", "Traveling", "Photography"];
const LIFESTYLES = ["Vegetarian", "Non-vegetarian", "Non-smoker", "Social drinker", "Non-drinker"];

const getUserPreferences = (u) => {
  if (!u) return {};
  const p = u.preferences || {};
  return {
    minAge: u.prefMinAge !== undefined ? u.prefMinAge : p.minAge,
    maxAge: u.prefMaxAge !== undefined ? u.prefMaxAge : p.maxAge,
    minHeight: u.prefMinHeight !== undefined ? u.prefMinHeight : p.minHeight,
    maxHeight: u.prefMaxHeight !== undefined ? u.prefMaxHeight : p.maxHeight,
    faithLevel: u.partnerFaithLevel !== undefined ? u.partnerFaithLevel : p.faithLevel,
    education: u.partnerEducationPreference !== undefined ? u.partnerEducationPreference : p.education,
    childrenPreference: u.childrenPreference !== undefined ? u.childrenPreference : p.childrenPreference,
    acceptableMaritalStatus: u.acceptableMaritalStatus !== undefined ? u.acceptableMaritalStatus : p.acceptableMaritalStatus,
    denominations: p.denominations || [],
    locations: p.locations || [],
    interests: p.interests || []
  };
};

const parseHeightCm = (hStr) => {
  if (!hStr) return null;
  const match = hStr.match(/(\d+)\s*cm/);
  if (match) return parseInt(match[1], 10);
  const num = parseInt(hStr, 10);
  if (!isNaN(num)) return num;
  return null;
};

const normalizeMaritalStatus = (status) => {
  if (!status) return "Never Married";
  const s = status.toLowerCase();
  if (s.includes("unmarried") || s.includes("single") || s.includes("never")) return "Never Married";
  if (s.includes("divorce")) return "Divorced";
  if (s.includes("widow")) return "Widowed";
  if (s.includes("separate")) return "Separated";
  return "Never Married";
};

const getStrictMatches = (currentUser, pool) => {
  if (!currentUser || pool.length === 0) return [];
  const u1Prefs = getUserPreferences(currentUser);
  const currAge = parseInt(currentUser.age, 10);
  
  return pool.filter((u) => {
    // 1. Gender check (must be opposite gender)
    if (u.gender === currentUser.gender) return false;
    
    // 2. Age check
    const uAge = parseInt(u.age, 10);
    const minPref = parseInt(u1Prefs.minAge, 10) || 18;
    const maxPref = parseInt(u1Prefs.maxAge, 10) || 100;
    if (!isNaN(uAge) && (uAge < minPref || uAge > maxPref)) return false;

    // 3. Mutual Age check
    const u2Prefs = getUserPreferences(u);
    const candidateMin = parseInt(u2Prefs.minAge, 10) || 18;
    const candidateMax = parseInt(u2Prefs.maxAge, 10) || 100;
    if (!isNaN(currAge) && (currAge < candidateMin || currAge > candidateMax)) return false;
    
    // 4. Denominations check
    if (u1Prefs.denominations && u1Prefs.denominations.length > 0) {
      if (!u1Prefs.denominations.includes(u.denomination)) return false;
    }
    
    // 5. Locations check
    if (u1Prefs.locations && u1Prefs.locations.length > 0) {
      if (!u1Prefs.locations.includes(u.location)) return false;
    }
    
    // 6. Height check
    const minHeight = parseHeightCm(u1Prefs.minHeight);
    const maxHeight = parseHeightCm(u1Prefs.maxHeight);
    const uHeight = parseHeightCm(u.height);
    if (uHeight) {
      if (minHeight && uHeight < minHeight) return false;
      if (maxHeight && uHeight > maxHeight) return false;
    }

    // 7. Faith Level check
    if (u1Prefs.faithLevel === "Must be SDA" && (u.baptizedSdaMember || "No") !== "Yes") return false;

    // 8. Marital Status check
    if (u1Prefs.acceptableMaritalStatus && u1Prefs.acceptableMaritalStatus.length > 0) {
      const candidateMarital = normalizeMaritalStatus(u.maritalStatus);
      const allowed = u1Prefs.acceptableMaritalStatus.map(s => normalizeMaritalStatus(s));
      if (!allowed.includes(candidateMarital)) return false;
    }
    
    return true;
  });
};

const CuratedMatches = () => {
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [matchDecisions, setMatchDecisions] = useState([]); // list of decided match records
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState([]);

  // Search & Filter State Variables
  const [searchQuery, setSearchQuery] = useState("");
  const [minAge, setMinAge] = useState("");
  const [maxAge, setMaxAge] = useState("");
  const [selectedDenominations, setSelectedDenominations] = useState([]);
  const [selectedLocations, setSelectedLocations] = useState([]);
  const [occupationQuery, setOccupationQuery] = useState("");
  const [educationQuery, setEducationQuery] = useState("");
  const [selectedSabbaths, setSelectedSabbaths] = useState([]);
  const [selectedPrayers, setSelectedPrayers] = useState([]);
  const [selectedMinistries, setSelectedMinistries] = useState([]);
  const [selectedInterests, setSelectedInterests] = useState([]);
  const [selectedLifestyles, setSelectedLifestyles] = useState([]);
  const [familyQuery, setFamilyQuery] = useState("");
  const [applyPreferences, setApplyPreferences] = useState(true);
  const [showFiltersPanel, setShowFiltersPanel] = useState(false);
  const [isFullScreenOpen, setIsFullScreenOpen] = useState(false);
  const [strictMatches, setStrictMatches] = useState([]);
  const [inspectedUser, setInspectedUser] = useState(null);

  // GMeet and Feedback states
  const [activeGMeetCall, setActiveGMeetCall] = useState(null);
  const [incomingCall, setIncomingCall] = useState(null);
  const [callRole, setCallRole] = useState("caller");
  const [callStatusMessage, setCallStatusMessage] = useState("Idle");
  const [showFeedbackForm, setShowFeedbackForm] = useState(false);
  const [feedbackMatch, setFeedbackMatch] = useState(null);
  const [feedbackScores, setFeedbackScores] = useState({ spiritual: 5, communication: 5, lifeGoals: 5 });
  const [feedbackAction, setFeedbackAction] = useState("explore");
  const [nextCallDate, setNextCallDate] = useState("");
  const [scheduleInputs, setScheduleInputs] = useState({});

  const addToast = (message, type = "success") => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const handleCallEnded = () => {
    setCallStatusMessage("Call ended");
    setActiveGMeetCall(null);
  };

  const {
    localVideoRef,
    remoteVideoRef,
    isMuted,
    isVideoOff,
    isLocalReady,
    isRemoteReady,
    connectionState,
    isInitializing,
    toggleMute,
    toggleVideo,
    startCall,
    answerCall,
    endCall
  } = useWebRTC(handleCallEnded);

  const handleStartGMeet = async (match) => {
    if (!selectedUser) {
      addToast("Choose a candidate profile before starting the video call.", "error");
      return;
    }

    const partner = getMatchPartnerDetails(match);
    if (!partner) {
      addToast("Unable to determine the remote participant.", "error");
      return;
    }

    const callerMatch = {
      ...match,
      gmeetStatus: "calling",
      callerId: selectedUser.uid,
      calleeId: partner.uid
    };
    setActiveGMeetCall(callerMatch);
    setCallRole("caller");
    setCallStatusMessage("Dialing...");

    try {
      await DatabaseService.updateVideoCallStatus(match.id, "calling", selectedUser.uid, partner.uid);
      await startCall(match.id);
    } catch (err) {
      console.error("Failed to start video call:", err);
      addToast("Unable to start the video call. Please try again.", "error");
      setActiveGMeetCall(null);
    }
  };

  const handleAcceptGMeet = async (match) => {
    if (!selectedUser) {
      addToast("Choose a candidate profile before answering the video call.", "error");
      return;
    }

    setActiveGMeetCall(match);
    setCallRole("callee");
    setCallStatusMessage("Connecting...");

    try {
      await DatabaseService.updateVideoCallStatus(match.id, "accepted", match.callerId || null, selectedUser.uid);
      await answerCall(match.id);
    } catch (err) {
      console.error("Failed to answer video call:", err);
      addToast("Unable to join the video call. Please try again.", "error");
      setActiveGMeetCall(null);
    }
  };

  const handleDeclineGMeet = async (match) => {
    try {
      await DatabaseService.updateVideoCallStatus(match.id, "declined", match.callerId || null, selectedUser?.uid || null);
      setIncomingCall(null);
      addToast("You declined the incoming video call.", "info");
    } catch (err) {
      console.error("Failed to decline video call:", err);
      addToast("Unable to decline the call.", "error");
    }
  };

  const handleRequestAdminAssistance = async () => {
    if (!activeGMeetCall || !selectedUser) {
      addToast("Select a candidate and be in an active call to request admin assistance.", "error");
      return;
    }

    try {
      const updatedMatch = await DatabaseService.requestAdminAssistance(activeGMeetCall.id, selectedUser.uid);
      if (updatedMatch) {
        setActiveGMeetCall(updatedMatch);
      }
      if (updatedMatch?.adminAssistanceStatus === "active") {
        addToast("Admin assistance is now active. The support desk has been notified.", "success");
      } else {
        addToast("Admin assistance request is recorded. Waiting for your partner to confirm.", "info");
      }
    } catch (err) {
      console.error("Failed to request admin assistance:", err);
      addToast("Unable to request admin assistance. Please try again.", "error");
    }
  };

  const handleEndGMeet = async () => {
    if (!activeGMeetCall) return;

    try {
      await endCall(activeGMeetCall.id);
      await DatabaseService.updateVideoCallStatus(activeGMeetCall.id, "completed", activeGMeetCall.callerId || null, activeGMeetCall.calleeId || null);
      setActiveGMeetCall(null);
      setCallStatusMessage("Call ended");
    } catch (err) {
      console.error("Failed to end video call:", err);
      addToast("Unable to end the call cleanly.", "error");
    }
  };


  useEffect(() => {
    if (!selectedUser) return;

    const incoming = matchDecisions.find((m) =>
      m.status === "accepted" &&
      (m.user1Id === selectedUser.uid || m.user2Id === selectedUser.uid) &&
      m.gmeetStatus === "calling" &&
      m.callerId !== selectedUser.uid
    );

    setIncomingCall(incoming || null);
  }, [matchDecisions, selectedUser]);

  useEffect(() => {
    if (!activeGMeetCall) return;
    const live = matchDecisions.find((m) => m.id === activeGMeetCall.id);
    if (live && live.gmeetStatus !== activeGMeetCall.gmeetStatus) {
      setActiveGMeetCall(live);
    }
  }, [matchDecisions, activeGMeetCall]);

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    if (!feedbackMatch) return;
    
    const feedback = {
      scores: feedbackScores,
      action: feedbackAction,
      nextCallDate: feedbackAction === "schedule" ? nextCallDate : null,
      submittedAt: new Date().toISOString()
    };

    try {
      await DatabaseService.updateMatchFeedback(
        feedbackMatch.user1Id,
        feedbackMatch.user2Id,
        feedback
      );
      
      if (feedbackAction === "block") {
        addToast("Match blocked and dissolved successfully.", "warning");
      } else if (feedbackAction === "schedule") {
        addToast(`Further call scheduled for ${nextCallDate}.`, "success");
      } else {
        addToast("Feedback submitted. Match kept in queue while exploring options.", "success");
      }

      setShowFeedbackForm(false);
      setFeedbackMatch(null);
      setFeedbackScores({ spiritual: 5, communication: 5, lifeGoals: 5 });
      setFeedbackAction("explore");
      setNextCallDate("");
    } catch (err) {
      console.error(err);
      addToast("Failed to record feedback.", "error");
    }
  };

  useEffect(() => {
    setLoading(true);
    const unsubscribeUsers = DatabaseService.subscribeApprovedAndVerifiedUsers((list) => {
      setUsers(list);
      setSelectedUser((prev) => {
        if (!prev) return list[0] || null;
        const exists = list.find((u) => u.uid === prev.uid);
        return exists || list[0] || null;
      });
      setLoading(false);
    });

    const unsubscribeMatches = DatabaseService.subscribeMatches((list) => {
      setMatchDecisions(list);
    });

    return () => {
      unsubscribeUsers();
      unsubscribeMatches();
    };
  }, []);

  const handleResetFilters = () => {
    setSearchQuery("");
    setMinAge("");
    setMaxAge("");
    setSelectedDenominations([]);
    setSelectedLocations([]);
    setOccupationQuery("");
    setEducationQuery("");
    setSelectedLifestyles([]);
    setFamilyQuery("");
    setSelectedSabbaths([]);
    setSelectedPrayers([]);
    setSelectedMinistries([]);
    setSelectedInterests([]);
    setApplyPreferences(true);
  };

  // Compute suggestions whenever selectedUser, matchDecisions, searchQuery, minAge, maxAge, selectedDenominations, or applyPreferences change
  useEffect(() => {
    if (!selectedUser || users.length === 0) {
      setSuggestions([]);
      return;
    }

    // Filter potential candidates:
    // - Must be opposite gender
    // - Must not be the selected user itself
    // - Must not have a decided match relation with selectedUser (accepted/rejected)
    const candidates = users.filter((u) => {
      if (u.uid === selectedUser.uid) return false;
      
      // opposite gender matchmaking
      if (u.gender === selectedUser.gender) return false;

      // check if a decision already exists
      const hasDecision = matchDecisions.some(
        (m) => 
          ((m.user1Id === selectedUser.uid && m.user2Id === u.uid) ||
           (m.user1Id === u.uid && m.user2Id === selectedUser.uid)) &&
          (m.status === "accepted" || m.status === "rejected")
      );

      return !hasDecision;
    });

    // Calculate compatibility scores
    let scoredCandidates = candidates.map((u) => {
      const score = calculateCompatibility(selectedUser, u);
      return { ...u, compatibilityScore: score };
    });

    // Apply auto-applied user preferences (if toggle is on)
    // Relax candidate auto-preferences if the admin is actively searching or using advanced filters
    const isFilterActive = 
      searchQuery.trim() || 
      minAge || 
      maxAge || 
      selectedDenominations.length > 0 ||
      selectedLocations.length > 0 ||
      occupationQuery.trim() ||
      educationQuery.trim() ||
      selectedSabbaths.length > 0 ||
      selectedPrayers.length > 0 ||
      selectedMinistries.length > 0 ||
      selectedInterests.length > 0 ||
      selectedLifestyles.length > 0 ||
      familyQuery.trim();

    if (applyPreferences) {
      const prefs = getUserPreferences(selectedUser);
      scoredCandidates = scoredCandidates.filter((u) => {
        const uAge = parseInt(u.age, 10);
        const currAge = parseInt(selectedUser.age, 10);

        // Selected user's preference on candidate
        if (prefs.minAge) {
          const minPref = parseInt(prefs.minAge, 10);
          if (!isNaN(minPref) && !isNaN(uAge) && uAge < minPref) return false;
        }
        if (prefs.maxAge) {
          const maxPref = parseInt(prefs.maxAge, 10);
          if (!isNaN(maxPref) && !isNaN(uAge) && uAge > maxPref) return false;
        }

        // Candidate's preference on selected user (mutual check)
        const uPrefs = getUserPreferences(u);
        if (uPrefs.minAge) {
          const candidateMin = parseInt(uPrefs.minAge, 10);
          if (!isNaN(candidateMin) && !isNaN(currAge) && currAge < candidateMin) return false;
        }
        if (uPrefs.maxAge) {
          const candidateMax = parseInt(uPrefs.maxAge, 10);
          if (!isNaN(candidateMax) && !isNaN(currAge) && currAge > candidateMax) return false;
        }
        
        // Denomination preference
        if (prefs.denominations && prefs.denominations.length > 0) {
          if (!prefs.denominations.includes(u.denomination)) return false;
        }

        // Location preference
        if (prefs.locations && prefs.locations.length > 0) {
          if (!prefs.locations.includes(u.location)) return false;
        }

        // Height check
        const minHeight = parseHeightCm(prefs.minHeight);
        const maxHeight = parseHeightCm(prefs.maxHeight);
        const uHeight = parseHeightCm(u.height);
        if (uHeight) {
          if (minHeight && uHeight < minHeight) return false;
          if (maxHeight && uHeight > maxHeight) return false;
        }

        // Faith Level check
        if (prefs.faithLevel === "Must be SDA" && (u.baptizedSdaMember || "No") !== "Yes") return false;

        // Marital Status check
        if (prefs.acceptableMaritalStatus && prefs.acceptableMaritalStatus.length > 0) {
          const candidateMarital = normalizeMaritalStatus(u.maritalStatus);
          const allowed = prefs.acceptableMaritalStatus.map(s => normalizeMaritalStatus(s));
          if (!allowed.includes(candidateMarital)) return false;
        }

        return true;
      });
    }

    // Apply custom keyword query filter
    if (searchQuery.trim()) {
      const words = searchQuery.toLowerCase().split(/\s+/).filter(Boolean);
      scoredCandidates = scoredCandidates.filter((u) => {
        return words.every((word) => {
          const matchesName = u.fullName?.toLowerCase().includes(word);
          const matchesBio = u.bio?.toLowerCase().includes(word);
          const matchesProfession = u.profession?.toLowerCase().includes(word);
          const matchesEducation = u.education?.toLowerCase().includes(word);
          const matchesLocation = u.location?.toLowerCase().includes(word);
          const matchesDenomination = u.denomination?.toLowerCase().includes(word);
          const matchesMinistry = u.ministryInvolvement?.toLowerCase().includes(word);
          const matchesSabbath = u.sabbathObservance?.toLowerCase().includes(word);
          const matchesInterests = u.interests?.some(interest => interest.toLowerCase().includes(word));
          const matchesLifestyle = u.lifestyle?.toLowerCase().includes(word);
          const matchesFamily = u.familyDetails?.toLowerCase().includes(word);

          return (
            matchesName ||
            matchesBio ||
            matchesProfession ||
            matchesEducation ||
            matchesLocation ||
            matchesDenomination ||
            matchesMinistry ||
            matchesSabbath ||
            matchesInterests ||
            matchesLifestyle ||
            matchesFamily
          );
        });
      });
    }

    // Apply Age Greater Than Or Equal Filter (Min Age)
    if (minAge) {
      const minVal = parseInt(minAge, 10);
      if (!isNaN(minVal)) {
        scoredCandidates = scoredCandidates.filter((u) => u.age >= minVal);
      }
    }

    // Apply Age Less Than Or Equal Filter (Max Age)
    if (maxAge) {
      const maxVal = parseInt(maxAge, 10);
      if (!isNaN(maxVal)) {
        scoredCandidates = scoredCandidates.filter((u) => u.age <= maxVal);
      }
    }

    // Apply Custom Denomination Filter Checklist
    if (selectedDenominations.length > 0) {
      scoredCandidates = scoredCandidates.filter((u) => selectedDenominations.includes(u.denomination));
    }

    // Apply Location filter
    if (selectedLocations.length > 0) {
      scoredCandidates = scoredCandidates.filter((u) => selectedLocations.includes(u.location));
    }

    // Apply Occupation filter
    if (occupationQuery.trim()) {
      const oq = occupationQuery.toLowerCase().trim();
      scoredCandidates = scoredCandidates.filter((u) => u.profession?.toLowerCase().includes(oq));
    }

    // Apply Education filter
    if (educationQuery.trim()) {
      const eq = educationQuery.toLowerCase().trim();
      scoredCandidates = scoredCandidates.filter((u) => u.education?.toLowerCase().includes(eq));
    }

    // Apply Lifestyle filter
    if (selectedLifestyles.length > 0) {
      scoredCandidates = scoredCandidates.filter((u) => {
        const lifestyle = u.lifestyle || "";
        return selectedLifestyles.some(l => lifestyle.toLowerCase().includes(l.toLowerCase()));
      });
    }

    // Apply Family Details filter
    if (familyQuery.trim()) {
      const fq = familyQuery.toLowerCase().trim();
      scoredCandidates = scoredCandidates.filter((u) => u.familyDetails?.toLowerCase().includes(fq));
    }

    // Apply Sabbath filter
    if (selectedSabbaths.length > 0) {
      scoredCandidates = scoredCandidates.filter((u) => selectedSabbaths.includes(u.sabbathObservance || "Standard"));
    }

    // Apply Prayer filter
    if (selectedPrayers.length > 0) {
      scoredCandidates = scoredCandidates.filter((u) => {
        const prayer = u.prayerFrequency || "Daily";
        return selectedPrayers.some(p => prayer.toLowerCase().includes(p.toLowerCase()));
      });
    }

    // Apply Ministry filter
    if (selectedMinistries.length > 0) {
      scoredCandidates = scoredCandidates.filter((u) => selectedMinistries.includes(u.ministryInvolvement || "None"));
    }

    // Apply Interests filter
    if (selectedInterests.length > 0) {
      scoredCandidates = scoredCandidates.filter((u) => {
        const candidateInterests = u.interests || [];
        return selectedInterests.some(interest =>
          candidateInterests.some(ci => ci.toLowerCase() === interest.toLowerCase())
        );
      });
    }

    scoredCandidates.sort((a, b) => b.compatibilityScore - a.compatibilityScore);
    setSuggestions(scoredCandidates);
  }, [
    selectedUser, 
    users, 
    matchDecisions, 
    searchQuery, 
    minAge, 
    maxAge, 
    selectedDenominations, 
    selectedLocations,
    occupationQuery,
    educationQuery,
    selectedSabbaths,
    selectedPrayers,
    selectedMinistries,
    selectedInterests,
    selectedLifestyles,
    familyQuery,
    applyPreferences
  ]);

  // Compute strict matches whenever selectedUser, users, or matchDecisions change
  useEffect(() => {
    if (!selectedUser || users.length === 0) {
      setStrictMatches([]);
      return;
    }

    const candidates = users.filter((u) => {
      if (u.uid === selectedUser.uid) return false;
      
      const hasDecision = matchDecisions.some(
        (m) => 
          ((m.user1Id === selectedUser.uid && m.user2Id === u.uid) ||
           (m.user1Id === u.uid && m.user2Id === selectedUser.uid)) &&
          (m.status === "accepted" || m.status === "rejected")
      );

      return !hasDecision;
    });

    const strict = getStrictMatches(selectedUser, candidates);
    
    const scoredStrict = strict.map((u) => {
      const score = calculateCompatibility(selectedUser, u);
      return { ...u, compatibilityScore: score };
    });

    scoredStrict.sort((a, b) => b.compatibilityScore - a.compatibilityScore);
    setStrictMatches(scoredStrict);
  }, [selectedUser, users, matchDecisions]);

  const handleMatchAction = async (targetUserId, action) => {
    try {
      const u1 = selectedUser.uid;
      const u2 = targetUserId;
      
      if (action === "accepted") {
        await DatabaseService.acceptMatch(u1, u2);
        addToast("Match proposal approved successfully!", "success");
      } else {
        await DatabaseService.rejectMatch(u1, u2);
        addToast("Match suggestion rejected.", "info");
      }
    } catch (err) {
      console.error("Error logging match action:", err);
      addToast("Failed to save match action.", "error");
    }
  };

  const handleAcceptAllMatches = async () => {
    if (suggestions.length === 0) return;
    
    try {
      const promises = suggestions.map((s) => 
        DatabaseService.acceptMatch(selectedUser.uid, s.uid)
      );
      await Promise.all(promises);
      
      addToast(`Batch approved ${suggestions.length} matches!`, "success");
    } catch (err) {
      console.error("Error batch approving matches:", err);
      addToast("Failed to batch approve matches.", "error");
    }
  };


  const filteredLeftUsers = users.filter((u) => {
    // 1. Search Query filter
    const words = searchQuery.toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length > 0) {
      const matchesAllWords = words.every((word) => {
        const matchesName = u.fullName?.toLowerCase().includes(word);
        const matchesDenomination = u.denomination?.toLowerCase().includes(word);
        const matchesLocation = u.location?.toLowerCase().includes(word);
        const matchesProfession = u.profession?.toLowerCase().includes(word);
        const matchesBio = u.bio?.toLowerCase().includes(word);
        const matchesLifestyle = u.lifestyle?.toLowerCase().includes(word);
        const matchesFamily = u.familyDetails?.toLowerCase().includes(word);
        const matchesEducation = u.education?.toLowerCase().includes(word);
        const matchesMinistry = u.ministryInvolvement?.toLowerCase().includes(word);
        const matchesSabbath = u.sabbathObservance?.toLowerCase().includes(word);
        const matchesInterests = u.interests?.some(interest => interest.toLowerCase().includes(word));

        return (
          matchesName ||
          matchesDenomination ||
          matchesLocation ||
          matchesProfession ||
          matchesBio ||
          matchesLifestyle ||
          matchesFamily ||
          matchesEducation ||
          matchesMinistry ||
          matchesSabbath ||
          matchesInterests
        );
      });
      if (!matchesAllWords) return false;
    }

    // 2. Age filter
    if (minAge) {
      const minVal = parseInt(minAge, 10);
      if (!isNaN(minVal) && u.age < minVal) return false;
    }
    if (maxAge) {
      const maxVal = parseInt(maxAge, 10);
      if (!isNaN(maxVal) && u.age > maxVal) return false;
    }

    // 3. Denomination filter
    if (selectedDenominations.length > 0) {
      if (!selectedDenominations.includes(u.denomination)) return false;
    }

    // 4. Location filter
    if (selectedLocations.length > 0) {
      if (!selectedLocations.includes(u.location)) return false;
    }

    // 5. Occupation filter
    if (occupationQuery.trim()) {
      const oq = occupationQuery.toLowerCase().trim();
      if (!u.profession?.toLowerCase().includes(oq)) return false;
    }

    // 6. Education filter
    if (educationQuery.trim()) {
      const eq = educationQuery.toLowerCase().trim();
      if (!u.education?.toLowerCase().includes(eq)) return false;
    }

    // Lifestyle filter
    if (selectedLifestyles.length > 0) {
      const lifestyle = u.lifestyle || "";
      const matches = selectedLifestyles.some(l => lifestyle.toLowerCase().includes(l.toLowerCase()));
      if (!matches) return false;
    }

    // Family Details filter
    if (familyQuery.trim()) {
      const fq = familyQuery.toLowerCase().trim();
      if (!u.familyDetails?.toLowerCase().includes(fq)) return false;
    }

    // 7. Sabbath Observance filter
    if (selectedSabbaths.length > 0) {
      const sabbath = u.sabbathObservance || "Standard";
      if (!selectedSabbaths.includes(sabbath)) return false;
    }

    // 8. Prayer Frequency filter
    if (selectedPrayers.length > 0) {
      const prayer = u.prayerFrequency || "Daily";
      const matches = selectedPrayers.some(p => prayer.toLowerCase().includes(p.toLowerCase()));
      if (!matches) return false;
    }

    // 9. Ministry Involvement filter
    if (selectedMinistries.length > 0) {
      const ministry = u.ministryInvolvement || "None";
      if (!selectedMinistries.includes(ministry)) return false;
    }

    // 10. Interests filter
    if (selectedInterests.length > 0) {
      const candidateInterests = u.interests || [];
      const hasSharedInterest = selectedInterests.some(interest =>
        candidateInterests.some(ci => ci.toLowerCase() === interest.toLowerCase())
      );
      if (!hasSharedInterest) return false;
    }

    return true;
  });

  const approvedMatches = selectedUser ? matchDecisions.filter(
    m => m.status === "accepted" && (m.user1Id === selectedUser.uid || m.user2Id === selectedUser.uid)
  ) : [];

  const getMatchPartnerDetails = (match) => {
    const partnerId = match.user1Id === selectedUser.uid ? match.user2Id : match.user1Id;
    return users.find(u => u.uid === partnerId);
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] w-full overflow-hidden">
      
      {/* 1. Left Sidebar: Verified Profiles list */}
      <div className="w-80 flex-shrink-0 border-r border-blue-500/10 bg-white/10 dark:bg-slate-900/10 flex flex-col p-4 overflow-y-auto">
        <div className="mb-4 space-y-3 flex-shrink-0">
          <h3 className="font-display font-bold text-slate-800 dark:text-slate-200 text-sm flex items-center gap-1.5">
            <Users size={16} className="text-pink-500" />
            Verified Candidates ({filteredLeftUsers.length})
          </h3>
          
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                placeholder="Search candidates..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-blue-500/15 bg-white/40 dark:bg-slate-950/20 p-2.5 pl-9 pr-8 text-xs outline-none focus:ring-2 focus:ring-pink-500 dark:border-blue-900/30 text-slate-800 dark:text-slate-100"
              />
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                <Search size={13} />
              </div>
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <button
              onClick={() => setShowFiltersPanel(!showFiltersPanel)}
              className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-all cursor-pointer ${
                showFiltersPanel || 
                minAge || 
                maxAge || 
                selectedDenominations.length > 0 || 
                selectedLocations.length > 0 ||
                occupationQuery.trim() ||
                educationQuery.trim() ||
                selectedLifestyles.length > 0 ||
                familyQuery.trim() ||
                selectedSabbaths.length > 0 ||
                selectedPrayers.length > 0 ||
                selectedMinistries.length > 0 ||
                selectedInterests.length > 0 ||
                applyPreferences
                  ? "border-pink-500 bg-pink-500/10 text-pink-600 dark:text-pink-400"
                  : "border-blue-500/15 bg-blue-500/5 text-blue-600 dark:text-blue-400 hover:bg-blue-500/10"
              }`}
              title="Filter Candidate List"
            >
              <SlidersHorizontal size={14} />
            </button>
          </div>

          {/* Left Sidebar Expandable Advanced Filters Panel */}
          <AnimatePresence>
            {showFiltersPanel && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="glass-panel border border-blue-500/10 rounded-2xl p-4 space-y-4 bg-blue-500/5 mt-1 max-h-[420px] overflow-y-auto pr-1">
                  <div className="flex items-center justify-between border-b border-blue-500/10 pb-1.5">
                    <h4 className="text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                      Curation Filters
                    </h4>
                    <button
                      onClick={handleResetFilters}
                      className="text-[9px] text-rose-500 hover:underline font-bold"
                    >
                      Reset All
                    </button>
                  </div>

                  <div className="space-y-3.5 text-[11px]">
                    {/* Age Limits */}
                    <div className="space-y-1">
                      <span className="block text-[9px] text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider">
                        Age Boundaries
                      </span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          placeholder="Min"
                          value={minAge}
                          onChange={(e) => setMinAge(e.target.value)}
                          className="w-full rounded-lg border border-blue-500/10 bg-white/50 dark:bg-slate-900/30 p-1.5 text-center text-xs outline-none focus:ring-1 focus:ring-pink-500"
                        />
                        <span className="text-slate-400">to</span>
                        <input
                          type="number"
                          placeholder="Max"
                          value={maxAge}
                          onChange={(e) => setMaxAge(e.target.value)}
                          className="w-full rounded-lg border border-blue-500/10 bg-white/50 p-1.5 text-center text-xs outline-none focus:ring-1 focus:ring-pink-500"
                        />
                      </div>
                    </div>

                    {/* Denominations */}
                    <div className="space-y-1">
                      <span className="block text-[9px] text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider">
                        Denominations
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {DENOMINATIONS.map((denom) => {
                          const isChecked = selectedDenominations.includes(denom);
                          return (
                            <button
                              key={denom}
                              onClick={() => {
                                if (isChecked) {
                                  setSelectedDenominations(selectedDenominations.filter((d) => d !== denom));
                                } else {
                                  setSelectedDenominations([...selectedDenominations, denom]);
                                }
                              }}
                              className={`rounded-full px-2 py-0.5 text-[9px] font-semibold transition-all border ${
                                isChecked
                                  ? "bg-pink-500 text-white border-pink-500 shadow-xs"
                                  : "bg-white/50 text-slate-600 border-blue-500/10 hover:border-pink-500/30 dark:bg-slate-900/30 dark:text-slate-300"
                              }`}
                            >
                              {denom}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Locations */}
                    <div className="space-y-1">
                      <span className="block text-[9px] text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider">
                        Locations
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {LOCATIONS.map((loc) => {
                          const isChecked = selectedLocations.includes(loc);
                          return (
                            <button
                              key={loc}
                              onClick={() => {
                                if (isChecked) {
                                  setSelectedLocations(selectedLocations.filter((l) => l !== loc));
                                } else {
                                  setSelectedLocations([...selectedLocations, loc]);
                                }
                              }}
                              className={`rounded-full px-2 py-0.5 text-[9px] font-semibold transition-all border ${
                                isChecked
                                  ? "bg-pink-500 text-white border-pink-500 shadow-xs"
                                  : "bg-white/50 text-slate-600 border-blue-500/10 hover:border-pink-500/30 dark:bg-slate-900/30 dark:text-slate-300"
                              }`}
                            >
                              {loc}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Occupation / Profession */}
                    <div className="space-y-1">
                      <span className="block text-[9px] text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider">
                        Occupation / Profession
                      </span>
                      <input
                        type="text"
                        placeholder="e.g. Software Engineer"
                        value={occupationQuery}
                        onChange={(e) => setOccupationQuery(e.target.value)}
                        className="w-full rounded-lg border border-blue-500/10 bg-white/50 dark:bg-slate-900/30 p-1.5 text-xs outline-none focus:ring-1 focus:ring-pink-500"
                      />
                    </div>

                    {/* Education */}
                    <div className="space-y-1">
                      <span className="block text-[9px] text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider">
                        Education
                      </span>
                      <input
                        type="text"
                        placeholder="e.g. MBA"
                        value={educationQuery}
                        onChange={(e) => setEducationQuery(e.target.value)}
                        className="w-full rounded-lg border border-blue-500/10 bg-white/50 dark:bg-slate-900/30 p-1.5 text-xs outline-none focus:ring-1 focus:ring-pink-500"
                      />
                    </div>

                    {/* Lifestyle */}
                    <div className="space-y-1">
                      <span className="block text-[9px] text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider">
                        Lifestyle
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {LIFESTYLES.map((lifestyle) => {
                          const isChecked = selectedLifestyles.includes(lifestyle);
                          return (
                            <button
                              key={lifestyle}
                              onClick={() => {
                                if (isChecked) {
                                  setSelectedLifestyles(selectedLifestyles.filter((l) => l !== lifestyle));
                                } else {
                                  setSelectedLifestyles([...selectedLifestyles, lifestyle]);
                                }
                              }}
                              className={`rounded-full px-2 py-0.5 text-[9px] font-semibold transition-all border ${
                                isChecked
                                  ? "bg-pink-500 text-white border-pink-500 shadow-xs animate-none"
                                  : "bg-white/50 text-slate-600 border-blue-500/10 hover:border-pink-500/30 dark:bg-slate-900/30 dark:text-slate-300"
                              }`}
                            >
                              {lifestyle}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Family Details */}
                    <div className="space-y-1">
                      <span className="block text-[9px] text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider">
                        Family Details / Keywords
                      </span>
                      <input
                        type="text"
                        placeholder="e.g. retired, teacher, brother"
                        value={familyQuery}
                        onChange={(e) => setFamilyQuery(e.target.value)}
                        className="w-full rounded-lg border border-blue-500/10 bg-white/50 dark:bg-slate-900/30 p-1.5 text-xs outline-none focus:ring-1 focus:ring-pink-500"
                      />
                    </div>

                    {/* Sabbath Observance */}
                    <div className="space-y-1">
                      <span className="block text-[9px] text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider">
                        Sabbath Observance
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {SABBATHS.map((sabbath) => {
                          const isChecked = selectedSabbaths.includes(sabbath);
                          return (
                            <button
                              key={sabbath}
                              onClick={() => {
                                if (isChecked) {
                                  setSelectedSabbaths(selectedSabbaths.filter((s) => s !== sabbath));
                                } else {
                                  setSelectedSabbaths([...selectedSabbaths, sabbath]);
                                }
                              }}
                              className={`rounded-full px-2 py-0.5 text-[9px] font-semibold transition-all border ${
                                isChecked
                                  ? "bg-pink-500 text-white border-pink-500 shadow-xs"
                                  : "bg-white/50 text-slate-600 border-blue-500/10 hover:border-pink-500/30 dark:bg-slate-900/30 dark:text-slate-300"
                              }`}
                            >
                              {sabbath}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Prayer Frequency */}
                    <div className="space-y-1">
                      <span className="block text-[9px] text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider">
                        Prayer Frequency
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {PRAYERS.map((prayer) => {
                          const isChecked = selectedPrayers.includes(prayer);
                          return (
                            <button
                              key={prayer}
                              onClick={() => {
                                if (isChecked) {
                                  setSelectedPrayers(selectedPrayers.filter((p) => p !== prayer));
                                } else {
                                  setSelectedPrayers([...selectedPrayers, prayer]);
                                }
                              }}
                              className={`rounded-full px-2 py-0.5 text-[9px] font-semibold transition-all border ${
                                isChecked
                                  ? "bg-pink-500 text-white border-pink-500 shadow-xs"
                                  : "bg-white/50 text-slate-600 border-blue-500/10 hover:border-pink-500/30 dark:bg-slate-900/30 dark:text-slate-300"
                              }`}
                            >
                              {prayer}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Ministry Involvement */}
                    <div className="space-y-1">
                      <span className="block text-[9px] text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider">
                        Ministry Involvement
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {MINISTRIES.map((m) => {
                          const isChecked = selectedMinistries.includes(m);
                          return (
                            <button
                              key={m}
                              onClick={() => {
                                if (isChecked) {
                                  setSelectedMinistries(selectedMinistries.filter((item) => item !== m));
                                } else {
                                  setSelectedMinistries([...selectedMinistries, m]);
                                }
                              }}
                              className={`rounded-full px-2 py-0.5 text-[9px] font-semibold transition-all border ${
                                isChecked
                                  ? "bg-pink-500 text-white border-pink-500 shadow-xs"
                                  : "bg-white/50 text-slate-600 border-blue-500/10 hover:border-pink-500/30 dark:bg-slate-900/30 dark:text-slate-300"
                              }`}
                            >
                              {m}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Interests & Hobbies */}
                    <div className="space-y-1">
                      <span className="block text-[9px] text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider">
                        Interests & Hobbies
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {INTERESTS.map((interest) => {
                          const isChecked = selectedInterests.includes(interest);
                          return (
                            <button
                              key={interest}
                              onClick={() => {
                                if (isChecked) {
                                  setSelectedInterests(selectedInterests.filter((i) => i !== interest));
                                } else {
                                  setSelectedInterests([...selectedInterests, interest]);
                                }
                              }}
                              className={`rounded-full px-2 py-0.5 text-[9px] font-semibold transition-all border ${
                                isChecked
                                  ? "bg-pink-500 text-white border-pink-500 shadow-xs"
                                  : "bg-white/50 text-slate-600 border-blue-500/10 hover:border-pink-500/30 dark:bg-slate-900/30 dark:text-slate-300"
                              }`}
                            >
                              {interest}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Match Options */}
                    <div className="space-y-1 pt-1 border-t border-blue-500/10">
                      <span className="block text-[9px] text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider">
                        Match Options
                      </span>
                      <label className="flex items-center gap-2 cursor-pointer bg-white/50 dark:bg-slate-900/30 p-2 rounded-xl border border-blue-500/10 hover:border-pink-500/30 transition-all">
                        <input
                          type="checkbox"
                          checked={applyPreferences}
                          onChange={(e) => setApplyPreferences(e.target.checked)}
                          className="rounded text-pink-500 focus:ring-pink-500 h-3.5 w-3.5"
                        />
                        <div className="flex flex-col text-[10px]">
                          <span className="font-bold text-slate-700 dark:text-slate-300">
                            Apply Preferences
                          </span>
                          <span className="text-[8px] text-slate-400">
                            Filter suggestions by profile preferences
                          </span>
                        </div>
                      </label>
                    </div>

                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-44 w-full animate-pulse rounded-[24px] bg-slate-200/50 dark:bg-slate-800/40"></div>
            ))}
          </div>
        ) : filteredLeftUsers.length === 0 ? (
          <div className="text-center py-10 text-xs text-slate-400">
            No candidates match your filters.
          </div>
        ) : (
          <div className="space-y-4">
            <AnimatePresence mode="popLayout">
              {filteredLeftUsers.map((u) => (
                <MatchCard
                  key={u.uid}
                  user={u}
                  isSelected={selectedUser?.uid === u.uid}
                  onClick={() => {
                    setSelectedUser(u);
                    setIsFullScreenOpen(true);
                  }}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* 2. Right Side: Workspace */}
      <div className="flex-1 flex flex-col overflow-y-auto p-6 space-y-6">
        {selectedUser ? (
          <>
            {/* Selected User Details Panel */}
            <div className="glass-panel overflow-hidden rounded-[32px] border border-white/20 shadow-lg flex flex-col lg:flex-row min-h-[350px]">
              {/* Photo Column */}
              <div className="relative h-64 lg:h-auto lg:w-72 flex-shrink-0">
                <img
                  src={selectedUser.profilePhoto}
                  alt={selectedUser.fullName}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent"></div>
                <div className="absolute bottom-4 left-4 text-white">
                  <h3 className="font-display text-xl font-bold">{selectedUser.fullName}</h3>
                  <p className="text-xs text-pink-200">{selectedUser.age} • {selectedUser.gender} • {selectedUser.denomination}</p>
                </div>
              </div>

              {/* Data Specifications Grid */}
              <div className="flex-1 p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  
                  {/* Career */}
                  <div className="flex items-start gap-2 bg-blue-500/5 p-3 rounded-xl border border-blue-500/10">
                    <Briefcase size={16} className="text-pink-500 flex-shrink-0 mt-0.5" />
                    <div>
                      <span className="block text-[10px] text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider">Occupation</span>
                      <span className="font-bold text-slate-700 dark:text-slate-200">{selectedUser.profession}</span>
                    </div>
                  </div>

                  {/* Education */}
                  <div className="flex items-start gap-2 bg-blue-500/5 p-3 rounded-xl border border-blue-500/10">
                    <GraduationCap size={16} className="text-pink-500 flex-shrink-0 mt-0.5" />
                    <div>
                      <span className="block text-[10px] text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider">Education</span>
                      <span className="font-bold text-slate-700 dark:text-slate-200">{selectedUser.education}</span>
                    </div>
                  </div>

                  {/* Location */}
                  <div className="flex items-start gap-2 bg-blue-500/5 p-3 rounded-xl border border-blue-500/10">
                    <MapPin size={16} className="text-pink-500 flex-shrink-0 mt-0.5" />
                    <div>
                      <span className="block text-[10px] text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider">Location</span>
                      <span className="font-bold text-slate-700 dark:text-slate-200">{selectedUser.location}</span>
                    </div>
                  </div>

                  {/* Lifestyle */}
                  <div className="flex items-start gap-2 bg-blue-500/5 p-3 rounded-xl border border-blue-500/10">
                    <Compass size={16} className="text-pink-500 flex-shrink-0 mt-0.5" />
                    <div>
                      <span className="block text-[10px] text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider">Lifestyle</span>
                      <span className="font-bold text-slate-700 dark:text-slate-200">{selectedUser.lifestyle || "Vegetarian"}</span>
                    </div>
                  </div>
                </div>

                {/* Christian Faith Profile */}
                <div className="space-y-2 rounded-2xl border border-pink-500/20 bg-pink-500/5 p-4 text-xs">
                  <span className="text-[10px] text-pink-600 dark:text-pink-400 font-extrabold uppercase tracking-wider flex items-center gap-1">
                    <Heart size={12} className="fill-current text-pink-500" /> Christian Faith Profile
                  </span>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-2">
                    <div>
                      <span className="block text-[9px] text-pink-600 dark:text-pink-400 font-bold uppercase tracking-wider">Denomination</span>
                      <span className="font-bold text-slate-700 dark:text-slate-200">{selectedUser.denomination}</span>
                    </div>
                    <div>
                      <span className="block text-[9px] text-pink-600 dark:text-pink-400 font-bold uppercase tracking-wider">Sabbath Observance</span>
                      <span className="font-bold text-slate-700 dark:text-slate-200">{selectedUser.sabbathObservance || "Standard"}</span>
                    </div>
                    <div>
                      <span className="block text-[9px] text-pink-600 dark:text-pink-400 font-bold uppercase tracking-wider">Prayer Frequency</span>
                      <span className="font-bold text-slate-700 dark:text-slate-200">{selectedUser.prayerFrequency || "Daily"}</span>
                    </div>
                    <div>
                      <span className="block text-[9px] text-pink-600 dark:text-pink-400 font-bold uppercase tracking-wider">Ministry Involvement</span>
                      <span className="font-bold text-slate-700 dark:text-slate-200">{selectedUser.ministryInvolvement || "Regular Attendee"}</span>
                    </div>
                  </div>
                </div>

                {/* Family Details */}
                <div className="space-y-1 text-xs">
                  <span className="text-[10px] text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider">Family Details</span>
                  <p className="bg-slate-500/5 p-3 rounded-xl text-slate-600 dark:text-slate-300">
                    {selectedUser.familyDetails || "Father is in business, mother is a teacher. 1 younger sibling."}
                  </p>
                </div>

                {/* Interests */}
                <div className="space-y-1.5 text-xs">
                  <span className="text-[10px] text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider">Interests & Hobbies</span>
                  <div className="flex flex-wrap gap-1.5">
                    {(selectedUser.interests || ["Music", "Reading", "Hiking"]).map((interest) => (
                      <span key={interest} className="rounded-full bg-pink-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-pink-600 dark:bg-pink-400/15 dark:text-pink-400">
                        {interest}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Partner Preferences */}
                {(() => {
                  const prefs = getUserPreferences(selectedUser);
                  return (
                    <div className="space-y-1 text-xs">
                      <span className="text-[10px] text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider">Partner Preferences</span>
                      <div className="rounded-xl border border-blue-500/10 bg-blue-500/5 p-3 flex flex-wrap gap-x-4 gap-y-2 text-slate-600 dark:text-slate-300 font-medium">
                        <span>Age: {prefs.minAge || 18} - {prefs.maxAge || 100} yrs</span>
                        <span>Height: {prefs.minHeight || "Any"} - {prefs.maxHeight || "Any"}</span>
                        <span>Faith Level: {prefs.faithLevel || "Any"}</span>
                        <span>Education: {prefs.education || "Any"}</span>
                        <span>Kids: {prefs.childrenPreference || "Any"}</span>
                        <span>Marital: {prefs.acceptableMaritalStatus && prefs.acceptableMaritalStatus.length > 0 ? prefs.acceptableMaritalStatus.join(", ") : "Any"}</span>
                        <span>Denominations: {prefs.denominations && prefs.denominations.length > 0 ? prefs.denominations.join(", ") : "Any"}</span>
                        <span>Preferred Cities: {prefs.locations && prefs.locations.length > 0 ? prefs.locations.join(", ") : "Any"}</span>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Incoming Call Banner */}
            {incomingCall && !activeGMeetCall && (
              <div className="rounded-3xl border border-emerald-500/20 bg-emerald-500/10 p-5 text-slate-950 dark:text-slate-100 shadow-xl">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-emerald-500 font-bold">Incoming GMeet</p>
                    <h3 className="text-lg font-bold">Incoming video call from {getMatchPartnerDetails(incomingCall)?.fullName || "your match"}</h3>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300">Accept to join the WebRTC session and begin audio/video streaming with the matched participant.</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleAcceptGMeet(incomingCall)}
                      className="rounded-2xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 shadow hover:bg-emerald-600"
                    >
                      Accept Call
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeclineGMeet(incomingCall)}
                      className="rounded-2xl bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow hover:bg-slate-800"
                    >
                      Decline
                    </button>
                  </div>
                </div>
              </div>
            )}
            {/* Approved Matches & Video Call Desk */}
            <div className="glass-panel rounded-[32px] border border-white/20 p-6 shadow-lg space-y-4">
              <div className="flex items-center justify-between border-b border-blue-500/10 pb-3">
                <div>
                  <h3 className="font-display font-bold text-slate-800 dark:text-slate-200 text-base flex items-center gap-1.5">
                    <Video size={18} className="text-pink-500" />
                    Approved Matches & GMeet Video Desk
                  </h3>
                  <p className="text-[10px] text-slate-400">Manage approved candidates, coordinate Google Meet video calls, and record participant feedback.</p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-pink-500/10 text-pink-600 dark:bg-pink-400/10 dark:text-pink-400">
                  <Video size={16} />
                </div>
              </div>

              {approvedMatches.length < 2 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-2">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500">
                    <VideoOff size={20} />
                  </div>
                  <h4 className="font-display text-sm font-bold text-slate-700 dark:text-slate-350">Video Call Desk Locked</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                    Video call privileges require at least **2 approved match recommendations** for this candidate. Currently approved: <span className="font-bold text-pink-500">{approvedMatches.length}/2</span>.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Privilege unlocked banner */}
                  <div className="rounded-2xl bg-gradient-to-r from-emerald-500/10 to-teal-500/10 border border-emerald-500/20 p-4 flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs">
                      🎉
                    </span>
                    <div className="text-xs">
                      <p className="font-bold text-emerald-700 dark:text-emerald-400">Google Meet Video Calls Unlocked</p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">This candidate has approved {approvedMatches.length} matches and is eligible for video session coordination.</p>
                    </div>
                  </div>

                  {/* Grid of approved partners */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {approvedMatches.map((match) => {
                      const partner = getMatchPartnerDetails(match);
                      if (!partner) return null;
                                      const hasFeedback = !!match.feedback;
                      const scores = match.feedback?.scores;
                      const averageScore = scores ? ((scores.spiritual + scores.communication + scores.lifeGoals) / 3).toFixed(1) : null;
                      
                      const isSupportRequested = match.adminAssistanceStatus === 'active';
                      const isSupportScheduled = match.adminAssistanceStatus === 'scheduled';
                      const isSupportActive = match.adminAssistanceStatus === 'joined';

                      const formatDateTime = (dtStr) => {
                        if (!dtStr) return "";
                        try {
                          const d = new Date(dtStr);
                          return d.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
                        } catch (e) {
                          return dtStr;
                        }
                      };

                      return (
                        <div key={match.id || partner.uid} className={`glass-card rounded-2xl border p-4 flex flex-col gap-3 transition-all ${
                          isSupportRequested ? "border-rose-500/50 bg-rose-500/5 dark:bg-rose-500/5" : "border-white/10"
                        }`}>
                          <div className="flex items-center justify-between gap-3 w-full">
                            <div className="flex items-center gap-3">
                              <img
                                src={partner.profilePhoto}
                                alt={partner.fullName}
                                className="h-12 w-12 rounded-xl object-cover border border-white/20 flex-shrink-0"
                              />
                              <div className="text-xs">
                                <h4 className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                                  {partner.fullName}
                                  {isSupportRequested && (
                                    <span className="rounded bg-rose-500 px-1.5 py-0.5 text-[8px] font-extrabold text-white uppercase tracking-wider animate-pulse">
                                      🚨 HELP REQ
                                    </span>
                                  )}
                                  {isSupportScheduled && (
                                    <span className="rounded bg-amber-500 px-1.5 py-0.5 text-[8px] font-extrabold text-slate-955 uppercase tracking-wider">
                                      📅 SCHEDULED
                                    </span>
                                  )}
                                  {isSupportActive && (
                                    <span className="rounded bg-emerald-500 px-1.5 py-0.5 text-[8px] font-extrabold text-slate-950 uppercase tracking-wider animate-pulse">
                                      🟢 ACTIVE
                                    </span>
                                  )}
                                </h4>
                                <p className="text-[10px] text-slate-500 dark:text-slate-405">{partner.denomination} • {partner.location}</p>
                                
                                {/* Status text */}
                                {hasFeedback ? (
                                  <div className="mt-1.5 flex flex-wrap gap-1 items-center">
                                    <span className="rounded-md bg-blue-500/10 border border-blue-500/20 px-1.5 py-0.5 text-[8px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                                      Call Done
                                    </span>
                                    <span className="rounded-md bg-pink-500/10 border border-pink-500/20 px-1.5 py-0.5 text-[8px] font-bold text-pink-600 dark:text-pink-400 flex items-center gap-0.5">
                                      <Star size={8} className="fill-current text-pink-500" /> {averageScore}/5.0
                                    </span>
                                    {match.feedback.action === "schedule" && (
                                      <span className="rounded-md bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 text-[8px] font-bold text-emerald-655 dark:text-emerald-400 flex items-center gap-0.5">
                                        <CalendarRange size={8} /> Next: {match.feedback.nextCallDate}
                                      </span>
                                    )}
                                  </div>
                                ) : isSupportScheduled ? (
                                  <span className="mt-1.5 rounded-md bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 text-[8px] font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                                    <CalendarRange size={9} /> Scheduled: {formatDateTime(match.scheduledCallTime)}
                                  </span>
                                ) : (
                                  <span className="mt-1 block text-[10px] text-amber-500 font-semibold uppercase tracking-wider">
                                    Awaiting call
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-col gap-2">
                              {isSupportScheduled || isSupportActive ? (
                                <motion.button
                                  whileHover={{ scale: 1.05 }}
                                  whileTap={{ scale: 0.95 }}
                                  onClick={async () => {
                                    await DatabaseService.joinAdminAssistance(match.user1Id, match.user2Id);
                                    setActiveGMeetCall({
                                      ...match,
                                      adminAssistanceStatus: 'joined'
                                    });
                                  }}
                                  className="rounded-xl px-3.5 py-2.5 text-xs font-extrabold shadow-md cursor-pointer flex items-center gap-1.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-slate-950 font-bold"
                                >
                                  <Video size={13} />
                                  <span>{isSupportActive ? "Join Call Desk" : "Start Scheduled Call"}</span>
                                </motion.button>
                              ) : isSupportRequested ? (
                                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider py-2">
                                  Use Form below to schedule
                                </span>
                              ) : (
                                <motion.button
                                  whileHover={{ scale: 1.03 }}
                                  whileTap={{ scale: 0.97 }}
                                  onClick={() => handleStartGMeet(match)}
                                  className={`rounded-xl px-3 py-2 text-xs font-bold shadow-sm cursor-pointer flex items-center gap-1.5 ${
                                    hasFeedback 
                                      ? "bg-slate-500/10 hover:bg-slate-500/15 text-slate-600 dark:text-slate-355"
                                      : "bg-gradient-to-r from-pink-500 to-blue-600 text-white font-bold"
                                  }`}
                                >
                                  <Video size={13} />
                                  <span>{hasFeedback ? "Call Again" : "Start Call"}</span>
                                </motion.button>
                              )}
                            </div>
                          </div>

                          {/* Scheduling Input Form for Requested Calls */}
                          {isSupportRequested && (
                            <div className="mt-2 p-3 rounded-xl bg-slate-950/40 border border-white/5 space-y-2 w-full animate-fade-in">
                              <div className="flex justify-between items-center text-[9px] text-slate-400 font-bold uppercase tracking-wider">
                                <span>Schedule support facilitation slot</span>
                                <span className="text-rose-405 animate-pulse font-bold">Action Required</span>
                              </div>
                              <div className="flex gap-2">
                                <input
                                  type="datetime-local"
                                  required
                                  value={scheduleInputs[match.id] || ""}
                                  onChange={(e) => setScheduleInputs(prev => ({ ...prev, [match.id]: e.target.value }))}
                                  className="flex-1 bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-white outline-none focus:ring-1 focus:ring-emerald-500"
                                />
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const time = scheduleInputs[match.id];
                                    if (!time) {
                                      addToast("Please select a valid date & time.", "error");
                                      return;
                                    }
                                    await DatabaseService.scheduleAdminAssistance(match.user1Id, match.user2Id, time);
                                    addToast("Support call scheduled successfully!", "success");
                                  }}
                                  className="rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold px-4 py-2 text-[10px] uppercase tracking-wider flex items-center justify-center cursor-pointer shadow-md transition-colors"
                                >
                                  Schedule
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Suggested Matches Section */}
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-blue-500/10 pb-2">
                <div>
                  <h3 className="font-display font-bold text-slate-800 dark:text-slate-200 text-base flex items-center gap-1.5">
                    <Sparkles size={16} className="text-blue-500" />
                    AI Match Suggestions for {selectedUser.fullName}
                  </h3>
                  <p className="text-[10px] text-slate-400">Dynamically generated recommendations sorted by match rating.</p>
                </div>
                
                {suggestions.length > 0 && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleAcceptAllMatches}
                      className="rounded-xl bg-gradient-to-r from-pink-500 to-blue-600 hover:from-pink-600 hover:to-blue-700 text-white px-3.5 py-2 text-xs font-bold shadow-md flex items-center gap-1"
                    >
                      <Check size={14} />
                      <span>Accept All Matches</span>
                    </button>
                  </div>
                )}
              </div>

              {/* ── Requirement Matches (Mutual) ── */}
              {strictMatches.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-500 text-white">
                        <Check size={13} className="stroke-[3]" />
                      </div>
                      <div>
                        <h4 className="font-display font-bold text-slate-800 dark:text-slate-100 text-sm">
                          Suggested Matches — Meets Requirements
                        </h4>
                        <p className="text-[10px] text-slate-400">
                          {strictMatches.length} profile{strictMatches.length > 1 ? "s" : ""} that mutually satisfy {selectedUser.fullName}'s stated preferences
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={async () => {
                        const promises = strictMatches.map((s) =>
                          DatabaseService.acceptMatch(selectedUser.uid, s.uid)
                        );
                        await Promise.all(promises);
                        addToast(`Batch approved ${strictMatches.length} requirement matches!`, "success");
                      }}
                      className="rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 px-3 py-1.5 text-[10px] font-bold shadow-sm flex items-center gap-1"
                    >
                      <Check size={12} />
                      Approve All
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <AnimatePresence mode="popLayout">
                      {strictMatches.map((item, idx) => (
                        <motion.div
                          key={item.uid}
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0, transition: { delay: idx * 0.04 } }}
                          exit={{ opacity: 0, scale: 0.9 }}
                          whileHover={{ scale: 1.02, y: -4 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => setInspectedUser(item)}
                          className="relative rounded-3xl border-2 border-emerald-500/40 bg-gradient-to-b from-emerald-500/5 to-transparent overflow-hidden shadow-lg flex flex-col cursor-pointer backdrop-blur-sm transition-all duration-200 hover:border-emerald-500/70 hover:shadow-emerald-500/10"
                        >
                          {/* Mutual Match Banner */}
                          <div className="absolute top-0 inset-x-0 z-10 bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-[9px] font-bold uppercase tracking-widest py-1 text-center flex items-center justify-center gap-1">
                            <Check size={9} className="stroke-[3]" />
                            Meets All Requirements
                          </div>

                          {/* Photo */}
                          <div className="relative h-40 w-full mt-5">
                            <img
                              src={item.profilePhoto}
                              alt={item.fullName}
                              className="h-full w-full object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 to-transparent" />
                            <div className="absolute bottom-2.5 left-2.5">
                              <CompatibilityBadge score={item.compatibilityScore} />
                            </div>
                            <div className="absolute bottom-2.5 right-2.5">
                              <span className="rounded-full bg-pink-500/20 border border-pink-500/30 px-2 py-0.5 text-[9px] font-bold text-pink-400 uppercase">
                                {item.denomination}
                              </span>
                            </div>
                          </div>

                          {/* Info */}
                          <div className="p-4 flex-1 flex flex-col gap-3">
                            <div className="space-y-1">
                              <h4 className="font-display font-bold text-slate-800 dark:text-slate-100 text-sm">
                                {item.fullName}, {item.age}
                              </h4>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold uppercase">
                                {item.location} • {item.profession}
                              </p>
                              {/* Shared interests highlight */}
                              {(() => {
                                const prefs = getUserPreferences(selectedUser);
                                return prefs.interests?.length > 0 && (
                                  <div className="flex flex-wrap gap-1 mt-1">
                                    {item.interests?.filter(i =>
                                      prefs.interests.some(pi => pi.toLowerCase() === i.toLowerCase())
                                    ).map(i => (
                                      <span key={i} className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[9px] font-semibold text-emerald-600 dark:text-emerald-400">
                                        {i}
                                      </span>
                                    ))}
                                  </div>
                                );
                              })()}
                            </div>

                            {/* Actions */}
                            <div className="flex gap-1.5 mt-auto">
                              <motion.button
                                whileTap={{ scale: 0.96 }}
                                onClick={(e) => { e.stopPropagation(); handleMatchAction(item.uid, "accepted"); }}
                                className="flex-1 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 hover:from-emerald-500 hover:to-teal-600 text-slate-950 py-2 text-[10px] font-bold shadow-sm cursor-pointer"
                              >
                                Accept Match
                              </motion.button>
                              <motion.button
                                whileTap={{ scale: 0.96 }}
                                onClick={(e) => { e.stopPropagation(); handleMatchAction(item.uid, "rejected"); }}
                                className="flex-1 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-500 hover:bg-rose-500/20 py-2 text-[10px] font-bold cursor-pointer"
                              >
                                Reject
                              </motion.button>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                </div>
              )}

              {/* ── All Suggestions (horizontal scroll) ── */}
              {suggestions.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-display text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Shuffle size={13} className="text-blue-400" />
                    All Candidates ({suggestions.length})
                    {strictMatches.length > 0 && (
                      <span className="text-[10px] font-normal text-slate-400 ml-1">· green badge = meets requirements</span>
                    )}
                  </h4>
                  <div className="horizontal-scroll">
                    <AnimatePresence mode="popLayout">
                      {suggestions.map((item) => {
                        const isReqMatch = strictMatches.some(s => s.uid === item.uid);
                        return (
                          <motion.div
                            key={item.uid}
                            initial={{ opacity: 0, scale: 0.9, y: 10 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            whileHover={{ 
                              scale: 1.03, 
                              y: -6,
                            }}
                            whileTap={{ scale: 0.97 }}
                            transition={{ type: "spring", stiffness: 350, damping: 25 }}
                            onClick={() => setInspectedUser(item)}
                            className={`glass-panel flex-shrink-0 w-64 rounded-3xl overflow-hidden shadow-md flex flex-col justify-between cursor-pointer transition-all duration-200 ${
                              isReqMatch
                                ? "border-2 border-emerald-500/50 hover:border-emerald-500"
                                : "border border-white/20 hover:border-blue-500/40"
                            }`}
                          >
                            {/* Photo & Badge */}
                            <div className="relative h-36 w-full">
                              <img
                                src={item.profilePhoto}
                                alt={item.fullName}
                                className="h-full w-full object-cover"
                              />
                              <div className="absolute bottom-2.5 left-2.5">
                                <CompatibilityBadge score={item.compatibilityScore} />
                              </div>
                              {/* Req-match badge */}
                              {isReqMatch && (
                                <div className="absolute top-2 right-2 flex items-center gap-0.5 rounded-full bg-emerald-500 text-white px-2 py-0.5 text-[8px] font-bold shadow">
                                  <Check size={8} className="stroke-[3]" />
                                  Req. Match
                                </div>
                              )}
                            </div>

                            {/* Info */}
                            <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                              <div className="space-y-1">
                                <h4 className="font-display font-bold text-slate-800 dark:text-slate-100 text-xs md:text-sm">
                                  {item.fullName}, {item.age}
                                </h4>
                                <p className="text-[10px] text-slate-400 font-semibold uppercase">{item.denomination} • {item.location}</p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-1">
                                  {item.profession}
                                </p>
                                {(() => {
                                  const prefs = getUserPreferences(item);
                                  return (prefs.minAge || prefs.maxAge) && (
                                    <p className="text-[10px] text-pink-600 dark:text-pink-400 font-semibold mt-1">
                                      Prefers: {prefs.minAge || 18} - {prefs.maxAge || 100} yrs
                                    </p>
                                  );
                                })()}
                              </div>

                              {/* Action buttons */}
                              <div className="flex gap-1.5 pt-1">
                                <motion.button
                                  whileHover={{ scale: 1.03, y: -0.5 }}
                                  whileTap={{ scale: 0.97 }}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleMatchAction(item.uid, "accepted");
                                  }}
                                  className="flex-1 rounded-lg bg-gradient-to-r from-emerald-400 to-teal-500 hover:from-emerald-500 hover:to-teal-600 text-slate-950 py-1.5 text-[10px] font-bold shadow-xs cursor-pointer"
                                >
                                  Accept Match
                                </motion.button>
                                <motion.button
                                  whileHover={{ scale: 1.03, y: -0.5 }}
                                  whileTap={{ scale: 0.97 }}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleMatchAction(item.uid, "rejected");
                                  }}
                                  className="flex-1 rounded-lg bg-gradient-to-r from-rose-500 to-pink-650 hover:from-rose-600 hover:to-pink-700 text-white py-1.5 text-[10px] font-bold shadow-xs cursor-pointer"
                                >
                                  Reject Match
                                </motion.button>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                </div>
              )}

              {suggestions.length === 0 && (
                <div className="glass-panel text-center py-12 rounded-2xl border border-white/10">
                  <p className="text-xs text-slate-400">No suggestions available matching your active search & filter options.</p>
                  {(searchQuery || minAge || maxAge || selectedDenominations.length > 0) && (
                    <button
                      onClick={handleResetFilters}
                      className="mt-3 text-xs text-pink-500 hover:text-pink-600 font-bold underline cursor-pointer"
                    >
                      Clear search & filters to view all suggestions
                    </button>
                  )}
                </div>
              )}
            </div>

          </>
        ) : (
          <div className="text-center py-20 text-slate-400">
            No user selected. Please select a user from the left pane.
          </div>
        )}
      </div>

      {/* Full-Screen Matchmaking Workspace Modal */}
      <AnimatePresence>
        {isFullScreenOpen && selectedUser && (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="fixed inset-0 z-50 flex flex-col bg-slate-900 text-slate-100 backdrop-blur-lg"
          >
            {/* Overlay Header */}
            <div className="flex items-center justify-between border-b border-blue-500/20 px-8 py-4 bg-slate-950/40">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-pink-500 to-blue-600 text-white shadow-md">
                  <Heart className="h-5 w-5 fill-current" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                    Focused Curation Hub <span className="text-xs font-semibold rounded-full bg-pink-500/20 border border-pink-500/30 px-2.5 py-0.5 text-pink-400">Strict Matchmaker Mode</span>
                  </h2>
                  <p className="text-[10px] text-slate-400">Curation session for {selectedUser.fullName} (UID: <span className="font-mono text-pink-500 font-bold">{selectedUser.uid}</span>)</p>
                </div>
              </div>
              
              <motion.button
                whileHover={{ scale: 1.03, x: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setIsFullScreenOpen(false)}
                className="rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-4 py-2 text-xs font-bold text-slate-300 hover:text-white transition-all cursor-pointer flex items-center gap-1.5"
              >
                <ArrowLeft size={14} className="text-pink-500" />
                <span>Back to Curation List</span>
              </motion.button>
            </div>

            {/* Split Workspace Panels */}
            <div className="flex-1 flex overflow-hidden">
              
              {/* Left Column: User Full Details & Inputs (40% width) */}
              <div className="w-[40%] border-r border-blue-500/20 bg-slate-950/20 overflow-y-auto p-8 space-y-6">
                
                {/* Profile card header */}
                <div className="flex items-start gap-4">
                  <img
                    src={selectedUser.profilePhoto}
                    alt={selectedUser.fullName}
                    className="h-24 w-24 rounded-2xl object-cover border-2 border-pink-500/30 shadow-lg"
                  />
                  <div className="space-y-1">
                    <span className="rounded-full bg-pink-500/20 border border-pink-500/30 px-2.5 py-0.5 text-[10px] font-bold text-pink-400 uppercase tracking-wider">
                      {selectedUser.denomination}
                    </span>
                    <h3 className="font-display text-2xl font-extrabold text-white mt-1.5">{selectedUser.fullName}</h3>
                    <p className="text-xs text-blue-400">{selectedUser.age} yrs • {selectedUser.gender} • {selectedUser.location}</p>
                  </div>
                </div>

                <div className="space-y-1 text-xs">
                  <span className="block text-[10px] text-blue-400 font-bold uppercase tracking-wider">Biography</span>
                  <p className="bg-slate-900/60 p-4 rounded-2xl border border-white/5 text-slate-300 italic">
                    "{selectedUser.bio}"
                  </p>
                </div>

                {/* Grid details */}
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div className="bg-slate-900/50 p-3 rounded-xl border border-white/5">
                    <span className="block text-[9px] text-blue-400 font-bold uppercase tracking-wider">Profession</span>
                    <span className="font-bold text-slate-200">{selectedUser.profession}</span>
                  </div>
                  <div className="bg-slate-900/50 p-3 rounded-xl border border-white/5">
                    <span className="block text-[9px] text-blue-400 font-bold uppercase tracking-wider">Education</span>
                    <span className="font-bold text-slate-200">{selectedUser.education}</span>
                  </div>
                  <div className="bg-slate-900/50 p-3 rounded-xl border border-white/5">
                    <span className="block text-[9px] text-blue-400 font-bold uppercase tracking-wider">Lifestyle</span>
                    <span className="font-bold text-slate-200">{selectedUser.lifestyle || "Vegetarian"}</span>
                  </div>
                  <div className="bg-slate-900/50 p-3 rounded-xl border border-white/5">
                    <span className="block text-[9px] text-blue-400 font-bold uppercase tracking-wider">Family Background</span>
                    <span className="font-bold text-slate-200 block truncate" title={selectedUser.familyDetails}>
                      {selectedUser.familyDetails}
                    </span>
                  </div>
                </div>

                {/* Christian Faith Profile */}
                <div className="space-y-2 rounded-2xl border border-pink-500/20 bg-pink-500/5 p-4 text-xs">
                  <span className="text-[10px] text-pink-400 font-extrabold uppercase tracking-wider flex items-center gap-1">
                    <Heart size={12} className="fill-current text-pink-500" /> Christian Faith Profile
                  </span>
                  <div className="grid grid-cols-2 gap-3 mt-2">
                    <div>
                      <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Sabbath Observance</span>
                      <span className="font-bold text-slate-200">{selectedUser.sabbathObservance || "Standard"}</span>
                    </div>
                    <div>
                      <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Prayer Frequency</span>
                      <span className="font-bold text-slate-200">{selectedUser.prayerFrequency || "Daily"}</span>
                    </div>
                    <div className="col-span-2">
                      <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Ministry Involvement</span>
                      <span className="font-bold text-slate-200">{selectedUser.ministryInvolvement || "Regular Attendee"}</span>
                    </div>
                  </div>
                </div>

                {/* Preferences Given as Input */}
                <div className="space-y-4 rounded-2xl border border-blue-500/20 bg-blue-500/5 p-4 text-xs">
                  <span className="text-[10px] text-blue-400 font-extrabold uppercase tracking-wider flex items-center gap-1">
                    <SlidersHorizontal size={12} className="text-blue-400" /> Preferences Given as Input
                  </span>
                  
                  {(() => {
                    const prefs = getUserPreferences(selectedUser);
                    return (
                      <div className="grid grid-cols-2 gap-4 mt-2">
                        <div>
                          <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Target Age Range</span>
                          <span className="font-bold text-slate-200">
                            {prefs.minAge || 18} - {prefs.maxAge || 100} yrs
                          </span>
                        </div>
                        <div>
                          <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Target Height Range</span>
                          <span className="font-bold text-slate-200">
                            {prefs.minHeight || "Any"} - {prefs.maxHeight || "Any"}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Partner Faith Level</span>
                          <span className="font-bold text-slate-200">
                            {prefs.faithLevel || "Any"}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Partner Education</span>
                          <span className="font-bold text-slate-200">
                            {prefs.education || "Any"}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Children Preference</span>
                          <span className="font-bold text-slate-200">
                            {prefs.childrenPreference || "Any"}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Acceptable Partner Marital Status</span>
                          <div className="flex flex-wrap gap-1 mt-1 text-[10px]">
                            {prefs.acceptableMaritalStatus && prefs.acceptableMaritalStatus.length > 0 ? (
                              prefs.acceptableMaritalStatus.map((status) => (
                                <span key={status} className="rounded bg-slate-800/85 border border-slate-700/50 px-1.5 py-0.5 font-semibold text-slate-300">
                                  {status}
                                </span>
                              ))
                            ) : (
                              <span className="text-slate-500">Any</span>
                            )}
                          </div>
                        </div>
                        <div className="col-span-2">
                          <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Preferred Denominations</span>
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            {prefs.denominations && prefs.denominations.length > 0 ? (
                              prefs.denominations.map((denom) => (
                                <span key={denom} className="rounded-full bg-pink-500/10 border border-pink-500/25 px-2 py-0.5 text-[9px] font-semibold text-pink-400">
                                  {denom}
                                </span>
                              ))
                            ) : (
                              <span className="text-slate-500">Any</span>
                            )}
                          </div>
                        </div>
                        <div className="col-span-2">
                          <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Preferred Locations</span>
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            {prefs.locations && prefs.locations.length > 0 ? (
                              prefs.locations.map((loc) => (
                                <span key={loc} className="rounded-full bg-blue-500/10 border border-blue-500/25 px-2 py-0.5 text-[9px] font-semibold text-blue-400">
                                  {loc}
                                </span>
                              ))
                            ) : (
                              <span className="text-slate-500">Any</span>
                            )}
                          </div>
                        </div>
                        <div className="col-span-2">
                          <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Preferred Interests</span>
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            {prefs.interests && prefs.interests.length > 0 ? (
                              prefs.interests.map((interest) => (
                                <span key={interest} className="rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 text-[9px] font-semibold text-emerald-400">
                                  {interest}
                                </span>
                              ))
                            ) : (
                              <span className="text-slate-500">Any</span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>

              </div>

              {/* Right Column: Strict Matches List & Selection Workspace (60% width) */}
              <div className="w-[60%] overflow-y-auto p-8 space-y-6 bg-slate-900/40">
                <div className="flex items-center justify-between border-b border-white/5 pb-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-white flex items-center gap-1.5">
                      <Sparkles size={18} className="text-pink-500" />
                      Proper Matches According to Preferences
                    </h3>
                    <p className="text-[10px] text-slate-400">Candidates filtered strictly with zero deviation from user preferences & interests.</p>
                  </div>
                  
                  {strictMatches.length > 0 && (
                    <button
                      onClick={async () => {
                        const promises = strictMatches.map((s) => 
                          DatabaseService.acceptMatch(selectedUser.uid, s.uid)
                        );
                        await Promise.all(promises);
                        addToast(`Batch approved ${strictMatches.length} strict matches!`, "success");
                      }}
                      className="rounded-xl bg-gradient-to-r from-pink-500 to-blue-600 hover:from-pink-600 hover:to-blue-700 text-white px-4 py-2 text-xs font-bold shadow-md flex items-center gap-1"
                    >
                      <Check size={14} />
                      <span>Approve All Matches</span>
                    </button>
                  )}
                </div>

                {strictMatches.length === 0 ? (
                  <div className="glass-panel text-center py-20 rounded-3xl border border-white/5 bg-slate-950/20">
                    <p className="text-sm text-slate-400">No candidates strictly match the user's denomination, location, age, and interests checklist.</p>
                    <p className="text-xs text-slate-500 mt-2 max-w-sm mx-auto">Try editing user preferences or seeding additional matches in the database.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {strictMatches.map((item) => (
                      <motion.div
                        key={item.uid}
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        onClick={() => setInspectedUser(item)}
                        className="glass-panel rounded-3xl border border-white/10 overflow-hidden shadow-lg flex flex-col justify-between bg-slate-950/40 cursor-pointer hover:border-pink-500/40 hover:scale-[1.01] transition-all duration-200"
                      >
                        {/* Image Header with compatibility score */}
                        <div className="relative h-44 w-full">
                          <img
                            src={item.profilePhoto}
                            alt={item.fullName}
                            className="h-full w-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 to-transparent"></div>
                          
                          <div className="absolute bottom-3.5 left-3.5">
                            <CompatibilityBadge score={item.compatibilityScore} />
                          </div>

                          <div className="absolute bottom-3.5 right-3.5 text-right">
                            <span className="rounded-full bg-pink-500/20 border border-pink-500/30 px-2.5 py-0.5 text-[9px] font-bold text-pink-400 uppercase">
                              {item.denomination}
                            </span>
                          </div>
                        </div>

                        {/* Candidate Details */}
                        <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <h4 className="font-display font-bold text-white text-base">
                                {item.fullName}, {item.age}
                              </h4>
                              <span className="text-[10px] text-slate-400 font-mono">UID: {item.uid}</span>
                            </div>
                            
                            <p className="text-xs text-slate-400 font-semibold uppercase">{item.location} • {item.profession}</p>

                            {(() => {
                              const uPrefs = getUserPreferences(item);
                              const hasAgePref = uPrefs.minAge || uPrefs.maxAge;
                              const hasLocationPref = uPrefs.locations && uPrefs.locations.length > 0;
                              if (!hasAgePref && !hasLocationPref) return null;
                              return (
                                <div className="bg-slate-900/60 p-2.5 rounded-xl border border-blue-500/10 text-[10px] text-slate-300 space-y-1">
                                  {hasAgePref && (
                                    <div className="flex justify-between items-center">
                                      <span className="text-blue-400 font-bold uppercase tracking-wider text-[8px]">Preferred Age</span>
                                      <span className="font-bold text-slate-200">{uPrefs.minAge || 18} - {uPrefs.maxAge || 100} yrs</span>
                                    </div>
                                  )}
                                  {hasLocationPref && (
                                    <div className="flex justify-between items-center">
                                      <span className="text-blue-400 font-bold uppercase tracking-wider text-[8px]">Preferred Cities</span>
                                      <span className="font-bold text-slate-200 truncate max-w-[150px]" title={uPrefs.locations.join(", ")}>{uPrefs.locations.join(", ")}</span>
                                    </div>
                                  )}
                                </div>
                              );
                            })()}
                            
                            {/* Matching interests */}
                            <div className="space-y-1 pt-1.5 border-t border-white/5">
                              <span className="block text-[8px] text-emerald-400 font-bold uppercase tracking-wider">Matching Interests</span>
                              <div className="flex flex-wrap gap-1 mt-0.5">
                                {(() => {
                                  const selPrefs = getUserPreferences(selectedUser);
                                  return item.interests?.map((interest) => {
                                    const isPref = selPrefs.interests?.some(
                                      pi => pi.toLowerCase() === interest.toLowerCase()
                                    );
                                    return (
                                      <span
                                        key={interest}
                                        className={`rounded-full px-2 py-0.5 text-[9px] font-semibold border ${
                                          isPref
                                            ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                                            : "bg-white/5 border-white/10 text-slate-400"
                                        }`}
                                      >
                                        {interest}
                                      </span>
                                    );
                                  });
                                })()}
                              </div>
                            </div>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex gap-2 pt-2">
                            <button
                              onClick={async (e) => {
                                e.stopPropagation();
                                await DatabaseService.acceptMatch(selectedUser.uid, item.uid);
                                addToast(`Match suggestions approved between ${selectedUser.fullName} and ${item.fullName}!`, "success");
                              }}
                              className="flex-1 rounded-xl bg-emerald-400 hover:bg-emerald-500 text-slate-900 py-2.5 text-xs font-bold shadow-sm cursor-pointer"
                            >
                              Accept Match
                            </button>
                            <button
                              onClick={async (e) => {
                                e.stopPropagation();
                                await DatabaseService.rejectMatch(selectedUser.uid, item.uid);
                                addToast(`Match suggestion rejected between ${selectedUser.fullName} and ${item.fullName}.`, "info");
                              }}
                              className="flex-1 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-400 hover:bg-rose-500/20 py-2.5 text-xs font-bold cursor-pointer"
                            >
                              Reject Match
                            </button>
                          </div>
                        </div>

                      </motion.div>
                    ))}
                  </div>
                )}

              </div>

            </div>

          </motion.div>
        )}
      </AnimatePresence>

      {/* Inspected User Profile Details Modal */}
      <AnimatePresence>
        {inspectedUser && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4"
            onClick={() => setInspectedUser(null)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              transition={{ type: "spring", duration: 0.4 }}
              className="relative w-full max-w-4xl rounded-[32px] border border-white/20 bg-slate-900/95 text-slate-100 shadow-2xl p-6 lg:p-8 space-y-6 overflow-y-auto max-h-[90vh]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Close/Back Button */}
              <motion.button
                whileHover={{ scale: 1.05, x: -2 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setInspectedUser(null)}
                className="absolute left-6 top-6 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-3 py-1.5 text-xs font-bold text-slate-305 hover:text-white transition-all cursor-pointer flex items-center gap-1.5"
              >
                <ArrowLeft size={14} className="text-pink-500" />
                <span>Back</span>
              </motion.button>

              {/* Grid Layout */}
              <div className="flex flex-col md:flex-row gap-6 md:gap-8 pt-8">
                {/* Photo Column */}
                <div className="w-full md:w-80 flex-shrink-0">
                  <div className="relative rounded-2xl overflow-hidden border border-white/10 shadow-lg aspect-[3/4] h-80 md:h-auto">
                    <img
                      src={inspectedUser.profilePhoto}
                      alt={inspectedUser.fullName}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 to-transparent"></div>
                    <div className="absolute bottom-4 left-4">
                      <span className="rounded-full bg-pink-500/20 border border-pink-500/30 px-2.5 py-0.5 text-[10px] font-bold text-pink-400 uppercase">
                        {inspectedUser.denomination}
                      </span>
                      <h3 className="font-display text-2xl font-extrabold text-white mt-2">{inspectedUser.fullName}</h3>
                      <p className="text-xs text-slate-300">{inspectedUser.age} yrs • {inspectedUser.gender} • {inspectedUser.location}</p>
                    </div>
                  </div>
                </div>

                {/* Details Column */}
                <div className="flex-1 space-y-5">
                  <div>
                    <h3 className="font-display text-xl font-bold text-white flex items-center gap-2">
                      Candidate Specifications <span className="text-xs font-semibold rounded-full bg-blue-500/20 border border-blue-500/30 px-2.5 py-0.5 text-blue-400">UID: {inspectedUser.uid}</span>
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">Comprehensive background check and matchmaking preferences.</p>
                  </div>

                  <div className="space-y-1 text-xs">
                    <span className="block text-[10px] text-blue-400 font-bold uppercase tracking-wider">Biography</span>
                    <p className="bg-slate-950/50 p-4 rounded-xl border border-white/5 text-slate-300 italic">
                      "{inspectedUser.bio}"
                    </p>
                  </div>

                  {/* Specification details */}
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="bg-slate-950/30 p-3 rounded-xl border border-white/5">
                      <span className="block text-[9px] text-blue-400 font-bold uppercase tracking-wider">Profession</span>
                      <span className="font-bold text-slate-200">{inspectedUser.profession}</span>
                    </div>
                    <div className="bg-slate-950/30 p-3 rounded-xl border border-white/5">
                      <span className="block text-[9px] text-blue-400 font-bold uppercase tracking-wider">Education</span>
                      <span className="font-bold text-slate-200">{inspectedUser.education}</span>
                    </div>
                    <div className="bg-slate-950/30 p-3 rounded-xl border border-white/5">
                      <span className="block text-[9px] text-blue-400 font-bold uppercase tracking-wider">Lifestyle</span>
                      <span className="font-bold text-slate-200">{inspectedUser.lifestyle || "Vegetarian"}</span>
                    </div>
                    <div className="bg-slate-950/30 p-3 rounded-xl border border-white/5">
                      <span className="block text-[9px] text-blue-400 font-bold uppercase tracking-wider">Family Background</span>
                      <span className="font-bold text-slate-200 block truncate" title={inspectedUser.familyDetails}>
                        {inspectedUser.familyDetails}
                      </span>
                    </div>
                  </div>

                  {/* Christian Faith Profile */}
                  <div className="space-y-2 rounded-xl border border-pink-500/20 bg-pink-500/5 p-4 text-xs">
                    <span className="text-[10px] text-pink-400 font-extrabold uppercase tracking-wider flex items-center gap-1">
                      <Heart size={12} className="fill-current text-pink-500" /> Christian Faith Profile
                    </span>
                    <div className="grid grid-cols-2 gap-3 mt-1">
                      <div>
                        <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Sabbath Observance</span>
                        <span className="font-bold text-slate-200">{inspectedUser.sabbathObservance || "Standard"}</span>
                      </div>
                      <div>
                        <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Prayer Frequency</span>
                        <span className="font-bold text-slate-200">{inspectedUser.prayerFrequency || "Daily"}</span>
                      </div>
                      <div className="col-span-2">
                        <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Ministry Involvement</span>
                        <span className="font-bold text-slate-200">{inspectedUser.ministryInvolvement || "Regular Attendee"}</span>
                      </div>
                    </div>
                  </div>

                  {/* Target Preferences */}
                  <div className="space-y-3 rounded-xl border border-blue-500/20 bg-blue-500/5 p-4 text-xs">
                    <span className="text-[10px] text-blue-400 font-extrabold uppercase tracking-wider flex items-center gap-1">
                      <SlidersHorizontal size={12} className="text-blue-400" /> Partner Preferences Given as Input
                    </span>
                    {(() => {
                      const prefs = getUserPreferences(inspectedUser);
                      return (
                        <div className="grid grid-cols-2 gap-3 mt-1">
                          <div>
                            <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Target Age Range</span>
                            <span className="font-bold text-slate-200">{prefs.minAge || 18} - {prefs.maxAge || 100} yrs</span>
                          </div>
                          <div>
                            <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Target Height Range</span>
                            <span className="font-bold text-slate-200">{prefs.minHeight || "Any"} - {prefs.maxHeight || "Any"}</span>
                          </div>
                          <div>
                            <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Partner Faith Level</span>
                            <span className="font-bold text-slate-200">{prefs.faithLevel || "Any"}</span>
                          </div>
                          <div>
                            <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Partner Education</span>
                            <span className="font-bold text-slate-200">{prefs.education || "Any"}</span>
                          </div>
                          <div>
                            <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Children Preference</span>
                            <span className="font-bold text-slate-200">{prefs.childrenPreference || "Any"}</span>
                          </div>
                          <div>
                            <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Acceptable Partner Marital Status</span>
                            <div className="flex flex-wrap gap-1 mt-1 text-[10px]">
                              {prefs.acceptableMaritalStatus && prefs.acceptableMaritalStatus.length > 0 ? (
                                prefs.acceptableMaritalStatus.map((status) => (
                                  <span key={status} className="rounded bg-slate-800/85 border border-slate-700/50 px-1.5 py-0.5 font-semibold text-slate-300">
                                    {status}
                                  </span>
                                ))
                              ) : (
                                <span className="text-slate-500">Any</span>
                              )}
                            </div>
                          </div>
                          <div className="col-span-2">
                            <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Preferred Denominations</span>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {prefs.denominations && prefs.denominations.length > 0 ? (
                                prefs.denominations.map(d => (
                                  <span key={d} className="rounded-full bg-pink-500/15 border border-pink-500/25 px-2.5 py-0.5 text-[9px] font-semibold text-pink-400">{d}</span>
                                ))
                              ) : (
                                <span className="text-slate-400">Any</span>
                              )}
                            </div>
                          </div>
                          <div className="col-span-2">
                            <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Preferred Locations</span>
                            <span className="font-bold text-slate-200 block truncate" title={prefs.locations?.join(", ")}>{prefs.locations?.join(", ") || "Any"}</span>
                          </div>
                          <div className="col-span-2">
                            <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Preferred Interests</span>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {prefs.interests && prefs.interests.length > 0 ? (
                                prefs.interests.map(i => (
                                  <span key={i} className="rounded-full bg-emerald-500/15 border border-emerald-500/25 px-2.5 py-0.5 text-[9px] font-semibold text-emerald-400">{i}</span>
                                ))
                              ) : (
                                <span className="text-slate-400">Any</span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Actions inside inspector */}
                  <div className="flex gap-3 pt-3">
                    <button
                      onClick={async () => {
                        await handleMatchAction(inspectedUser.uid, "accepted");
                        setInspectedUser(null);
                      }}
                      className="flex-1 rounded-xl bg-emerald-400 hover:bg-emerald-500 text-slate-900 py-3 text-sm font-bold shadow-md cursor-pointer text-center"
                    >
                      Accept Match
                    </button>
                    <button
                      onClick={async () => {
                        await handleMatchAction(inspectedUser.uid, "rejected");
                        setInspectedUser(null);
                      }}
                      className="flex-1 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 hover:bg-rose-500/20 py-3 text-sm font-bold cursor-pointer text-center"
                    >
                      Reject Match
                    </button>
                  </div>

                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Google Meet Video Call Simulator */}
      <AnimatePresence>
        {activeGMeetCall && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950 p-4 select-none"
          >
            <div className="w-full max-w-5xl h-[85vh] bg-[#1a1f2c] rounded-[32px] border border-white/10 shadow-2xl flex flex-col overflow-hidden relative">
              {/* GMeet Header */}
              <div className="flex items-center justify-between px-6 py-4 bg-slate-900/80 border-b border-white/5">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-slate-950 font-bold">
                    <Video size={16} />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-sm text-white">Google Meet Video Consultation</h3>
                    <p className="text-[10px] text-slate-400">Secure Live Connection • Room ID: sp-{activeGMeetCall.id?.slice(-8) || "match-room"}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {activeGMeetCall.adminAssistanceStatus === "pending" && (
                    <div className="rounded-2xl bg-amber-500/10 border border-amber-500/20 px-3 py-2 text-[10px] text-amber-600 font-bold">
                      Admin assistance requested by one user. Waiting for the other participant to confirm.
                    </div>
                  )}
                  {activeGMeetCall.adminAssistanceStatus === "active" && (
                    <div className="rounded-2xl bg-cyan-500/10 border border-cyan-500/20 px-3 py-2 text-[10px] text-cyan-600 font-bold">
                      Admin assistance active. Support desk has been notified and can join immediately.
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-400 border border-emerald-500/20">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                  </span>
                  Secure & Encrypted
                </div>
              </div>

              {/* GMeet Grid: Split Screen for two videos */}
              <div className={`flex-1 grid gap-4 p-6 bg-slate-950 ${activeGMeetCall.adminAssistanceStatus === 'joined' ? "grid-cols-1 md:grid-cols-3" : "grid-cols-1 md:grid-cols-2"}`}>
                {/* 1. Selected User Video */}
                <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-slate-900 shadow-lg">
                  <div className="absolute inset-0 bg-slate-950/70" />
                  <video
                    ref={localVideoRef}
                    muted
                    autoPlay
                    playsInline
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-4 px-4">
                    <div className="rounded-full bg-slate-950/90 px-3 py-2 text-[10px] text-white flex items-center justify-between gap-2 border border-white/10">
                      <span>{selectedUser.fullName} • Local</span>
                      <span className="text-emerald-400">{isLocalReady ? "Camera ready" : "Waiting for camera…"}</span>
                    </div>
                  </div>
                </div>

                {/* 2. Partner Video */}
                <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-slate-900 shadow-lg">
                  <div className="absolute inset-0 bg-slate-950/70" />
                  <video
                    ref={remoteVideoRef}
                    autoPlay
                    playsInline
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-4 px-4">
                    <div className="rounded-full bg-slate-950/90 px-3 py-2 text-[10px] text-white flex items-center justify-between gap-2 border border-white/10">
                      <span>{getMatchPartnerDetails(activeGMeetCall)?.fullName || "Remote Participant"} • Remote</span>
                      <span className="text-cyan-300">{isRemoteReady ? "Connected" : "Waiting for stream…"}</span>
                    </div>
                  </div>
                </div>

                {/* 3. Admin Video */}
                {activeGMeetCall.adminAssistanceStatus === 'joined' && (
                  <div className="relative rounded-2xl overflow-hidden border-2 border-emerald-500 bg-slate-900 flex items-center justify-center shadow-lg group animate-fade-in">
                    <div className="absolute inset-0 bg-[#0f172a]/70 z-0" />
                    <div className="relative z-10 text-center">
                      <div className="mx-auto h-24 w-24 rounded-full border-4 border-emerald-500 overflow-hidden shadow-xl flex items-center justify-center bg-slate-850">
                        <Users className="h-10 w-10 text-emerald-400" />
                      </div>
                      <div className="mt-3 rounded-full bg-slate-950/70 px-3 py-1 text-[10px] font-bold text-emerald-400 border border-emerald-500/20 flex items-center gap-1.5 justify-center">
                        <div className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                        Pastor Support (You)
                      </div>
                    </div>
                    {/* Voice waveform simulator */}
                    <div className="absolute bottom-4 left-4 flex gap-1 items-end h-8">
                      {[3, 4, 5, 4, 3, 4, 5, 3, 4, 5, 3].map((h, i) => (
                        <span
                          key={i}
                          className="w-1 bg-emerald-500 rounded-full animate-[pulse_1.2s_infinite]"
                          style={{ height: `${h * 4}px`, animationDelay: `${i * 0.05}s` }}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Control Bar */}
              <div className="bg-slate-900 px-8 py-5 border-t border-white/5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="flex flex-col gap-1 text-[11px] text-slate-400">
                  <span>Connection: <span className="text-white">{connectionState === "connected" ? "Good" : connectionState}</span></span>
                  <span>Status: <span className="text-white">{isInitializing ? "Initializing media…" : callStatusMessage}</span></span>
                </div>

                <div className="flex gap-3 flex-wrap items-center justify-center">
                  <button
                    type="button"
                    onClick={toggleMute}
                    className={`h-11 w-11 rounded-full ${isMuted ? "bg-rose-500 text-white" : "bg-slate-800 text-white hover:bg-slate-700"} flex items-center justify-center border border-white/10 transition`}
                  >
                    {isMuted ? <MicOff size={18} /> : <Mic size={18} />}
                  </button>
                  <button
                    type="button"
                    onClick={toggleVideo}
                    className={`h-11 w-11 rounded-full ${isVideoOff ? "bg-rose-500 text-white" : "bg-slate-800 text-white hover:bg-slate-700"} flex items-center justify-center border border-white/10 transition`}
                  >
                    <VideoOff size={18} />
                  </button>

                  {activeGMeetCall.adminAssistanceStatus === 'joined' && (
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      type="button"
                      onClick={async () => {
                        await DatabaseService.leaveAdminAssistance(activeGMeetCall.user1Id, activeGMeetCall.user2Id);
                        setActiveGMeetCall(null);
                        addToast("You have left the support session. The users can continue speaking.", "success");
                      }}
                      className="px-6 rounded-full bg-emerald-650 hover:bg-emerald-700 text-white flex items-center justify-center gap-1.5 text-xs font-bold shadow-md cursor-pointer border border-emerald-500/20"
                    >
                      <Phone size={16} className="rotate-[135deg]" />
                      <span>Leave Support Session</span>
                    </motion.button>
                  )}
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    type="button"
                    onClick={() => {
                      setFeedbackMatch(activeGMeetCall);
                      setActiveGMeetCall(null);
                      setShowFeedbackForm(true);
                    }}
                    className="px-6 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center gap-1.5 text-xs font-bold shadow-md cursor-pointer border border-rose-500/20"
                  >
                    <Phone size={16} className="rotate-[135deg]" />
                    <span>Hang Up / End Call</span>
                  </motion.button>
                </div>

                <div className="text-[11px] text-slate-400 font-bold uppercase tracking-wider text-pink-500 animate-pulse">
                  Live Interview Mode
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* GMeet Feedback & Action Form Modal */}
      <AnimatePresence>
        {showFeedbackForm && feedbackMatch && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-lg rounded-3xl border border-white/10 bg-slate-900 text-slate-100 shadow-2xl p-6 lg:p-8 space-y-6 max-h-[90vh] overflow-y-auto"
            >
              {/* Header */}
              <div className="border-b border-white/5 pb-4">
                <span className="text-[9px] font-bold text-pink-450 uppercase tracking-wider flex items-center gap-1">
                  <Star size={11} className="fill-current text-pink-500" /> Post-Call Matrimony Evaluation
                </span>
                <h3 className="text-lg font-bold text-white mt-1">
                  Scoring & Action Desk for {getMatchPartnerDetails(feedbackMatch)?.fullName}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Please rate the match based on Google Meet interview criteria and choose next steps.</p>
              </div>

              <form onSubmit={handleFeedbackSubmit} className="space-y-6">
                
                {/* Scoring criteria (1-5 stars) */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-blue-400 uppercase tracking-wider">1. Candidate Evaluation Criteria</h4>
                  
                  {/* Criteria 1: Spiritual Alignment */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold text-slate-200">Spiritual & Faith Alignment</span>
                      <span className="font-bold text-pink-400">{feedbackScores.spiritual} Stars</span>
                    </div>
                    <div className="flex gap-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setFeedbackScores(prev => ({ ...prev, spiritual: star }))}
                          className="hover:scale-115 transition-transform cursor-pointer text-slate-400"
                        >
                          <Star
                            size={22}
                            className={star <= feedbackScores.spiritual ? "fill-pink-500 text-pink-500" : "text-slate-600 fill-slate-700/30"}
                          />
                        </button>
                      ))}
                    </div>
                    <p className="text-[10px] text-slate-400">Church involvement, theological views, and faith values compatibility.</p>
                  </div>

                  {/* Criteria 2: Communication & Personality */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold text-slate-200">Communication & Personality</span>
                      <span className="font-bold text-pink-400">{feedbackScores.communication} Stars</span>
                    </div>
                    <div className="flex gap-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setFeedbackScores(prev => ({ ...prev, communication: star }))}
                          className="hover:scale-115 transition-transform cursor-pointer text-slate-400"
                        >
                          <Star
                            size={22}
                            className={star <= feedbackScores.communication ? "fill-pink-500 text-pink-500" : "text-slate-600 fill-slate-700/30"}
                          />
                        </button>
                      ))}
                    </div>
                    <p className="text-[10px] text-slate-400">Dialogue flow, openness, social values, and personal chemistry.</p>
                  </div>

                  {/* Criteria 3: Life Goals compatibility */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold text-slate-200">Life Goals & Lifestyle Alignment</span>
                      <span className="font-bold text-pink-400">{feedbackScores.lifeGoals} Stars</span>
                    </div>
                    <div className="flex gap-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setFeedbackScores(prev => ({ ...prev, lifeGoals: star }))}
                          className="hover:scale-115 transition-transform cursor-pointer text-slate-400"
                        >
                          <Star
                            size={22}
                            className={star <= feedbackScores.lifeGoals ? "fill-pink-500 text-pink-500" : "text-slate-600 fill-slate-700/30"}
                          />
                        </button>
                      ))}
                    </div>
                    <p className="text-[10px] text-slate-400">Location preferences, family priorities, and career compatibility.</p>
                  </div>
                </div>

                {/* Follow up actions */}
                <div className="space-y-4 border-t border-white/5 pt-4">
                  <h4 className="text-xs font-bold text-blue-400 uppercase tracking-wider">2. Decision & Follow-up Actions</h4>
                  
                  <div className="space-y-3">
                    
                    {/* Option 1: Schedule future calls */}
                    <label className={`flex items-start gap-3 p-3 rounded-2xl border cursor-pointer transition-colors ${
                      feedbackAction === "schedule" 
                        ? "border-emerald-500/50 bg-emerald-500/5 text-slate-105" 
                        : "border-white/5 bg-slate-950/20 text-slate-300 hover:bg-slate-950/40"
                    }`}>
                      <input
                        type="radio"
                        name="feedbackAction"
                        value="schedule"
                        checked={feedbackAction === "schedule"}
                        onChange={() => setFeedbackAction("schedule")}
                        className="mt-1 accent-emerald-500"
                      />
                      <div className="text-xs">
                        <span className="font-bold flex items-center gap-1 text-slate-200"><CalendarRange size={13} className="text-emerald-500" /> Schedule further calls</span>
                        <p className="text-[10px] text-slate-450 mt-0.5">Plan a future follow-up video introduction session for this match.</p>
                        
                        {feedbackAction === "schedule" && (
                          <div className="mt-2.5 p-2 rounded-xl bg-slate-900 border border-white/10 space-y-1">
                            <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Select Next Call Date</span>
                            <input
                              type="date"
                              required
                              value={nextCallDate}
                              min={new Date().toISOString().split("T")[0]}
                              onChange={(e) => setNextCallDate(e.target.value)}
                              className="w-full bg-slate-950 border border-white/10 rounded-lg p-1.5 text-xs text-white outline-none focus:ring-1 focus:ring-emerald-500"
                            />
                          </div>
                        )}
                      </div>
                    </label>

                    {/* Option 2: Explore others (keep this match as choice) */}
                    <label className={`flex items-start gap-3 p-3 rounded-2xl border cursor-pointer transition-colors ${
                      feedbackAction === "explore" 
                        ? "border-pink-500/50 bg-pink-500/5 text-slate-105" 
                        : "border-white/5 bg-slate-950/20 text-slate-300 hover:bg-slate-950/40"
                    }`}>
                      <input
                        type="radio"
                        name="feedbackAction"
                        value="explore"
                        checked={feedbackAction === "explore"}
                        onChange={() => setFeedbackAction("explore")}
                        className="mt-1 accent-pink-500"
                      />
                      <div className="text-xs">
                        <span className="font-bold flex items-center gap-1 text-slate-200"><Sparkles size={13} className="text-pink-500" /> Keep as option and explore others</span>
                        <p className="text-[10px] text-slate-455 mt-0.5">Retain this accepted match as a valid option, but continue exploring other opposite-gender profiles.</p>
                      </div>
                    </label>

                    {/* Option 3: Block match */}
                    <label className={`flex items-start gap-3 p-3 rounded-2xl border cursor-pointer transition-colors ${
                      feedbackAction === "block" 
                        ? "border-rose-500/50 bg-rose-500/5 text-slate-105" 
                        : "border-white/5 bg-slate-950/20 text-slate-350 hover:bg-slate-950/40"
                    }`}>
                      <input
                        type="radio"
                        name="feedbackAction"
                        value="block"
                        checked={feedbackAction === "block"}
                        onChange={() => setFeedbackAction("block")}
                        className="mt-1 accent-rose-500"
                      />
                      <div className="text-xs">
                        <span className="font-bold flex items-center gap-1 text-rose-400"><Ban size={13} className="text-rose-500" /> Block match (Not interested)</span>
                        <p className="text-[10px] text-slate-450 mt-0.5">Mark this recommendation as blocked. It will immediately dissolve and be hidden from active matches.</p>
                      </div>
                    </label>

                  </div>
                </div>

                {/* Footer buttons */}
                <div className="flex gap-3 pt-3 border-t border-white/5">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    className="flex-1 rounded-2xl bg-gradient-to-r from-pink-500 to-blue-600 text-white font-bold py-3 text-xs shadow-md cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <span>Submit Evaluation & Save Action</span>
                  </motion.button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowFeedbackForm(false);
                      setFeedbackMatch(null);
                      setFeedbackScores({ spiritual: 5, communication: 5, lifeGoals: 5 });
                      setFeedbackAction("explore");
                      setNextCallDate("");
                    }}
                    className="rounded-2xl bg-white/5 border border-white/10 text-slate-350 hover:bg-white/10 px-5 py-3 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Toast Notification Container */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 30, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="flex items-center gap-3 rounded-2xl p-4 shadow-xl border bg-emerald-500/90 text-white border-emerald-400/30 backdrop-blur-md"
            >
              <span className="text-xs font-semibold">{toast.message}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

    </div>
  );
};

export default CuratedMatches;
