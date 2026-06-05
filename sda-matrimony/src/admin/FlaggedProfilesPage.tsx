import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, onSnapshot, doc, getDoc } from 'firebase/firestore';
import { ShieldAlert, Check, X, Info, User, AlertCircle, RefreshCw } from 'lucide-react';
import { profileModerationService } from '../services/profileModerationService';

interface ModerationResult {
  uid: string;
  authenticityScore: number;
  suspicionScore: number;
  aiFlags: string[];
  profileCompleteness: number;
  adminReviewRequired: boolean;
  reviewedByAdmin: boolean;
  createdAt: string;
  userName?: string;
  userEmail?: string;
}

const FlaggedProfilesPage: React.FC = () => {
  const [flaggedProfiles, setFlaggedProfiles] = useState<ModerationResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProfile, setSelectedProfile] = useState<ModerationResult | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    // Listen for profiles that require admin review and haven't been reviewed yet
    const q = query(collection(db, 'profileModeration'));
    
    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const results: ModerationResult[] = [];
      
      for (const moderationDoc of snapshot.docs) {
        const data = moderationDoc.data() as ModerationResult;
        
        // Only show those that need review and are not yet reviewed
        if (data.adminReviewRequired && !data.reviewedByAdmin) {
          // Fetch user details to show name/email
          try {
            const userSnap = await getDoc(doc(db, 'users', moderationDoc.id));
            const userData = userSnap.exists() ? userSnap.data() : {};
            results.push({
              ...data,
              userName: userData.fullName || 'Unknown User',
              userEmail: userData.email || 'Not Specified'
            });
          } catch (e) {
            results.push(data);
          }
        }
      }
      
      setFlaggedProfiles(results);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleAction = async (uid: string, status: 'approved' | 'rejected') => {
    const success = await profileModerationService.adminReviewProfile(uid, status, 'system-admin');
    if (success) {
      setToast(`Profile ${status} successfully.`);
      setSelectedProfile(null);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const getScoreColor = (score: number) => {
    if (score > 70) return 'text-emerald-600 bg-emerald-50 border-emerald-100';
    if (score > 40) return 'text-amber-600 bg-amber-50 border-amber-100';
    return 'text-red-600 bg-red-50 border-red-100';
  };

  return (
    <div className="min-h-[calc(100vh-80px)] bg-slate-50/50 p-6 md:p-10 font-sans">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-12 h-12 rounded-2xl bg-red-100 flex items-center justify-center text-red-600">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Authenticity Moderation</h1>
            <p className="text-sm text-slate-500">Review profiles flagged by AI for suspicious patterns or incomplete data.</p>
          </div>
        </div>

        {toast && (
          <div className="fixed top-24 right-10 z-50 bg-slate-800 text-white px-6 py-3 rounded-xl shadow-2xl animate-in fade-in slide-in-from-top-4">
            <p className="text-sm font-bold">{toast}</p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* List Section */}
          <div className="lg:col-span-4 space-y-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest px-2">Flagged Queue ({flaggedProfiles.length})</h3>
            
            {loading ? (
              <div className="flex items-center justify-center py-10 text-slate-400">
                <RefreshCw className="w-6 h-6 animate-spin" />
              </div>
            ) : flaggedProfiles.length === 0 ? (
              <div className="bg-white rounded-3xl p-8 text-center border border-slate-100 shadow-sm">
                <p className="text-sm text-slate-500">No profiles currently flagged for review.</p>
              </div>
            ) : (
              flaggedProfiles.map(profile => (
                <button
                  key={profile.uid}
                  onClick={() => setSelectedProfile(profile)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all ${
                    selectedProfile?.uid === profile.uid 
                      ? 'bg-white border-red-200 shadow-md ring-2 ring-red-50' 
                      : 'bg-white/60 border-slate-100 hover:border-slate-200'
                  }`}
                >
                  <p className="font-bold text-slate-800 text-sm truncate">{profile.userName}</p>
                  <p className="text-[10px] text-slate-400 truncate mb-2">{profile.userEmail}</p>
                  <div className="flex items-center justify-between">
                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${getScoreColor(profile.authenticityScore)}`}>
                      Authenticity: {profile.authenticityScore}%
                    </span>
                    <span className="text-[9px] font-bold text-red-500 bg-red-50 px-2 py-0.5 rounded-full">
                      Flags: {profile.aiFlags.length}
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Details Section */}
          <div className="lg:col-span-8">
            {selectedProfile ? (
              <div className="bg-white rounded-[32px] border border-slate-100 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                <div className="p-8 border-b border-slate-50 flex justify-between items-start">
                  <div className="flex gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
                      <User className="w-8 h-8" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-slate-800">{selectedProfile.userName}</h2>
                      <p className="text-sm text-slate-500">{selectedProfile.userEmail}</p>
                      <div className="flex gap-2 mt-2">
                        <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-bold">UID: {selectedProfile.uid}</span>
                        <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-bold">Flagged: {new Date(selectedProfile.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleAction(selectedProfile.uid, 'approved')}
                      className="bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white px-6 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-2 border border-emerald-100"
                    >
                      <Check className="w-4 h-4" /> Approve
                    </button>
                    <button
                      onClick={() => handleAction(selectedProfile.uid, 'rejected')}
                      className="bg-red-50 text-red-600 hover:bg-red-600 hover:text-white px-6 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-2 border border-red-100"
                    >
                      <X className="w-4 h-4" /> Reject
                    </button>
                  </div>
                </div>

                <div className="p-8 grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Authenticity</p>
                    <p className={`text-2xl font-black ${getScoreColor(selectedProfile.authenticityScore).split(' ')[0]}`}>
                      {selectedProfile.authenticityScore}%
                    </p>
                  </div>
                  <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Suspicion Index</p>
                    <p className="text-2xl font-black text-red-600">
                      {selectedProfile.suspicionScore}%
                    </p>
                  </div>
                  <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Completeness</p>
                    <p className="text-2xl font-black text-sda-blue">
                      {selectedProfile.profileCompleteness}%
                    </p>
                  </div>
                </div>

                <div className="px-8 pb-8">
                  <h4 className="text-xs font-bold text-slate-800 flex items-center gap-2 mb-4">
                    <AlertCircle className="w-4 h-4 text-red-500" />
                    AI MODERATION FLAGS ({selectedProfile.aiFlags.length})
                  </h4>
                  <div className="space-y-2">
                    {selectedProfile.aiFlags.map((flag, i) => (
                      <div key={i} className="flex gap-3 p-3 bg-red-50/50 border border-red-100 rounded-xl text-xs font-medium text-red-700">
                        <span className="w-5 h-5 bg-red-100 rounded-full flex items-center justify-center shrink-0">!</span>
                        <p>{flag}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mx-8 mb-8 p-4 bg-amber-50 border border-amber-100 rounded-2xl flex gap-3 text-xs text-amber-700 items-center">
                  <Info className="w-5 h-5 shrink-0" />
                  <p>Authenticity scores below 50% generally indicate placeholder data, suspicious names, or lack of Christian-specific keywords in descriptions.</p>
                </div>
              </div>
            ) : (
              <div className="h-full min-h-[400px] bg-white/40 border-2 border-dashed border-slate-200 rounded-[32px] flex flex-col items-center justify-center text-slate-400">
                <User className="w-12 h-12 mb-4 opacity-20" />
                <p className="text-sm font-medium">Select a flagged profile to see moderation details</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FlaggedProfilesPage;
