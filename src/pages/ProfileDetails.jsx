import React, { useState, useEffect } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { 
  ArrowLeft, MapPin, Briefcase, GraduationCap, Compass, ShieldCheck, 
  Heart, User, BookOpen, Activity, X, ZoomIn 
} from "lucide-react";
import { convertGDriveUrl, isValidGDriveUrl } from "../utils/gdrive";
import { DatabaseService } from "../services/DatabaseService";
import { motion, AnimatePresence } from "framer-motion";

const ProfileDetails = () => {
  const { uid } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("about");
  const [showLightbox, setShowLightbox] = useState(false);
  const [govIdLink, setGovIdLink] = useState("");
  const [govIdType, setGovIdType] = useState("Aadhaar");
  const [savingGovId, setSavingGovId] = useState(false);
  const [govIdMessage, setGovIdMessage] = useState("");
  const [govIdError, setGovIdError] = useState("");
  const [previewError, setPreviewError] = useState(false);

  useEffect(() => {
    let unsubUser;
    let unsubProfile;

    const fetchUser = async () => {
      try {
        setLoading(true);
        const all = await DatabaseService.getUsers();
        const found = all.find(u => u.uid === uid);
        setUser(found || null);

        const { isMockMode, db } = await import("../firebase/firebaseConfig");
        if (!isMockMode && uid) {
          const { onSnapshot, doc } = await import("firebase/firestore");
          
          unsubUser = onSnapshot(doc(db, "users", uid), (snap) => {
            if (snap.exists()) {
              const d = snap.data();
              setUser(prev => {
                const merged = prev ? { ...prev, ...d } : { uid: snap.id, ...d };
                merged.profilePhoto = merged.image || merged.photoURL || merged.profilePhoto || "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=500&auto=format&fit=crop&q=80";
                return merged;
              });
            }
          });
          
          unsubProfile = onSnapshot(doc(db, "profiles", uid), (snap) => {
            if (snap.exists()) {
              const d = snap.data();
              setUser(prev => {
                const merged = prev ? { ...prev, ...d } : { uid: snap.id, ...d };
                merged.profilePhoto = merged.image || merged.photoURL || merged.profilePhoto || "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=500&auto=format&fit=crop&q=80";
                return merged;
              });
            }
          });
        }
      } catch (err) {
        console.error("Error loading user profile:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchUser();

    return () => {
      if (unsubUser) unsubUser();
      if (unsubProfile) unsubProfile();
    };
  }, [uid]);

  useEffect(() => {
    setGovIdLink(user?.governmentIdImage || "");
    setGovIdType(user?.governmentIdType || "Aadhaar");
    setGovIdError("");
    setGovIdMessage("");
    setPreviewError(false);
  }, [user?.governmentIdImage, user?.governmentIdType]);

  const handleSaveGovIdLink = async () => {
    const link = govIdLink.trim();
    if (!link) {
      setGovIdError("Please enter your Google Drive sharing link.");
      setGovIdMessage("");
      return;
    }
    if (!isValidGDriveUrl(link)) {
      setGovIdError("Please enter a valid Google Drive sharing link.");
      setGovIdMessage("");
      return;
    }

    try {
      setSavingGovId(true);
      setGovIdError("");
      await DatabaseService.saveGovernmentIdLink(uid, link, govIdType);
      setGovIdMessage("Government ID link saved into the profile record for admin verification.");
      setPreviewError(false);
      setUser(prev => prev ? { ...prev, governmentIdImage: link, governmentIdType: govIdType } : prev);
    } catch (err) {
      console.error("Failed to save government ID link:", err);
      setGovIdError(err?.message || "Could not save the government ID link.");
      setGovIdMessage("");
    } finally {
      setSavingGovId(false);
    }
  };

  const handleBack = () => {
    if (location.state?.from) {
      navigate(location.state.from);
    } else if (window.history.state && window.history.state.idx > 0) {
      navigate(-1);
    } else {
      navigate("/dashboard");
    }
  };

  const getPrefValue = (field, isArray = false) => {
    if (!user) return "";
    let val = user[field];
    if (val === undefined || val === null || val === '') {
      if (user.preferences) {
        val = user.preferences[field];
        if ((val === undefined || val === null || val === '') && field === 'prefMinAge') val = user.preferences.minAge;
        if ((val === undefined || val === null || val === '') && field === 'prefMaxAge') val = user.preferences.maxAge;
      }
    }
    if (isArray && Array.isArray(val)) {
      return val.join(', ');
    }
    return val;
  };

  const DetailField = ({ label, value, colorClass = "text-slate-700 dark:text-slate-200" }) => {
    const isValEmpty = value === undefined || value === null || String(value).trim() === '' || String(value) === 'null' || String(value) === 'undefined';
    const displayValue = isValEmpty ? 'Not Specified' : String(value);
    return (
      <div className="bg-slate-50/50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/60 p-3.5 rounded-2xl transition-all">
        <span className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">{label}</span>
        <span className={`font-bold text-xs mt-1 block ${isValEmpty ? 'text-slate-400 dark:text-slate-500 font-normal italic' : colorClass}`}>{displayValue}</span>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-pink-500 border-t-transparent"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="text-center py-20">
        <p className="text-slate-400 text-sm">Profile not found.</p>
        <motion.button 
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleBack} 
          className="mt-4 rounded-xl bg-pink-500/10 text-pink-600 px-4 py-2 text-xs font-bold cursor-pointer"
        >
          Go Back
        </motion.button>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="p-6 max-w-5xl mx-auto space-y-6"
    >
      <motion.button
        whileHover={{ x: -4 }}
        whileTap={{ scale: 0.95 }}
        onClick={handleBack}
        className="flex items-center gap-1.5 text-slate-500 hover:text-pink-600 dark:hover:text-pink-400 text-xs font-bold transition-colors cursor-pointer"
      >
        <ArrowLeft size={14} className="text-pink-500" />
        <span>Back to List</span>
      </motion.button>

      <div className="glass-panel overflow-hidden rounded-[32px] border border-white/20 shadow-lg flex flex-col md:flex-row">
        {/* Photo Container with Zoom indicator */}
        <div 
          onClick={() => setShowLightbox(true)}
          className="relative h-[45vh] md:h-auto md:w-[380px] flex-shrink-0 bg-slate-900 group cursor-zoom-in overflow-hidden"
        >
          <img
            src={user.profilePhoto}
            alt={user.fullName}
            className="h-full w-full object-contain md:object-cover md:object-top transition-transform duration-300 group-hover:scale-105"
          />
          
          {/* Zoom Overlay Indicator */}
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <div className="bg-white/20 backdrop-blur-md p-3 rounded-full border border-white/30 text-white mb-2 transform scale-75 group-hover:scale-100 transition-all duration-300">
              <ZoomIn size={24} />
            </div>
            <span className="text-xs font-bold text-white tracking-wide">Click to view full photo</span>
          </div>

          {user.verifiedBadge && (
            <div className="absolute top-4 right-4 rounded-full bg-blue-500 p-1.5 text-white shadow-md backdrop-blur-md z-10">
              <ShieldCheck size={16} className="fill-current" />
            </div>
          )}
        </div>

        {/* Tabbed Info Side */}
        <div className="flex-grow flex flex-col bg-[#fafbfc] dark:bg-slate-950 min-h-[550px]">
          {/* Tab controls */}
          <div className="flex border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 p-2 gap-1 overflow-x-auto shrink-0 select-none">
            {[
              { id: 'about', label: 'About & Bio', icon: User },
              { id: 'faith', label: 'Faith & Values', icon: BookOpen },
              { id: 'lifestyle', label: 'Lifestyle & Health', icon: Activity },
              { id: 'education', label: 'Career & College', icon: Briefcase },
              { id: 'partner', label: 'Preferences', icon: Heart }
            ].map(t => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                    activeTab === t.id
                      ? 'bg-gradient-to-r from-pink-500 to-pink-650 text-white shadow-md'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900'
                  }`}
                >
                  <Icon size={14} />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab content panel */}
          <div className="flex-1 p-6 space-y-6 overflow-y-auto">
            {/* Header info always visible inside Tab Content top */}
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <span className="rounded-full bg-pink-500/10 px-2.5 py-0.5 text-xs font-semibold text-pink-600 uppercase">
                  {user.denomination}
                </span>
                <h2 className="font-display text-2xl font-extrabold text-slate-800 dark:text-slate-100 mt-2">
                  {user.fullName}
                </h2>
                <p className="text-xs text-slate-400 dark:text-slate-500">
                  UID: <span className="font-mono text-pink-500 dark:text-pink-400 font-bold">{user.uid}</span> 
                  {user.createdAt && ` • Created: ${new Date(user.createdAt.seconds ? user.createdAt.seconds * 1000 : user.createdAt).toLocaleDateString()}`}
                </p>
              </div>
            </div>

            {activeTab === 'about' && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-5"
              >
                <div>
                  <span className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
                    <User size={14} className="text-pink-500" /> Testimony & Bio
                  </span>
                  <p className="text-slate-700 dark:text-slate-350 text-sm italic mt-2 bg-white dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/80 p-4 rounded-2xl leading-relaxed shadow-xs">
                    "{user.aboutMe || user.bio || 'No testimony provided.'}"
                  </p>
                </div>

                <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-5 shadow-sm space-y-4">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Government ID Submission
                      </span>
                      <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 max-w-2xl">
                        Upload your government ID to Google Drive, paste the sharing link here, and save it. The link is stored in the Firestore profile record for admin OCR verification.
                      </p>
                    </div>
                    <span className={`inline-flex items-center rounded-full px-3 py-1 text-[10px] font-semibold ${user?.governmentIdImage ? 'bg-emerald-500/10 text-emerald-600' : 'bg-amber-400/10 text-amber-600'}`}>
                      {user?.governmentIdImage ? 'Submitted' : 'Not submitted'}
                    </span>
                  </div>

                  <div className="grid gap-3 md:grid-cols-[1fr_auto]">
                    <div className="space-y-2">
                      <label className="block text-[11px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                        Google Drive sharing link
                      </label>
                      <input
                        type="text"
                        value={govIdLink}
                        onChange={(e) => setGovIdLink(e.target.value)}
                        placeholder="https://drive.google.com/file/d/FILE_ID/view?usp=sharing"
                        className="w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 shadow-sm outline-none transition focus:border-pink-500 focus:ring-2 focus:ring-pink-200 disabled:cursor-not-allowed disabled:bg-slate-100"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="block text-[11px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                        ID Type
                      </label>
                      <select
                        value={govIdType}
                        onChange={(e) => setGovIdType(e.target.value)}
                        className="w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 shadow-sm outline-none transition focus:border-pink-500 focus:ring-2 focus:ring-pink-200"
                      >
                        <option value="Aadhaar">Aadhaar</option>
                        <option value="PAN">PAN</option>
                        <option value="Passport">Passport</option>
                        <option value="Govt ID">Government ID</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <button
                      disabled={savingGovId}
                      onClick={handleSaveGovIdLink}
                      className="inline-flex items-center justify-center rounded-3xl bg-pink-500 px-5 py-3 text-sm font-bold text-white transition hover:bg-pink-600 disabled:opacity-60"
                    >
                      {savingGovId ? 'Saving...' : 'Save Government ID Link'}
                    </button>

                    {user?.governmentIdImage && isValidGDriveUrl(user.governmentIdImage) && (
                      <a
                        href={user.governmentIdImage}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
                      >
                        Open current Drive link
                      </a>
                    )}
                  </div>

                  {govIdError && <p className="text-[12px] text-rose-500">{govIdError}</p>}
                  {govIdMessage && <p className="text-[12px] text-emerald-600">{govIdMessage}</p>}

                  {govIdLink && isValidGDriveUrl(govIdLink) && !previewError && (
                    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                      <img
                        src={convertGDriveUrl(govIdLink)}
                        alt="GDrive document preview"
                        onError={() => setPreviewError(true)}
                        className="h-44 w-full object-contain"
                      />
                    </div>
                  )}

                  {previewError && (
                    <div className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-[12px] text-rose-600">
                      Could not preview the document. Ensure the Drive file is shared as <strong>Anyone with the link can view</strong>.
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <DetailField label="Full Name" value={user.fullName} />
                  <DetailField label="Age" value={user.age ? `${user.age} Years Old` : null} />
                  <DetailField label="Gender" value={user.gender} />
                  <DetailField label="Marital Status" value={user.maritalStatus} />
                  <DetailField label="Mother Tongue" value={user.motherTongue} />
                  <DetailField label="Community / Subcaste" value={user.subcaste} />
                  <DetailField label="Hobbies" value={user.hobbies} />
                  <DetailField label="Interests" value={user.interests} />
                  <DetailField label="Family Details" value={user.familyDetails} />
                </div>
              </motion.div>
            )}

            {activeTab === 'faith' && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-5"
              >
                {user.favoriteBibleVerse && (
                  <div className="bg-gradient-to-r from-pink-500/5 to-purple-500/5 border border-pink-500/10 p-4.5 rounded-2xl text-xs space-y-2">
                    <span className="block text-[10px] font-bold text-pink-600 dark:text-pink-400 uppercase tracking-widest">Favorite Scripture</span>
                    <p className="italic text-slate-800 dark:text-slate-200 font-medium">"{user.favoriteBibleVerse}"</p>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <DetailField label="Denomination" value={user.denomination} colorClass="text-pink-600 dark:text-pink-400 font-extrabold" />
                  <DetailField label="Church Division" value={user.division} colorClass="text-blue-600 dark:text-blue-400 font-extrabold" />
                  <DetailField label="Faith Commitment" value={user.faithLevel} />
                  <DetailField label="Baptized SDA Member?" value={user.baptizedSdaMember} />
                  <DetailField label="Years in SDA" value={user.yearsAsSdaMember} />
                  <DetailField label="Religious Values Focus" value={user.religiousValues} />
                  <DetailField label="Sabbath Observance" value={user.sabbathObservance} />
                  <DetailField label="Prayer Frequency" value={user.prayerFrequency} />
                  <DetailField label="Ministry Involvement" value={user.customMinistryInvolvement || user.ministryInvolvement} />
                </div>
              </motion.div>
            )}

            {activeTab === 'lifestyle' && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <DetailField label="Dietary Preference" value={user.vegNonVeg} colorClass="text-emerald-600 dark:text-emerald-400 font-bold" />
                  <DetailField label="Drinks Alcohol?" value={user.drinks} />
                  <DetailField label="Smokes?" value={user.smoking} />
                  <DetailField label="Physical Status" value={user.physicalStatus} />
                  <DetailField label="Height" value={user.height} />
                  <DetailField label="Weight" value={user.weight} />
                  <DetailField label="Blood Group" value={user.bloodGroup} />
                  <DetailField label="Overall Health" value={user.overallHealth} />
                  <DetailField label="Exercise Habits" value={user.exerciseHabits} />
                  <DetailField label="Has Chronic Illness?" value={user.anyChronicIllness} />
                  {user.anyChronicIllness === 'Yes' && (
                    <div className="col-span-1 sm:col-span-2">
                      <DetailField label="Illness Details" value={user.chronicIllnessDetails} />
                    </div>
                  )}
                  <DetailField label="On Long-term Medication?" value={user.onLongTermMedication} />
                  {user.onLongTermMedication === 'Yes' && (
                    <div className="col-span-1 sm:col-span-2">
                      <DetailField label="Medication Details" value={user.medicationDetails} />
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {activeTab === 'education' && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <DetailField label="Highest Education" value={user.highestEducation || user.education} />
                  <DetailField label="School Name" value={user.schoolName} />
                  <DetailField label="College / University" value={user.collegeName} />
                  <DetailField label="Employed In" value={user.employedIn} />
                  <DetailField label="Occupation / Job" value={user.occupation || user.profession} colorClass="text-pink-600 dark:text-pink-400 font-extrabold" />
                  <DetailField label="Annual Income" value={user.annualIncome} />
                  <div className="col-span-1 sm:col-span-2">
                    <DetailField label="Work Location / City" value={user.workLocation || user.location} />
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'partner' && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-5"
              >
                {getPrefValue('partnerPreference') && (
                  <div>
                    <span className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Expectations Summary</span>
                    <p className="text-slate-700 dark:text-slate-350 text-sm italic mt-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-4 rounded-2xl leading-relaxed shadow-xs">
                      "{getPrefValue('partnerPreference')}"
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <DetailField label="Minimum Partner Age" value={getPrefValue('prefMinAge') ? `${getPrefValue('prefMinAge')} Years` : ''} />
                  <DetailField label="Maximum Partner Age" value={getPrefValue('prefMaxAge') ? `${getPrefValue('prefMaxAge')} Years` : ''} />
                  <DetailField label="Minimum Height" value={getPrefValue('prefMinHeight')} />
                  <DetailField label="Maximum Height" value={getPrefValue('prefMaxHeight')} />
                  <DetailField label="Faith Preference" value={getPrefValue('partnerFaithLevel')} />
                  <DetailField label="Education Preference" value={getPrefValue('partnerEducationPreference')} />
                  <DetailField label="Children Preference" value={getPrefValue('childrenPreference')} />
                  <div className="col-span-1 sm:col-span-2">
                    <DetailField 
                      label="Acceptable Marital Statuses" 
                      value={getPrefValue('acceptableMaritalStatus', true)} 
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>

      {/* Lightbox full-screen modal */}
      <AnimatePresence>
        {showLightbox && (
          <div 
            className="fixed inset-0 bg-slate-950/95 backdrop-blur-lg z-[100] flex items-center justify-center p-4"
            onClick={() => setShowLightbox(false)}
          >
            <button
              onClick={() => setShowLightbox(false)}
              className="absolute top-6 right-6 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shadow-lg transition-transform hover:scale-105 active:scale-95 cursor-pointer"
            >
              <X size={24} />
            </button>
            <motion.img
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.25 }}
              src={user.profilePhoto}
              alt={user.fullName}
              className="max-h-[90vh] max-w-[95vw] object-contain rounded-2xl shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default ProfileDetails;
