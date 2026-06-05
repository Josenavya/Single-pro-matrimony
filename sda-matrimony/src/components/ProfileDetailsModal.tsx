import React, { useState } from "react";
import { 
  X, ShieldCheck, Heart, MapPin, Send, Ban, AlertTriangle, 
  BookOpen, Briefcase, Activity, User, ZoomIn, Calendar, Star,
  Sparkles, HeartHandshake, Eye, CheckCircle2
} from "lucide-react";
import { Profile } from "../types";
import { useApp } from "../context/AppContext";
import { motion, AnimatePresence } from "motion/react";

interface ProfileDetailsModalProps {
  profile: Profile;
  onClose: () => void;
  curatedMatch?: any;
}

type TabType = 'about' | 'doctrinal' | 'education' | 'lifestyle' | 'partner';

export const ProfileDetailsModal: React.FC<ProfileDetailsModalProps> = ({
  profile,
  onClose,
  curatedMatch
}) => {
  const { 
    currentUser, 
    savedMatches, 
    toggleSaveMatch, 
    sendInterest, 
    sentInterests,
    acceptedInterests,
    blockUser,
    reportUser
  } = useApp();

  const [activeTab, setActiveTab] = useState<TabType>('about');
  const [showLightbox, setShowLightbox] = useState<boolean>(false);
  
  // Report Modal states inside the details view
  const [showReportModal, setShowReportModal] = useState<boolean>(false);
  const [reportReason, setReportReason] = useState<string>('Inaccurate Denomination / Faith Claims');
  const [reportDetails, setReportDetails] = useState<string>('');
  const [isSubmittingReport, setIsSubmittingReport] = useState<boolean>(false);

  const isFavorite = savedMatches.includes(profile.id);
  const isSent = sentInterests.includes(profile.id);
  const isConnected = acceptedInterests.includes(profile.id);
  const isUnavailable = ['deleted', 'banned', 'suspended', 'flagged'].includes(String(profile.status || '').toLowerCase());

  const handleReportSubmit = async () => {
    if (!reportDetails.trim()) {
      alert('Please explain the reason for your report.');
      return;
    }
    setIsSubmittingReport(true);
    try {
      await reportUser(profile.id, reportReason, reportDetails);
      alert(`Thank you. Your report against ${profile.fullName} has been submitted for admin review.`);
      setShowReportModal(false);
      setReportDetails('');
    } catch (error) {
      console.error("Failed to submit report:", error);
      alert("Failed to submit report. Please try again.");
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const handleBlockClick = async () => {
    if (window.confirm(`Are you sure you want to block ${profile.fullName}? You will no longer be visible to each other.`)) {
      try {
        await blockUser(profile.id);
        onClose();
        alert(`${profile.fullName} has been blocked.`);
      } catch (error) {
        console.error("Failed to block user:", error);
      }
    }
  };

  const handleSendInterestClick = async () => {
    if (isUnavailable) {
      alert('This profile is no longer available.');
      return;
    }
    if (isConnected) {
      alert('You already have an active connection with this member.');
      return;
    }
    try {
      const success = await sendInterest(profile.id);
      if (success) {
        alert(`Interest request sent prayerfully to ${profile.fullName}.`);
      }
    } catch (error) {
      console.error("Failed to send interest:", error);
    }
  };

  // Helper function to render a detail key-value block
  const DetailField = ({ label, value, colorClass = "text-slate-800" }: { label: string; value: any; colorClass?: string }) => {
    const isValEmpty = value === undefined || value === null || String(value).trim() === '' || String(value) === 'null' || String(value) === 'undefined';
    const displayValue = isValEmpty ? 'Not Specified' : String(value);
    return (
      <div className="bg-slate-50/50 border border-slate-100 p-3.5 rounded-2xl">
        <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">{label}</span>
        <span className={`font-bold text-xs mt-1 block ${isValEmpty ? 'text-slate-400 font-normal italic' : colorClass}`}>{displayValue}</span>
      </div>
    );
  };

  return (
    <>
      {/* Main Details Modal overlay */}
      <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="glass-card w-full max-w-4xl bg-white rounded-[32px] overflow-hidden shadow-2xl relative flex flex-col md:flex-row max-h-[90vh] border border-white/50"
        >
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-40 w-10 h-10 rounded-full bg-white/90 hover:bg-white flex items-center justify-center text-slate-800 shadow-lg hover:scale-105 active:scale-95 transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Left panel: Photo and Key stats */}
          <div className="relative md:w-2/5 flex-shrink-0 h-[38vh] md:h-auto bg-slate-950 flex flex-col justify-end group">
            {isUnavailable && (
              <div className="absolute inset-x-6 top-6 z-30 rounded-3xl border border-rose-200 bg-rose-50/90 p-4 text-sm text-rose-700 shadow-sm">
                <strong className="block font-semibold">Profile Unavailable</strong>
                <span>This member has been removed and cannot be contacted.</span>
              </div>
            )}
            {/* Aspect container displaying photo fully */}
            <img
              alt={profile.fullName}
              className="absolute inset-0 w-full h-full object-contain md:object-cover md:object-top"
              src={profile.image}
            />
            {/* Dark gradient overlay for bottom text legibility */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.75), rgba(0,0,0,0.35), transparent)' }}></div>
            
            {/* Click to expand hover indicator */}
            <div 
              onClick={() => setShowLightbox(true)}
              className="absolute inset-0 flex flex-col items-center justify-center bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity duration-300 cursor-zoom-in"
            >
              <div className="bg-white/20 backdrop-blur-md p-3 rounded-full border border-white/30 text-white mb-2 transform scale-75 group-hover:scale-100 transition-all duration-300">
                <ZoomIn className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold text-white tracking-wide">Click to view full photo</span>
            </div>

            {/* Quick stats floating on image */}
            <div className="relative p-6 text-white pointer-events-none z-10">
              {profile.verified && (
                <div className="mb-2 bg-emerald-500/90 text-white px-3 py-1 rounded-full flex items-center gap-1 text-[9px] font-extrabold uppercase tracking-widest shadow-md w-fit backdrop-blur-xs">
                  <CheckCircle2 className="w-3.5 h-3.5 fill-emerald-600 text-white" />
                  <span>SDA Verified</span>
                </div>
              )}
              <h2 className="font-serif text-3xl leading-tight" style={{ color: '#FFFFFF !important', textShadow: '0 2px 4px rgba(0,0,0,0.6)', fontWeight: 700 }}>{profile.fullName}</h2>
              <p className="text-sm font-sans mt-1" style={{ color: '#FFFFFF !important', textShadow: '0 1px 3px rgba(0,0,0,0.5)', fontWeight: 600 }}>
                {profile.age} Years Old • {profile.maritalStatus}
              </p>
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-sda-purple bg-white/95 drop-shadow-xs inline-block px-3 py-1 rounded-full mt-3 font-sans">
                {profile.gender} Member
              </p>
            </div>
          </div>

          {/* Right panel: Tabbed scrollable details */}
          <div className="md:w-3/5 flex flex-col h-[52vh] md:h-auto bg-[#fafbfc]">
            {/* Tab controls */}
            <div className="flex border-b border-slate-100 bg-slate-50/50 p-2 gap-1 overflow-x-auto shrink-0 select-none">
              {[
                { id: 'about', label: 'About & Bio', icon: User },
                { id: 'doctrinal', label: 'Faith & Beliefs', icon: BookOpen },
                { id: 'lifestyle', label: 'Lifestyle & Health', icon: Activity },
                { id: 'education', label: 'Career & College', icon: Briefcase },
                { id: 'partner', label: 'Preferences', icon: HeartHandshake }
              ].map(t => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    onClick={() => setActiveTab(t.id as TabType)}
                    className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                      activeTab === t.id
                        ? 'bg-gradient-to-r from-sda-blue to-sda-purple text-white shadow-md'
                        : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Scrollable details panel */}
            <div className="flex-1 p-6 md:p-8 overflow-y-auto space-y-6">
              
              {/* Curated match advisory banner */}
              {curatedMatch && (
                <div className="bg-gradient-to-br from-indigo-50/70 to-purple-50/40 border border-indigo-100/60 rounded-3xl p-5 space-y-2 shadow-xs">
                  <h5 className="text-[10px] font-extrabold text-indigo-950 uppercase tracking-widest flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-indigo-650 animate-pulse" />
                    <span>Matchmaker Curated Note</span>
                  </h5>
                  <p className="text-xs text-indigo-900 leading-relaxed italic">
                    "{curatedMatch.feedback?.notes || curatedMatch.feedback?.summary || 'Handselected by our administration based on outstanding doctrinal compatibility.'}"
                  </p>
                  {curatedMatch.compatibilityScore !== undefined && (
                    <div className="pt-1 flex items-center gap-2 text-[10px] font-semibold text-indigo-950">
                      <span>Verified Compatibility:</span>
                      <span className="px-2 py-0.5 bg-indigo-100/80 rounded-lg text-indigo-700 font-bold">{curatedMatch.compatibilityScore}%</span>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'about' && (
                <div className="space-y-5 animate-in fade-in duration-200">
                  {/* Christian Statement */}
                  <div>
                    <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-sda-purple" /> Personal Testimony
                    </span>
                    <p className="text-slate-700 text-sm italic mt-2 bg-white border border-slate-100 p-4 rounded-2xl leading-relaxed shadow-3xs">
                      "{profile.aboutMe || profile.bio || 'Active SDA member seeking connection based on biblical truth.'}"
                    </p>
                  </div>

                  {/* General details grid */}
                  <div className="grid grid-cols-2 gap-4">
                    <DetailField label="Full Name" value={profile.fullName} />
                    <DetailField label="Age" value={`${profile.age} Years Old`} />
                    <DetailField label="Gender" value={profile.gender} />
                    <DetailField label="Marital Status" value={profile.maritalStatus} />
                    <DetailField label="Mother Tongue" value={profile.motherTongue} />
                    <DetailField label="Community / Subcaste" value={profile.subcaste} />
                    <DetailField label="Hobbies" value={profile.hobbies} />
                    <DetailField label="Interests" value={profile.interests} />
                  </div>
                </div>
              )}

              {activeTab === 'doctrinal' && (
                <div className="space-y-5 animate-in fade-in duration-200">
                  {/* Scripture verse */}
                  {profile.favoriteBibleVerse && (
                    <div className="bg-gradient-to-r from-sda-blue/5 to-sda-purple/5 border border-sda-blue/10 p-4.5 rounded-2xl text-xs space-y-2">
                      <span className="block text-[10px] font-bold text-sda-blue uppercase tracking-widest">Favorite Scripture</span>
                      <p className="italic text-slate-800 font-medium">"{profile.favoriteBibleVerse}"</p>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <DetailField label="Denomination" value={profile.denomination} colorClass="text-sda-purple font-extrabold" />
                    <DetailField label="Church Division" value={profile.division} colorClass="text-sda-blue font-extrabold" />
                    <DetailField label="Faith Commitment" value={profile.faithLevel} />
                    <DetailField label="Baptized SDA Member?" value={profile.baptizedSdaMember} />
                    <DetailField label="Years in SDA" value={profile.yearsAsSdaMember} />
                    <DetailField label="Religious Values Focus" value={profile.religiousValues} />
                  </div>
                </div>
              )}

              {activeTab === 'lifestyle' && (
                <div className="space-y-5 animate-in fade-in duration-200">
                  <div className="grid grid-cols-2 gap-4">
                    <DetailField label="Dietary Preference" value={profile.vegNonVeg} colorClass="text-emerald-600 font-bold" />
                    <DetailField label="Drinks Alcohol?" value={profile.drinks} />
                    <DetailField label="Smokes?" value={profile.smoking} />
                    <DetailField label="Physical Status" value={profile.physicalStatus} />
                    <DetailField label="Height" value={profile.height} />
                    <DetailField label="Weight" value={profile.weight} />
                    <DetailField label="Blood Group" value={profile.bloodGroup} />
                    <DetailField label="Overall Health" value={profile.overallHealth} />
                    <DetailField label="Exercise Habits" value={profile.exerciseHabits} />
                    <DetailField label="Has Chronic Illness?" value={profile.anyChronicIllness} />
                    {profile.anyChronicIllness === 'Yes' && (
                      <div className="col-span-2">
                        <DetailField label="Illness Details" value={profile.chronicIllnessDetails} />
                      </div>
                    )}
                    <DetailField label="On Long-term Medication?" value={profile.onLongTermMedication} />
                    {profile.onLongTermMedication === 'Yes' && (
                      <div className="col-span-2">
                        <DetailField label="Medication Details" value={profile.medicationDetails} />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'education' && (
                <div className="space-y-5 animate-in fade-in duration-200">
                  <div className="grid grid-cols-2 gap-4">
                    <DetailField label="Highest Education" value={profile.highestEducation} />
                    <DetailField label="School Name" value={profile.schoolName} />
                    <DetailField label="College / University" value={profile.collegeName} />
                    <DetailField label="Employed In" value={profile.employedIn} />
                    <DetailField label="Occupation / Job" value={profile.occupation} colorClass="text-sda-blue font-extrabold" />
                    <DetailField label="Annual Income" value={profile.annualIncome} />
                    <div className="col-span-2">
                      <DetailField label="Work Location / City" value={profile.workLocation} />
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'partner' && (
                <div className="space-y-5 animate-in fade-in duration-200">
                  {profile.partnerPreference && (
                    <div>
                      <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Expectations Summary</span>
                      <p className="text-slate-700 text-sm italic mt-2 bg-white border border-slate-100 p-4 rounded-2xl leading-relaxed shadow-3xs">
                        "{profile.partnerPreference}"
                      </p>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <DetailField label="Minimum Partner Age" value={profile.prefMinAge ? `${profile.prefMinAge} Years` : ''} />
                    <DetailField label="Maximum Partner Age" value={profile.prefMaxAge ? `${profile.prefMaxAge} Years` : ''} />
                    <DetailField label="Minimum Height" value={profile.prefMinHeight} />
                    <DetailField label="Maximum Height" value={profile.prefMaxHeight} />
                    <DetailField label="Faith Preference" value={profile.partnerFaithLevel} />
                    <DetailField label="Education Preference" value={profile.partnerEducationPreference} />
                    <DetailField label="Children Preference" value={profile.childrenPreference} />
                    <div className="col-span-2">
                      <DetailField 
                        label="Acceptable Marital Statuses" 
                        value={Array.isArray(profile.acceptableMaritalStatus) ? profile.acceptableMaritalStatus.join(', ') : profile.acceptableMaritalStatus} 
                      />
                    </div>
                  </div>
                </div>
              )}

            </div>

            {/* Action footer */}
            <div className="border-t border-slate-100 p-6 bg-white flex flex-wrap gap-2.5 shrink-0">
              <button
                onClick={handleSendInterestClick}
                disabled={isSent || isConnected || isUnavailable}
                className={`flex-1 font-bold py-3 px-6 rounded-2xl text-xs transition-all text-center flex items-center justify-center gap-1.5 shadow ${
                  isSent || isConnected || isUnavailable
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none border border-slate-200'
                    : 'bg-gradient-to-r from-sda-blue to-sda-purple hover:opacity-95 text-white hover:scale-[1.01] active:scale-[0.98]'
                }`}
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSent ? 'Interest Request Sent' : isConnected ? 'Connected' : isUnavailable ? 'Profile Unavailable' : 'Connect Prayerfully'}</span>
              </button>
              

              <button
                onClick={handleBlockClick}
                className="px-4 py-3 border border-slate-200 hover:bg-slate-100 text-slate-600 font-bold rounded-2xl text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer active:scale-95"
                title="Block member"
              >
                <Ban className="w-4 h-4 text-slate-500" />
                <span>Block</span>
              </button>

              <button
                onClick={() => setShowReportModal(true)}
                className="px-4 py-3 border border-rose-100 hover:bg-rose-50/50 text-rose-600 font-bold rounded-2xl text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer active:scale-95"
                title="Report profile"
              >
                <AlertTriangle className="w-4 h-4 text-rose-500" />
                <span>Report</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Full-Screen uncropped photo Lightbox modal */}
      <AnimatePresence>
        {showLightbox && (
          <div 
            className="fixed inset-0 bg-slate-950/95 backdrop-blur-lg z-[100] flex items-center justify-center p-4"
            onClick={() => setShowLightbox(false)}
          >
            <button
              onClick={() => setShowLightbox(false)}
              className="absolute top-6 right-6 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shadow-lg transition-transform hover:scale-105 active:scale-95"
            >
              <X className="w-6 h-6" />
            </button>
            <motion.img
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.25 }}
              src={profile.image}
              alt={profile.fullName}
              className="max-h-[90vh] max-w-[95vw] object-contain rounded-2xl shadow-2xl"
              onClick={(e) => e.stopPropagation()} // Prevent closing lightbox when clicking on photo
            />
          </div>
        )}
      </AnimatePresence>

      {/* Embedded Report Modal */}
      <AnimatePresence>
        {showReportModal && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-md z-[60] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-md rounded-3xl overflow-hidden shadow-2xl relative p-6 border border-slate-100 space-y-4"
            >
              <button
                onClick={() => {
                  setShowReportModal(false);
                  setReportDetails('');
                }}
                className="absolute top-4 right-4 z-15 w-8 h-8 rounded-full bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-800"
              >
                <X className="w-4 h-4" />
              </button>

              <div>
                <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-rose-500" />
                  <span>Report Profile</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Help us maintain a safe community. Report {profile.fullName} if their profile violates guidelines.
                </p>
              </div>

              <div className="space-y-3.5 font-sans">
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    Reason Category
                  </label>
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-sda-blue rounded-xl p-3 text-xs outline-none focus:ring-2 focus:ring-sda-blue/10 font-sans font-semibold"
                  >
                    <option value="Inaccurate Denomination / Faith Claims">Inaccurate Denomination / Faith Claims</option>
                    <option value="Inappropriate Profile Content">Inappropriate Profile Content</option>
                    <option value="Suspicious / Scammer Behavior">Suspicious / Scammer Behavior</option>
                    <option value="Commercial Solicitation / Spam">Commercial Solicitation / Spam</option>
                  </select>
                </div>

                <div className="space-y-1 font-sans">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    Details & Evidence
                  </label>
                  <textarea
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    placeholder="Provide specific details about why you are reporting this member..."
                    className="w-full h-28 bg-slate-50 border border-slate-200 focus:border-sda-blue rounded-xl p-3 text-xs outline-none focus:ring-2 focus:ring-sda-blue/10 font-semibold font-sans resize-none placeholder-slate-400"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={handleReportSubmit}
                  disabled={isSubmittingReport}
                  className="flex-grow bg-rose-600 hover:bg-rose-700 disabled:bg-rose-450 text-white font-bold py-3 rounded-xl text-xs shadow-md transition-colors"
                >
                  {isSubmittingReport ? 'Submitting...' : 'Submit Official Report'}
                </button>
                <button
                  onClick={() => {
                    setShowReportModal(false);
                    setReportDetails('');
                  }}
                  className="px-5 py-3 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-xs"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
