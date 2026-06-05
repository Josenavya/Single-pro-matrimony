import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { Profile } from '../types';
import { ProfileDetailsModal } from '../components/ProfileDetailsModal';
import { 
  Heart, Filter, Search, CheckCircle, 
  MapPin, BookOpen, Info, 
  Plus, X, Sparkles, User, Briefcase, PlusCircle, Send,
  AlertTriangle, Calendar, Ban
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, query, where, onSnapshot, doc, setDoc, or } from 'firebase/firestore';
import { db } from '../firebase';

export const MatchesPage: React.FC = () => {
  const {
    profiles,
    currentUser,
    savedMatches,
    toggleSaveMatch,
    isAdmin,
    addProfile,
    sentInterests,
    acceptedInterests,
    sendInterest,
    blockUser,
    reportUser,
    fixedPartnerId
  } = useApp();

  const [searchParams] = useSearchParams();
  const urlKeyword = searchParams.get('keyword') || '';

  // Search & Filter state
  const [keyword, setKeyword] = useState(urlKeyword);
  const [minAge, setMinAge] = useState<number | ''>('');
  const [maxAge, setMaxAge] = useState<number | ''>('');
  const [heightFilter, setHeightFilter] = useState('');
  const [denominationFilter, setDenominationFilter] = useState('');
  const [divisionFilter, setDivisionFilter] = useState('');
  const [educationFilter, setEducationFilter] = useState('');
  const [occupationFilter, setOccupationFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [vegNonVegFilter, setVegNonVegFilter] = useState('');
  const [smokingFilter, setSmokingFilter] = useState('');
  const [drinkingFilter, setDrinkingFilter] = useState('');
  const [hobbiesFilter, setHobbiesFilter] = useState('');
  const [genderFilter, setGenderFilter] = useState('');

  useEffect(() => {
    if (urlKeyword) {
      setKeyword(urlKeyword);
    }
  }, [urlKeyword]);

  // Category Tabs
  const [activeCategory, setActiveCategory] = useState<'recommended' | 'recent' | 'nearby' | 'verified' | 'curated'>('recommended');

  // Curated Matches State
  const [curatedMatches, setCuratedMatches] = useState<any[]>([]);

  useEffect(() => {
    if (!currentUser?.uid) return;
    const q = query(
      collection(db, 'matches'),
      or(where('user1Id', '==', currentUser.uid), where('user2Id', '==', currentUser.uid))
    );
    const unsub = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));
      const myCurated = list.filter((m: any) => m.status === 'accepted' && m.creator === 'admin');
      setCuratedMatches(myCurated);
    }, (error) => {
      console.warn("Failed to subscribe to curated matches:", error);
    });
    return () => unsub();
  }, [currentUser?.uid]);

  // Drawer / Modal states
  const [selectedProfile, setSelectedProfile] = useState<Profile | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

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
      console.error("Failed to submit report:", error);
      alert("Failed to submit report. Please try again.");
    } finally {
      setIsSubmittingReport(false);
    }
  };

  // Find if current profile has an admin-curated match
  const selectedMatch = selectedProfile ? curatedMatches.find(m => 
    (m.user1Id === currentUser?.uid && m.user2Id === selectedProfile.id) ||
    (m.user2Id === currentUser?.uid && m.user1Id === selectedProfile.id)
  ) : null;

  // New Profile Form state (Admin exclusive)
  const [newFullName, setNewFullName] = useState('');
  const [newGender, setNewGender] = useState<'Male' | 'Female'>('Female');
  const [newAge, setNewAge] = useState(25);
  const [newDenomination, setNewDenomination] = useState('General Conference SDA');
  const [newDivision, setNewDivision] = useState('North American Division');
  const [newMotherTongue, setNewMotherTongue] = useState('English');
  const [newOccupation, setNewOccupation] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [newBio, setNewBio] = useState('');
  const [newImg, setNewImg] = useState('https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=400');

  // Trigger match search filters
  const filteredProfiles = React.useMemo(() => {
    return profiles.filter((p) => {
      // Exclude banned or deleted profiles and self from match candidate lists.
      const pStatus = (p.status || '').toLowerCase();
      if (
        pStatus === 'banned' ||
        pStatus === 'suspended' ||
        pStatus === 'flagged' ||
        pStatus === 'deleted'
      ) {
        return false;
      }
      
      if (currentUser && (p.id === currentUser.uid || p.email === currentUser.email)) {
        return false;
      }

      // Exclude searching self if registered under identical name
      if (currentUser && p.fullName === currentUser.fullName && !isAdmin) {
        return false;
      }

      // 1. Keyword search (fullName, bio, occupation, education, workLocation/city/state)
      if (keyword) {
        const kw = keyword.toLowerCase().trim();
        const fn = (p.fullName || '').toLowerCase();
        const bio = (p.bio || '').toLowerCase();
        const education = (p.highestEducation || '').toLowerCase();
        const occupation = (p.occupation || '').toLowerCase();
        const location = (p.workLocation || p.location || '').toLowerCase();
        // Also check specific components if they exist in data but not in interface
        const city = ((p as any).city || '').toLowerCase();
        const state = ((p as any).state || '').toLowerCase();

        const matchKeyword = fn.includes(kw) || 
                            bio.includes(kw) || 
                            education.includes(kw) || 
                            occupation.includes(kw) || 
                            location.includes(kw) ||
                            city.includes(kw) ||
                            state.includes(kw);
        if (!matchKeyword) return false;
      }

      // 2. Gender (mostly for Admin view)
      if (genderFilter && (p.gender || '') !== genderFilter) return false;

      // 3. Age Range
      const age = Number(p.age);
      if (minAge && age < Number(minAge)) return false;
      if (maxAge && age > Number(maxAge)) return false;

      // 4. Height
      if (heightFilter) {
        const pHeight = (p.height || '').toLowerCase();
        if (!pHeight.includes(heightFilter.toLowerCase().trim())) return false;
      }

      // 5. Denomination
      if (denominationFilter && (p.denomination || '').trim() !== denominationFilter.trim()) return false;

      // 6. Division
      if (divisionFilter && (p.division || '').trim() !== divisionFilter.trim()) return false;

      // 7. Education
      if (educationFilter && (p.highestEducation || '').trim() !== educationFilter.trim()) return false;

      // 8. Occupation
      if (occupationFilter) {
        const pOcc = (p.occupation || '').toLowerCase();
        if (!pOcc.includes(occupationFilter.toLowerCase().trim())) return false;
      }

      // 9. City
      if (cityFilter) {
        const pCity = ((p as any).city || p.workLocation || p.location || '').toLowerCase();
        if (!pCity.includes(cityFilter.toLowerCase().trim())) return false;
      }

      // 10. State
      if (stateFilter) {
        const pState = ((p as any).state || p.workLocation || p.location || '').toLowerCase();
        if (!pState.includes(stateFilter.toLowerCase().trim())) return false;
      }

      // 11. Diet (Veg/Non-Veg)
      if (vegNonVegFilter) {
        const pDiet = (p.vegNonVeg || '').trim();
        if (vegNonVegFilter === 'Veg') {
          if (pDiet && pDiet !== 'Veg') return false;
        } else {
          if (pDiet && pDiet !== 'Non-Veg') return false;
        }
      }

      // 12. Smoking
      if (smokingFilter && (p.smoking || '') !== smokingFilter) return false;

      // 13. Drinking
      if (drinkingFilter && (p.drinks || '') !== drinkingFilter) return false;

      // 14. Hobbies
      if (hobbiesFilter) {
        const hb = hobbiesFilter.toLowerCase().trim();
        const pHobbies = (p.hobbies || '').toLowerCase();
        const pInterests = (p.interests || '').toLowerCase();
        const matchesHobbies = pHobbies.includes(hb) || pInterests.includes(hb);
        if (!matchesHobbies) return false;
      }

      // 15. Apply active category tabs
      if (activeCategory === 'recommended') {
        return true;
      }

      if (activeCategory === 'recent') {
        return true;
      }

      if (activeCategory === 'nearby') {
        const userLoc = (currentUser?.workLocation || currentUser?.location || currentUser?.city || '').toLowerCase().trim();
        const userCity = userLoc.split(',')[0].trim();
        
        const targetLoc = (p.workLocation || p.location || '').toLowerCase().trim();
        const targetCity = targetLoc.split(',')[0].trim();
        
        const userDiv = (currentUser?.division || '').toLowerCase().trim();
        const targetDiv = (p.division || '').toLowerCase().trim();

        const matchesLocation = userCity && targetCity && (targetCity.includes(userCity) || userCity.includes(targetCity));
        const matchesDivision = targetDiv && userDiv && targetDiv === userDiv;

        return matchesLocation || matchesDivision;
      }

      if (activeCategory === 'verified') {
        return p.verified === true;
      }

      if (activeCategory === 'curated') {
        if (currentUser && p.id === currentUser.uid) return false;
        // Also ensure we aren't crashing if curatedMatches is undefined
        return (curatedMatches || []).some(m => 
          (m.user1Id === currentUser?.uid && m.user2Id === p.id) ||
          (m.user2Id === currentUser?.uid && m.user1Id === p.id)
        );
      }

      return true;
    });
  }, [
    profiles, keyword, minAge, maxAge, heightFilter, denominationFilter,
    divisionFilter, educationFilter, occupationFilter, cityFilter,
    stateFilter, vegNonVegFilter, smokingFilter, drinkingFilter,
    hobbiesFilter, genderFilter, activeCategory, curatedMatches,
    currentUser, isAdmin
  ]);

  // Sort logic for Category
  const getCategorizedProfiles = () => {
    if (activeCategory === 'recent') {
      // Return recently joined (reverse order of addition)
      return [...filteredProfiles].reverse();
    }
    return filteredProfiles;
  };

  const handleCreateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFullName.trim() || !newOccupation.trim() || !newLocation.trim()) {
      alert('Please fill out all required fields.');
      return;
    }

    const randomId = 'sda-admin-' + Date.now();
    addProfile({
      id: randomId,
      fullName: newFullName,
      gender: newGender,
      age: Number(newAge),
      dateOfBirth: '1999-01-01',
      denomination: newDenomination,
      division: newDivision,
      motherTongue: newMotherTongue,
      maritalStatus: 'Unmarried',
      height: "5' 8\" (172 cm)",
      physicalStatus: 'Normal',
      familyStatus: 'Middle',
      familyType: 'Nuclear',
      highestEducation: 'Bachelors Degree',
      employedIn: 'Private',
      occupation: newOccupation,
      annualIncome: '7 to 15 Lakhs',
      workLocation: newLocation,
      religiousValues: 'Moderate / Balanced',
      image: newImg,
      bio: newBio || 'Active SDA member seeking relationship based on shared biblical truths.',
      verified: true,
    });

    // Reset Form
    setNewFullName('');
    setNewOccupation('');
    setNewLocation('');
    setNewBio('');
    setShowAddModal(false);
  };

  const selectRandomImg = () => {
    const urls = [
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400',
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400',
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=400',
      'https://images.unsplash.com/photo-1621574539437-4b7cb63120b8?auto=format&fit=crop&q=80&w=400'
    ];
    setNewImg(urls[Math.floor(Math.random() * urls.length)]);
  };

  const handleSendInterest = async (p: Profile) => {
    const success = await sendInterest(p.id);
    if (success) {
      alert(`Interest sent prayerfully to ${p.fullName}!`);
    }
  };

  const currentDisplayProfiles = getCategorizedProfiles();

  return (
    <div className="bg-transparent min-h-screen font-sans py-10 px-6 md:px-12 max-w-7xl mx-auto relative z-10">
      
      {/* Page Headline */}
      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-6 mb-10">
        <div>
          <span className="text-xs font-extrabold text-sda-purple uppercase tracking-widest bg-sda-purple/5 px-3 py-1 rounded-full">
            Prayerfully Guided Matches
          </span>
          <h1 className="font-serif text-3xl md:text-4xl text-slate-900 font-extrabold mt-2">
            Explore Covenant <span className="accent-gradient-text italic font-normal">Matches</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Discover single Seventh-day Adventists aligned with your local or global ministry standards.
          </p>
        </div>

        {/* Admin Control Button */}
        {isAdmin && (
          <button
            onClick={() => {
              selectRandomImg();
              setShowAddModal(true);
            }}
            className="flex items-center gap-2 bg-sda-blue hover:accent-gradient-bg text-white font-bold text-sm px-6 py-3.5 rounded-2xl shadow-lg hover:shadow-xl transition-all"
          >
            <PlusCircle className="w-5 h-5" />
            <span>Add Matrimony Candidate</span>
          </button>
        )}
      </div>

      {/* Main Container: Sidebar + Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Sidebar Filter Panel: Advanced Compatibility Filters */}
        <aside className="lg:col-span-1 space-y-6">
          <div className="glass-card rounded-3xl p-6 shadow-xl space-y-6 bg-white/70 border border-white/40">
            
            <div className="flex justify-between items-center pb-4 border-b border-slate-100">
              <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
                <Filter className="w-4 h-4 text-sda-blue" />
                <span>Compatibility Filters</span>
              </h3>
              <button
                onClick={() => {
                  setKeyword('');
                  setMinAge('');
                  setMaxAge('');
                  setHeightFilter('');
                  setDenominationFilter('');
                  setDivisionFilter('');
                  setEducationFilter('');
                  setOccupationFilter('');
                  setCityFilter('');
                  setStateFilter('');
                  setVegNonVegFilter('');
                  setSmokingFilter('');
                  setDrinkingFilter('');
                  setHobbiesFilter('');
                  setGenderFilter('');
                }}
                className="text-[10px] text-sda-purple hover:underline font-bold uppercase tracking-wider"
              >
                Clear Filters
              </button>
            </div>

            <div className="space-y-4 text-xs font-semibold text-slate-700">
              {/* Keyword Search */}
              <div className="space-y-1">
                <label className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider">Keyword Search</label>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder="Name, Bio, Profession..."
                    className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:ring-1 focus:ring-sda-blue rounded-xl p-2.5 pl-8 text-[11px]"
                  />
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5" />
                </div>
              </div>

              {/* Gender Filter (Admin) */}
              {isAdmin && (
                <div className="space-y-1">
                  <label className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider">Search For</label>
                  <div className="grid grid-cols-3 gap-1">
                    {[
                      { value: '', label: 'All' },
                      { value: 'Male', label: 'Men' },
                      { value: 'Female', label: 'Women' }
                    ].map(opt => (
                      <button
                        key={opt.label}
                        onClick={() => setGenderFilter(opt.value)}
                        className={`py-1.5 rounded-lg text-[10px] font-bold border transition-colors ${
                          genderFilter === opt.value
                            ? 'bg-sda-blue border-sda-blue text-white shadow-sm'
                            : 'bg-slate-50 border-transparent text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Age Bounds */}
              <div className="space-y-1">
                <label className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider">Age Range</label>
                <div className="flex gap-2 items-center">
                  <input
                    type="number"
                    placeholder="Min"
                    value={minAge}
                    onChange={(e) => setMinAge(e.target.value ? Number(e.target.value) : '')}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-center text-[11px]"
                    min={18}
                  />
                  <span className="text-slate-400">-</span>
                  <input
                    type="number"
                    placeholder="Max"
                    value={maxAge}
                    onChange={(e) => setMaxAge(e.target.value ? Number(e.target.value) : '')}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-center text-[11px]"
                    max={70}
                  />
                </div>
              </div>

              {/* Height filter */}
              <div className="space-y-1">
                <label className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider">Height</label>
                <input
                  type="text"
                  placeholder="e.g. 5' 8&quot;"
                  value={heightFilter}
                  onChange={(e) => setHeightFilter(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-[11px]"
                />
              </div>

              {/* Denomination select */}
              <div className="space-y-1">
                <label className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider">Denomination</label>
                <select
                  value={denominationFilter}
                  onChange={(e) => setDenominationFilter(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-[11px] focus:outline-none"
                >
                  <option value="">Any Association</option>
                  <option value="General Conference SDA">General Conference SDA</option>
                  <option value="SDA Reform Movement">SDA Reform Movement</option>
                  <option value="Seventh-day Adventist Church (Traditional)">SDA Traditional</option>
                </select>
              </div>

              {/* Division Filter */}
              <div className="space-y-1">
                <label className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider">SDA Division</label>
                <select
                  value={divisionFilter}
                  onChange={(e) => setDivisionFilter(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-[11px] focus:outline-none"
                >
                  <option value="">Any Division</option>
                  <option value="North American Division">North American Division</option>
                  <option value="Southern Asia-Pacific Division">Southern Asia-Pacific Division</option>
                  <option value="Inter-American Division">Inter-American Division</option>
                  <option value="Euro-Asia Division">Euro-Asia Division</option>
                  <option value="Southern Africa-Indian Ocean Division">Africa / Global South</option>
                </select>
              </div>

              {/* Highest Education */}
              <div className="space-y-1">
                <label className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider">Education Level</label>
                <select
                  value={educationFilter}
                  onChange={(e) => setEducationFilter(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-[11px] focus:outline-none"
                >
                  <option value="">Any Education</option>
                  <option value="Doctorate in Theology">Doctorate / PhD</option>
                  <option value="Masters Degree">Masters Degree</option>
                  <option value="Bachelors Degree">Bachelors Degree</option>
                  <option value="Diploma">Diploma</option>
                </select>
              </div>

              {/* Occupation */}
              <div className="space-y-1">
                <label className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider">Occupation</label>
                <input
                  type="text"
                  placeholder="e.g. Nurse, Teacher"
                  value={occupationFilter}
                  onChange={(e) => setOccupationFilter(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-[11px]"
                />
              </div>

              {/* City & State */}
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider">City</label>
                  <input
                    type="text"
                    placeholder="e.g. Seattle"
                    value={cityFilter}
                    onChange={(e) => setCityFilter(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-[11px]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider">State</label>
                  <input
                    type="text"
                    placeholder="e.g. WA"
                    value={stateFilter}
                    onChange={(e) => setStateFilter(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-[11px]"
                  />
                </div>
              </div>

              {/* Diet */}
              <div className="space-y-1">
                <label className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider">Dietary Habits</label>
                <select
                  value={vegNonVegFilter}
                  onChange={(e) => setVegNonVegFilter(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-[11px] focus:outline-none"
                >
                  <option value="">Any Diet</option>
                  <option value="Veg">Vegetarian / Vegan</option>
                  <option value="Non-Veg">Non-Vegetarian</option>
                </select>
              </div>

              {/* Lifestyle Habits */}
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider">Smoking</label>
                  <select
                    value={smokingFilter}
                    onChange={(e) => setSmokingFilter(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-[11px] focus:outline-none"
                  >
                    <option value="">Any</option>
                    <option value="No">No</option>
                    <option value="Yes">Yes</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider">Drinking</label>
                  <select
                    value={drinkingFilter}
                    onChange={(e) => setDrinkingFilter(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-[11px] focus:outline-none"
                  >
                    <option value="">Any</option>
                    <option value="No">No</option>
                    <option value="Occasionally">Occasionally</option>
                    <option value="Yes">Yes</option>
                  </select>
                </div>
              </div>

              {/* Hobbies */}
              <div className="space-y-1">
                <label className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider">Hobbies & Hobbies Interests</label>
                <input
                  type="text"
                  placeholder="e.g. Gardening, Hiking"
                  value={hobbiesFilter}
                  onChange={(e) => setHobbiesFilter(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-[11px]"
                />
              </div>

            </div>
          </div>

          {/* Scripture Encouragement Card */}
          <div className="accent-gradient-bg rounded-3xl p-6 text-white text-xs leading-relaxed space-y-3.5 shadow-xl shadow-sda-blue/10">
            <BookOpen className="w-5 h-5 text-white/90" />
            <p className="italic">
              "Delight yourself in the Lord, and he will give you the desires of your heart. Commit your way to the Lord; trust in him, and he will act."
            </p>
            <p className="font-extrabold text-[10px] uppercase tracking-wider text-white/70">
              — Psalm 37:4-5
            </p>
          </div>
        </aside>

        {/* Right Side: Category Tabs & Cards Grid */}
        <section className="lg:col-span-3 space-y-6">
          
          {/* Category Tabs Switcher */}
          <div className="flex border-b border-slate-200 bg-white/40 p-1 rounded-2xl flex-wrap gap-1">
            {[
              { id: 'recommended', label: 'Recommended Matches' },
              { id: 'recent', label: 'Recently Joined' },
              { id: 'nearby', label: 'Nearby Matches' },
              { id: 'verified', label: 'Verified Profiles' },
              { id: 'curated', label: 'Admin Curated' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveCategory(tab.id as any)}
                className={`flex-1 min-w-[80px] py-3 text-center text-[10px] sm:text-xs font-bold rounded-xl transition-all ${
                  activeCategory === tab.id
                    ? 'bg-gradient-to-r from-sda-blue to-sda-purple text-white shadow-md'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Matches Profiles Grid */}
          {currentDisplayProfiles.length === 0 ? (
            <div className="glass-card rounded-3xl p-12 text-center max-w-lg mx-auto shadow-xl space-y-6 mt-12 bg-white/70 border border-white/40">
              <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mx-auto">
                <Heart className="w-8 h-8" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-lg">No Profiles in this Category</h4>
                <p className="text-slate-500 text-sm mt-1 leading-relaxed">
                  We currently do not see members matching this selection under current filter boundaries. Try clearing filters.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {currentDisplayProfiles.map((p) => {
                const isFavorite = savedMatches.includes(p.id);
                const isSent = sentInterests.includes(p.id);
                const isConnected = acceptedInterests.includes(p.id);

                return (
                  <motion.div
                    key={p.id}
                    layoutId={p.id}
                    onClick={() => setSelectedProfile(p)}
                    className="glass-card hover:bg-white/45 rounded-[28px] overflow-hidden shadow-xl hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 relative flex flex-col justify-between h-[455px] bg-white/70 border border-white/40 group cursor-pointer"
                  >
                    {/* Verified Badge */}
                    {p.verified && (
                      <div className="absolute top-4 left-4 z-10 bg-emerald-500 text-white px-3 py-1 rounded-full flex items-center gap-1.5 text-[9px] font-extrabold uppercase tracking-widest shadow-md">
                        <CheckCircle className="w-3.5 h-3.5 text-white fill-emerald-600" />
                        <span>SDA Verified</span>
                      </div>
                    )}

                    {/* Image Top Frame */}
                    <div className="relative aspect-[3/2] overflow-hidden bg-slate-100">
                      <img
                        alt={p.fullName}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                        src={p.image}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.75), rgba(0,0,0,0.35), transparent)' }}></div>
                      
                      {/* Name Card Base Info Overlay */}
                      <div className="absolute bottom-4 inset-x-5 text-white z-10">
                        <p className="font-serif text-lg leading-tight" style={{ color: '#FFFFFF !important', textShadow: '0 2px 4px rgba(0,0,0,0.6)', fontWeight: 700 }}>
                          {p.fullName}, <span className="font-sans text-base" style={{ color: '#FFFFFF !important', fontWeight: 600 }}>{p.age}</span>
                        </p>
                        <p className="text-xs flex items-center gap-1 mt-0.5" style={{ color: 'rgba(255,255,255,0.9) !important', textShadow: '0 1px 2px rgba(0,0,0,0.4)' }}>
                          <MapPin className="w-3.5 h-3.5 text-sda-purple shrink-0" />
                          <span className="truncate">{p.workLocation}</span>
                        </p>
                      </div>

                    </div>

                    {/* Details content */}
                    <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                      
                      <div className="space-y-1.5 text-xs text-slate-700">
                        <div className="flex justify-between items-center">
                          <span className="font-semibold text-slate-400 uppercase tracking-wide text-[9px]">Denomination</span>
                          <span className="font-bold text-slate-800">{p.denomination}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="font-semibold text-slate-400 uppercase tracking-wide text-[9px]">Education</span>
                          <span className="font-bold text-slate-800 truncate max-w-[150px]">{p.highestEducation}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="font-semibold text-slate-400 uppercase tracking-wide text-[9px]">Profession</span>
                          <span className="font-extrabold text-sda-blue">{p.occupation}</span>
                        </div>
                      </div>

                      <p className="text-xs text-slate-500 italic leading-relaxed line-clamp-2">
                        "{p.bio}"
                      </p>

                      {/* Action buttons */}
                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-50">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedProfile(p);
                          }}
                          className="w-full bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold py-2 rounded-xl text-xs transition-all flex items-center justify-center gap-1 shadow-2xs"
                        >
                          <Info className="w-3.5 h-3.5" />
                          <span>View Profile</span>
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (fixedPartnerId || isConnected) {
                              if (fixedPartnerId) {
                                alert("You currently have a Fixed Connection. Please unlock it in your Interests page first before initiating other connections.");
                              }
                              return;
                            }
                            handleSendInterest(p);
                          }}
                          disabled={isSent || isConnected || (fixedPartnerId !== null)}
                          className={`w-full font-bold py-2 rounded-xl text-xs transition-all flex items-center justify-center gap-1 shadow ${
                            isSent 
                              ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-250 shadow-none'
                              : isConnected
                              ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-250 shadow-none'
                              : fixedPartnerId !== null
                              ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-250 shadow-none'
                              : 'bg-gradient-to-r from-sda-blue to-sda-purple hover:opacity-95 text-white'
                          }`}
                        >
                          <Send className="w-3 h-3" />
                          <span>{isSent ? 'Interest Sent' : isConnected ? 'Connected' : fixedPartnerId !== null ? 'Connection Locked' : 'Send Interest'}</span>
                        </button>
                      </div>

                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </section>

      </div>

      {/* Profile Detail Modal Sheet */}
      <AnimatePresence>
        {selectedProfile && (
          <ProfileDetailsModal
            profile={selectedProfile}
            onClose={() => setSelectedProfile(null)}
            curatedMatch={selectedMatch}
          />
        )}
      </AnimatePresence>

      {/* MODAL 2: Admin Direct Profile creation form */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-lg rounded-[36px] overflow-hidden shadow-2xl relative p-8 max-h-[90vh] overflow-y-auto"
            >
              <button
                onClick={() => setShowAddModal(false)}
                className="absolute top-4 right-4 z-15 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-800"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="text-center mb-6">
                <h2 className="font-serif text-xl font-extrabold text-slate-900">Add Matrimony Candidate</h2>
                <p className="text-xs text-slate-400">Admin Panel Control Input Setup</p>
              </div>

              <form onSubmit={handleCreateProfile} className="space-y-4 text-xs text-slate-700 font-medium">
                
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-slate-700 uppercase">Full Name</label>
                  <input
                    type="text"
                    value={newFullName}
                    onChange={(e) => setNewFullName(e.target.value)}
                    placeholder="e.g. Samuel Andrews"
                    required
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-sda-blue/10"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-slate-700 uppercase">Gender Search Category</label>
                    <select
                      value={newGender}
                      onChange={(e) => setNewGender(e.target.value as any)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-slate-700 uppercase">Exact Candidate Age</label>
                    <input
                      type="number"
                      value={newAge}
                      onChange={(e) => setNewAge(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5"
                      min={18}
                      max={70}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-slate-700 uppercase">Denomination Association</label>
                  <select
                    value={newDenomination}
                    onChange={(e) => setNewDenomination(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5"
                  >
                    <option value="General Conference SDA">General Conference SDA</option>
                    <option value="SDA Reform Movement">SDA Reform Movement</option>
                    <option value="Seventh-day Adventist Church (Traditional)">SDA Traditionalism Focus</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-slate-700 uppercase">Church Division Territory</label>
                  <select
                    value={newDivision}
                    onChange={(e) => setNewDivision(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5"
                  >
                    <option value="North American Division">North American Division</option>
                    <option value="Southern Asia-Pacific Division">Southern Asia-Pacific Division</option>
                    <option value="Inter-American Division">Inter-American Division</option>
                    <option value="Euro-Asia Division">Euro-Asia Division</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-slate-700 uppercase">Occupation</label>
                    <input
                      type="text"
                      value={newOccupation}
                      onChange={(e) => setNewOccupation(e.target.value)}
                      placeholder="e.g. Registered Nurse"
                      required
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-slate-700 uppercase">Work Location (City)</label>
                    <input
                      type="text"
                      value={newLocation}
                      onChange={(e) => setNewLocation(e.target.value)}
                      placeholder="e.g. Loma Linda, CA"
                      required
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-slate-700 uppercase">Custom Bio Description</label>
                  <textarea
                    rows={3}
                    value={newBio}
                    onChange={(e) => setNewBio(e.target.value)}
                    placeholder="Enter candidate testimony and companion parameters..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 resize-none outline-none focus:ring-2 focus:ring-sda-blue/10"
                  />
                </div>

                <div className="space-y-1.5 pt-2">
                  <span className="block text-[10px] font-semibold text-slate-400">Selected Candidate Avatar:</span>
                  <div className="flex gap-4 items-center">
                    <img
                      alt="avatar"
                      className="w-12 h-12 rounded-full object-cover border border-slate-200"
                      src={newImg}
                    />
                    <button
                      type="button"
                      onClick={selectRandomImg}
                      className="border border-slate-200 px-3 py-1.5 rounded-lg hover:bg-slate-50 text-xs font-semibold text-slate-700 transition"
                    >
                      Shuffle Portrait
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full accent-gradient-bg hover:opacity-95 text-white font-bold py-3 px-6 rounded-xl mt-6 transition shadow"
                >
                  Create &amp; Publish Profile
                </button>

              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default MatchesPage;
