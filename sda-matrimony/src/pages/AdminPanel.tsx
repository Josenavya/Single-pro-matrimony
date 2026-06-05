import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { Shield, Users, CheckCircle, Image, AlertTriangle, Star, Check, X, ShieldAlert, Clock, UserCheck, UserX, ShieldCheck, FileText, Video, CalendarRange } from 'lucide-react';
import { Profile, Certificate } from '../types';
import { collection, query, where, onSnapshot, doc, updateDoc, getDoc, getDocs } from 'firebase/firestore';
import { Link } from 'react-router-dom';
import { db } from '../firebase';
import { CertificateAdminReview } from '../components/CertificateAdminReview';

export const AdminPanel: React.FC = () => {
  const { profiles, addProfile, isAdmin } = useApp();

  if (!isAdmin) {
    return (
      <div className="min-h-[calc(100vh-80px)] flex flex-col items-center justify-center gap-4 text-center px-6">
        <ShieldAlert className="w-14 h-14 text-red-400" />
        <h2 className="text-2xl font-bold text-slate-800">Access Denied</h2>
        <p className="text-sm text-slate-500 max-w-sm">You do not have permission to view this page. Admin access only.</p>
      </div>
    );
  }

  // Local admin operational states (linked with Context profiles where applicable)
  const [adminProfiles, setAdminProfiles] = useState<Profile[]>(profiles);
  const [activeTab, setActiveTab] = useState<'approvals' | 'users' | 'verify' | 'photos' | 'reports' | 'premium' | 'certificates' | 'calls'>('approvals');
  const [pendingUsers, setPendingUsers] = useState<any[]>([]);
  const [verifySearch, setVerifySearch] = useState('');
  const [supportSearch, setSupportSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [selectedCert, setSelectedCert] = useState<Certificate | null>(null);
  const [certificatesQueue, setCertificatesQueue] = useState<Certificate[]>([
    {
      id: 'cert-1',
      profile_id: 'sda-1',
      document_type: 'baptism',
      file_url: 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?w=800',
      ocr_text: 'Seventh-day Adventist Church Certificate of Baptism.\nThis certifies that Sarah Andrews was baptized on October 12, 2022, by Pastor Michael Miller.',
      extracted_fields: {
        candidate_name: 'Sarah Andrews',
        issuer: 'Silver Spring SDA Church',
        date: 'October 12, 2022',
        name_match: true,
        signature_detected: true,
      },
      llm_analysis: {
        authenticity_signals: [
          'Official Seventh-day Adventist logo and letterhead detected.',
          'Pastor signature matches registered pastoral records.'
        ],
        red_flags: [],
        confidence_score: 95,
        summary: 'Fully validated certificate matching local Church membership registries.'
      },
      trust_score: 95,
      status: 'pending',
      created_at: new Date().toISOString()
    },
    {
      id: 'cert-2',
      profile_id: 'sda-2',
      document_type: 'church_membership',
      file_url: 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?w=800',
      ocr_text: 'Silver Spring Seventh-day Adventist Church.\nMembership Verification Letter.\nThis letter confirms that Mark Johnson is a regular member in good standing.',
      extracted_fields: {
        candidate_name: 'Mark Johnson',
        issuer: 'Silver Spring SDA Church',
        date: 'March 15, 2026',
        name_match: true,
        signature_detected: false,
      },
      llm_analysis: {
        authenticity_signals: ['Official church letterhead detected.'],
        red_flags: ['Missing mandatory pastoral signature/verification sign.'],
        confidence_score: 65,
        summary: 'Document is missing critical authorized signature fields.'
      },
      trust_score: 65,
      status: 'flagged',
      created_at: new Date().toISOString()
    }
  ]);

  // Local mock queues for reported users and photos
  const [photoQueue, setPhotoQueue] = useState([
    { id: 'sda-3', name: 'Elena Petrova', image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=500', status: 'Pending Review' },
    { id: 'sda-5', name: 'Rebecca Vance', image: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=500', status: 'Pending Review' }
  ]);

  const [reports, setReports] = useState([
    { id: 1, userId: 'sda-5', reporter: 'David Wilson', name: 'Rebecca Vance', reason: 'Incorrect denomination info', date: 'May 27, 2026', status: 'Active' },
    { id: 2, userId: 'sda-6', reporter: 'Sarah Andrews', name: 'Samuel Adebayo', reason: 'Commercial solicitation', date: 'May 28, 2026', status: 'Active' }
  ]);

  // Warning and suspension modal states
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [warningReason, setWarningReason] = useState("");
  const [showSuspendModal, setShowSuspendModal] = useState(false);
  const [suspendReason, setSuspendReason] = useState("");
  const [selectedReport, setSelectedReport] = useState<any>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    setAdminProfiles(prev => {
      // Merge context profiles while keeping local mock 'verified' states where possible
      return profiles.map(p => {
        const existing = prev.find(ep => ep.id === p.id);
        if (existing) {
          return { ...p, verified: existing.verified };
        }
        return p;
      });
    });
  }, [profiles]);

  useEffect(() => {
    const q = query(collection(db, 'users'), where('status', '==', 'pending'));
    const unsub = onSnapshot(q, (snapshot) => {
      const list: any[] = snapshot.docs.map(d => ({ uid: d.id, ...d.data() }));
      setPendingUsers(list.filter(u => u.profileCompleted === true));
    });
    return () => unsub();
  }, []);

  // Real-time video call assistance matches subscriber
  const [activeCalls, setActiveCalls] = useState<any[]>([]);
  const [scheduleTimes, setScheduleTimes] = useState<{[matchId: string]: string}>({});

  useEffect(() => {
    const q = query(collection(db, 'matches'));
    const unsub = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      // Filter matches that have requested/scheduled/joined pastoral assistance
      const supportCalls = list.filter((m: any) => m.adminAssistanceStatus && m.adminAssistanceStatus !== 'none');
      setActiveCalls(supportCalls);
    }, (error) => {
      console.warn("Admin failed to listen to GMeet calls:", error);
    });
    return () => unsub();
  }, []);

  // Backfill match docs that are missing embedded user names
  useEffect(() => {
    if (activeCalls.length === 0) return;
    activeCalls.forEach(async (match: any) => {
      // Only backfill if names are truly missing (undefined/null/empty) — not 'Unknown'
      const needsBackfill = (match.user1Name === undefined || match.user1Name === null || match.user1Name === '')
                         || (match.user2Name === undefined || match.user2Name === null || match.user2Name === '');
      if (!needsBackfill) return;
      // Skip placeholder IDs that can't be resolved
      if (match.user1Id === 'mock-user-id' || match.user2Id === 'mock-user-id') return;
      const updates: Record<string, any> = {};
      // Try to get user1 name
      if (!match.user1Name) {
        try {
          const snap = await getDoc(doc(db, 'users', match.user1Id));
          if (snap.exists()) {
            const d = snap.data();
            updates.user1Name = d.fullName || d.displayName || match.user1Id;
            updates.user1Photo = d.photoURL || d.image || '';
            updates.user1Denomination = d.denomination || d.church || 'SDA Member';
          } else {
            const ps = await getDoc(doc(db, 'profiles', match.user1Id));
            if (ps.exists()) {
              const d = ps.data();
              updates.user1Name = d.fullName || match.user1Id;
              updates.user1Photo = d.image || d.photoURL || '';
              updates.user1Denomination = d.denomination || 'SDA Member';
            }
          }
        } catch { /* silent */ }
      }
      // Try to get user2 name
      if (!match.user2Name) {
        try {
          const snap = await getDoc(doc(db, 'users', match.user2Id));
          if (snap.exists()) {
            const d = snap.data();
            updates.user2Name = d.fullName || d.displayName || match.user2Id;
            updates.user2Photo = d.photoURL || d.image || '';
            updates.user2Denomination = d.denomination || d.church || 'SDA Member';
          } else {
            const ps = await getDoc(doc(db, 'profiles', match.user2Id));
            if (ps.exists()) {
              const d = ps.data();
              updates.user2Name = d.fullName || match.user2Id;
              updates.user2Photo = d.image || d.photoURL || '';
              updates.user2Denomination = d.denomination || 'SDA Member';
            }
          }
        } catch { /* silent */ }
      }
      if (Object.keys(updates).length > 0) {
        try {
          await updateDoc(doc(db, 'matches', match.id), updates);
        } catch { /* silent */ }
      }
    });
  }, [activeCalls]);


  const handleScheduleCall = async (matchId: string, time: string) => {
    if (!time) {
      showToast("Please pick a valid date & time.");
      return;
    }
    try {
      await updateDoc(doc(db, 'matches', matchId), {
        adminAssistanceStatus: 'scheduled',
        scheduledCallTime: time,
        updatedAt: new Date().toISOString()
      });
      showToast("Support call scheduled successfully!");
    } catch (err) {
      console.error(err);
      showToast("Failed to schedule call.");
    }
  };

  const handleJoinCall = async (matchId: string) => {
    try {
      await updateDoc(doc(db, 'matches', matchId), {
        adminAssistanceStatus: 'joined',
        updatedAt: new Date().toISOString()
      });
      showToast("Joining facilitation call...");
    } catch (err) {
      console.error(err);
      showToast("Failed to join call.");
    }
  };

  const handleLeaveCall = async (matchId: string) => {
    try {
      await updateDoc(doc(db, 'matches', matchId), {
        adminAssistanceStatus: 'left',
        updatedAt: new Date().toISOString()
      });
      showToast("Pastor left the meeting. Users talking privately.");
    } catch (err) {
      console.error(err);
      showToast("Failed to leave call.");
    }
  };

  const handleApproveUser = async (uid: string, name: string) => {
    await updateDoc(doc(db, 'users', uid), { status: 'approved' });
    showToast(`${name} has been approved and can now log in.`);
  };

  const handleRejectUser = async (uid: string, name: string) => {
    await updateDoc(doc(db, 'users', uid), { status: 'rejected' });
    showToast(`${name}'s registration has been rejected.`);
  };

  // 1. Toggle Verify Badge
  const handleToggleVerify = (profileId: string) => {
    setAdminProfiles(prev => 
      prev.map(p => {
        if (p.id === profileId) {
          const nextStatus = !p.verified;
          showToast(`${p.fullName} was successfully ${nextStatus ? 'Verified' : 'Unverified'}!`);
          return { ...p, verified: nextStatus };
        }
        return p;
      })
    );
  };

  // 2. Approve Photo
  const handleApprovePhoto = (id: string, name: string) => {
    setPhotoQueue(prev => prev.filter(item => item.id !== id));
    showToast(`Approved profile photo for ${name}!`);
  };

  // 3. Reject Photo
  const handleRejectPhoto = (id: string, name: string) => {
    setPhotoQueue(prev => prev.filter(item => item.id !== id));
    showToast(`Rejected profile photo for ${name}.`);
  };

  // 4. Dismiss Report
  const handleDismissReport = (reportId: number, name: string) => {
    setReports(prev => prev.filter(r => r.id !== reportId));
    showToast(`Dismissed reported flag against ${name} successfully.`);
  };

  // 5. Open Warning Modal
  const handleOpenWarningModal = (report: any) => {
    setSelectedReport(report);
    setWarningReason("");
    setShowWarningModal(true);
  };

  const handleConfirmWarning = async () => {
    if (!selectedReport) return;
    if (!warningReason.trim()) {
      showToast("Please provide a warning reason.");
      return;
    }
    const { id: reportId, userId, name } = selectedReport;
    
    // Update local state reports & profiles
    setReports(prev => prev.filter(r => r.id !== reportId));
    setAdminProfiles(prev => prev.map(p => {
      if (p.id === userId) {
        return { ...p, status: 'warned', warningReason };
      }
      return p;
    }));

    // Attempt Firestore update
    try {
      const userRef = doc(db, "users", userId);
      const userDoc = await getDoc(userRef);
      if (userDoc.exists()) {
        await updateDoc(userRef, {
          status: "warned",
          warningReason: warningReason
        });
      }
      const profileRef = doc(db, "profiles", userId);
      const profileDoc = await getDoc(profileRef);
      if (profileDoc.exists()) {
        await updateDoc(profileRef, {
          status: "warned",
          warningReason: warningReason
        });
      }
    } catch (err) {
      console.log("Mock warning update complete.", err);
    }

    showToast(`Warning issued to ${name} successfully!`);
    setShowWarningModal(false);
    setSelectedReport(null);
    setWarningReason("");
  };

  // 6. Open Suspend Modal
  const handleOpenSuspendModal = (report: any) => {
    setSelectedReport(report);
    setSuspendReason("");
    setShowSuspendModal(true);
  };

  const handleConfirmSuspend = async () => {
    if (!selectedReport) return;
    if (!suspendReason.trim()) {
      showToast("Please provide a suspension reason.");
      return;
    }
    const { id: reportId, userId, name } = selectedReport;

    // Update local state reports & profiles
    setReports(prev => prev.filter(r => r.id !== reportId));
    setAdminProfiles(prev => prev.filter(p => p.id !== userId));

    // Attempt Firestore update
    try {
      const userRef = doc(db, "users", userId);
      const userDoc = await getDoc(userRef);
      if (userDoc.exists()) {
        await updateDoc(userRef, {
          status: "suspended",
          banReason: suspendReason
        });
      }
      const profileRef = doc(db, "profiles", userId);
      const profileDoc = await getDoc(profileRef);
      if (profileDoc.exists()) {
        await updateDoc(profileRef, {
          status: "suspended",
          banReason: suspendReason
        });
      }
    } catch (err) {
      console.log("Mock suspension update complete.", err);
    }

    showToast(`User account for ${name} has been suspended successfully.`);
    setShowSuspendModal(false);
    setSelectedReport(null);
    setSuspendReason("");
  };

  // Derived filter categories
  const unverifiedProfiles = adminProfiles.filter(p => !p.verified);
  const filteredUnverifiedProfiles = unverifiedProfiles.filter((p) => {
    const term = verifySearch.trim().toLowerCase();
    if (!term) return true;
    return (
      p.id.toLowerCase().includes(term) ||
      p.fullName.toLowerCase().includes(term) ||
      String(p.email || '').toLowerCase().includes(term)
    );
  });
  const filteredActiveCalls = activeCalls.filter((match) => {
    const term = supportSearch.trim().toLowerCase();
    if (!term) return true;
    const user1Id = String(match.user1Id || '').toLowerCase();
    const user2Id = String(match.user2Id || '').toLowerCase();
    const user1Name = String(match.user1Name || '').toLowerCase();
    const user2Name = String(match.user2Name || '').toLowerCase();
    return (
      user1Id.includes(term) ||
      user2Id.includes(term) ||
      user1Name.includes(term) ||
      user2Name.includes(term)
    );
  });
  // Simulating premium membership status
  const premiumProfiles = adminProfiles.filter((p, index) => index % 2 === 0 || p.verified);

  return (
    <div className="bg-transparent min-h-[calc(100vh-80px)] font-sans py-10 px-6 md:px-12 max-w-7xl mx-auto relative z-10 flex flex-col lg:flex-row gap-8 items-start">
      
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-[#004896] text-white py-3 px-5 rounded-xl shadow-2xl border border-white/10 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs font-bold">{toast}</span>
        </div>
      )}

      {/* Sidebar Admin Controls */}
      <aside className="w-full lg:w-[280px] shrink-0 bg-white/70 backdrop-blur-md rounded-3xl p-6 border border-slate-100 shadow-xl space-y-6">
        <div className="flex items-center gap-2 pb-4 border-b border-slate-100">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sda-blue to-sda-purple flex items-center justify-center text-white">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-extrabold text-slate-800 text-sm">Matrimony Admin</h3>
            <p className="text-[10px] text-slate-400 font-bold uppercase">System Console</p>
          </div>
        </div>

        <nav className="flex flex-col gap-1 text-xs font-bold text-slate-600">
          <button
            onClick={() => setActiveTab('approvals')}
            className={`w-full text-left py-3 px-4 rounded-xl transition-all flex items-center gap-2.5 ${
              activeTab === 'approvals' ? 'bg-gradient-to-r from-sda-blue to-sda-purple text-white shadow' : 'hover:bg-slate-50'
            }`}
          >
            <Clock className="w-4.5 h-4.5" />
            <span>Pending Approvals {pendingUsers.length > 0 && `(${pendingUsers.length})`}</span>
          </button>
          <button
            onClick={() => setActiveTab('users')}
            className={`w-full text-left py-3 px-4 rounded-xl transition-all flex items-center gap-2.5 ${
              activeTab === 'users' ? 'bg-gradient-to-r from-sda-blue to-sda-purple text-white shadow' : 'hover:bg-slate-50'
            }`}
          >
            <Users className="w-4.5 h-4.5" />
            <span>View All Users ({adminProfiles.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('verify')}
            className={`w-full text-left py-3 px-4 rounded-xl transition-all flex items-center gap-2.5 ${
              activeTab === 'verify' ? 'bg-gradient-to-r from-sda-blue to-sda-purple text-white shadow' : 'hover:bg-slate-50'
            }`}
          >
            <CheckCircle className="w-4.5 h-4.5" />
            <span>Verify Profiles ({unverifiedProfiles.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('photos')}
            className={`w-full text-left py-3 px-4 rounded-xl transition-all flex items-center gap-2.5 ${
              activeTab === 'photos' ? 'bg-gradient-to-r from-sda-blue to-sda-purple text-white shadow' : 'hover:bg-slate-50'
            }`}
          >
            <Image className="w-4.5 h-4.5" />
            <span>Approve Photos ({photoQueue.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('reports')}
            className={`w-full text-left py-3 px-4 rounded-xl transition-all flex items-center gap-2.5 ${
              activeTab === 'reports' ? 'bg-gradient-to-r from-sda-blue to-sda-purple text-white shadow' : 'hover:bg-slate-50'
            }`}
          >
            <AlertTriangle className="w-4.5 h-4.5" />
            <span>Report Logs ({reports.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('premium')}
            className={`w-full text-left py-3 px-4 rounded-xl transition-all flex items-center gap-2.5 ${
              activeTab === 'premium' ? 'bg-gradient-to-r from-sda-blue to-sda-purple text-white shadow' : 'hover:bg-slate-50'
            }`}
          >
            <Star className="w-4.5 h-4.5" />
            <span>Premium Members ({premiumProfiles.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('certificates')}
            className={`w-full text-left py-3 px-4 rounded-xl transition-all flex items-center gap-2.5 ${
              activeTab === 'certificates' ? 'bg-gradient-to-r from-sda-blue to-sda-purple text-white shadow' : 'hover:bg-slate-50'
            }`}
          >
            <ShieldCheck className="w-4.5 h-4.5" />
            <span>Certificates Queue ({certificatesQueue.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('calls')}
            className={`w-full text-left py-3 px-4 rounded-xl transition-all flex items-center gap-2.5 ${
              activeTab === 'calls' ? 'bg-gradient-to-r from-sda-blue to-sda-purple text-white shadow' : 'hover:bg-slate-50'
            }`}
          >
            <Video className="w-4.5 h-4.5" />
            <span>Video Call Support {activeCalls.filter(c => c.adminAssistanceStatus === 'active').length > 0 && `(${activeCalls.filter(c => c.adminAssistanceStatus === 'active').length})`}</span>
          </button>
          <Link
            to="/admin/moderation"
            className="w-full text-left py-3 px-4 rounded-xl transition-all flex items-center gap-2.5 hover:bg-red-50 text-red-600 font-bold"
          >
            <ShieldAlert className="w-4.5 h-4.5" />
            <span>Authenticity Review</span>
          </Link>
        </nav>
      </aside>

      {/* Main View Area */}
      <main className="flex-1 w-full bg-white/70 backdrop-blur-md rounded-3xl p-8 border border-slate-100 shadow-xl min-h-[500px]">
        
        {/* PENDING APPROVALS */}
        {activeTab === 'approvals' && (
          <div className="space-y-6">
            <div className="border-b border-slate-150 pb-4">
              <h2 className="font-serif text-xl font-bold text-slate-800">Pending Registration Approvals</h2>
              <p className="text-xs text-slate-400 mt-1">New members waiting for approval before they can access the platform.</p>
            </div>

            {pendingUsers.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                <CheckCircle className="w-10 h-10 text-emerald-400 mx-auto mb-3" />
                <p className="font-bold">No pending registrations.</p>
                <p className="text-slate-400 mt-0.5">All new members have been reviewed.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {pendingUsers.map(user => (
                  <div key={user.uid} className="border border-amber-100 bg-amber-50/40 p-5 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-xs">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-amber-500" />
                        <span className="font-extrabold text-slate-800">{user.fullName}</span>
                        <span className="text-[9px] bg-amber-100 text-amber-700 border border-amber-200 font-extrabold px-2 py-0.5 rounded-full uppercase">Pending</span>
                      </div>
                      <div className="text-[11px] text-slate-500 space-y-0.5 pl-6">
                        <p><span className="font-bold">Email:</span> {user.email}</p>
                        <p><span className="font-bold">Mobile:</span> {user.mobile} &nbsp;•&nbsp; <span className="font-bold">Profile For:</span> {user.profileFor}</p>
                        <p><span className="font-bold">Registered:</span> {user.createdAt?.toDate?.()?.toLocaleDateString() ?? 'Not Specified'}</p>
                      </div>
                    </div>
                    <div className="flex gap-2 w-full md:w-auto">
                      <button
                        onClick={() => handleApproveUser(user.uid, user.fullName)}
                        className="flex-1 md:flex-none flex items-center justify-center gap-1 bg-emerald-50 text-emerald-600 border border-emerald-200 hover:bg-emerald-500 hover:text-white font-bold py-2 px-4 rounded-xl transition shadow-sm"
                      >
                        <UserCheck className="w-3.5 h-3.5" /> Approve
                      </button>
                      <button
                        onClick={() => handleRejectUser(user.uid, user.fullName)}
                        className="flex-1 md:flex-none flex items-center justify-center gap-1 bg-red-50 text-red-600 border border-red-200 hover:bg-red-500 hover:text-white font-bold py-2 px-4 rounded-xl transition"
                      >
                        <UserX className="w-3.5 h-3.5" /> Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* VIEW ALL USERS */}
        {activeTab === 'users' && (
          <div className="space-y-6">
            <div className="border-b border-slate-150 pb-4">
              <h2 className="font-serif text-xl font-bold text-slate-800">All Registered Candidates</h2>
              <p className="text-xs text-slate-400 mt-1">Review the complete directory of matrimony candidates currently registered.</p>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 font-extrabold uppercase text-[10px]">
                    <th className="py-3 px-4">Candidate</th>
                    <th className="py-3 px-4">Affiliation</th>
                    <th className="py-3 px-4">Location</th>
                    <th className="py-3 px-4">Verification</th>
                    <th className="py-3 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {adminProfiles.map(p => (
                    <tr key={p.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors font-medium">
                      <td className="py-3 px-4 flex items-center gap-3">
                        <img src={p.image} alt={p.fullName} className="w-10 h-10 rounded-full object-cover border border-slate-200" />
                        <div>
                          <p className="font-bold text-slate-800">{p.fullName}</p>
                          <p className="text-slate-400 text-[10px]">{p.age} Yrs • {p.maritalStatus}</p>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-bold text-slate-700">{p.denomination}</p>
                        <p className="text-slate-400 text-[10px] truncate max-w-[120px]">{p.division}</p>
                      </td>
                      <td className="py-3 px-4 text-slate-600 font-sans">{p.workLocation}</td>
                      <td className="py-3 px-4">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${
                          p.verified ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400'
                        }`}>
                          {p.verified ? 'Verified' : 'Pending'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => handleToggleVerify(p.id)}
                          className={`text-[10px] font-extrabold uppercase px-3 py-1.5 rounded-lg border transition-all ${
                            p.verified 
                              ? 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-red-50 hover:text-red-600 hover:border-red-100'
                              : 'bg-sda-blue/5 text-sda-blue border-sda-blue/10 hover:bg-sda-blue hover:text-white'
                          }`}
                        >
                          {p.verified ? 'Revoke Verify' : 'Verify Profile'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* VERIFY PROFILE CHECKS */}
        {activeTab === 'verify' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 border-b border-slate-150 pb-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-slate-800">Verification Pending Queue</h2>
                <p className="text-xs text-slate-400 mt-1">Manual checks required to issue standard verify badge to candidates.</p>
              </div>
              <div className="w-full md:w-80">
                <input
                  value={verifySearch}
                  onChange={(e) => setVerifySearch(e.target.value)}
                  placeholder="Search by user ID or name"
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-xs text-slate-700 outline-none focus:ring-2 focus:ring-sda-blue"
                />
              </div>
            </div>

            {filteredUnverifiedProfiles.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                <CheckCircle className="w-10 h-10 text-emerald-400 mx-auto mb-3" />
                <p className="font-bold">No pending verification profiles match that search.</p>
                <p className="text-slate-400 mt-0.5">Try another user ID or name.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 font-extrabold uppercase text-[10px]">
                      <th className="py-3 px-4">User</th>
                      <th className="py-3 px-4">Denomination</th>
                      <th className="py-3 px-4">Highest Education</th>
                      <th className="py-3 px-4 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUnverifiedProfiles.map(p => (
                      <tr key={p.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors font-medium">
                        <td className="py-3 px-4 flex items-center gap-3">
                          <img src={p.image} alt={p.fullName} className="w-10 h-10 rounded-full object-cover border border-slate-200" />
                          <div>
                            <p className="font-bold text-slate-800">{p.fullName}</p>
                            <p className="text-slate-400 text-[10px]">{p.age} Yrs • {p.maritalStatus}</p>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-700">{p.denomination}</td>
                        <td className="py-3 px-4 text-slate-600 font-sans">{p.highestEducation}</td>
                        <td className="py-3 px-4 text-center">
                          <button
                            onClick={() => handleToggleVerify(p.id)}
                            className="bg-emerald-50 text-emerald-600 border border-emerald-100 hover:bg-emerald-500 hover:text-white px-3 py-1.5 rounded-lg text-[10px] font-extrabold uppercase transition-all flex items-center gap-1 mx-auto shadow-2xs"
                          >
                            <Check className="w-3.5 h-3.5" /> Approve Verify
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* VIDEO CALL SUPPORT */}
        {activeTab === 'calls' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 border-b border-slate-150 pb-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-slate-800">Video Call Support Desk</h2>
                <p className="text-xs text-slate-400 mt-1">Facilitate matrimonial connections. View call status, schedule timeslots, or join as a real pastoral mediator.</p>
              </div>
              <div className="w-full md:w-80">
                <input
                  value={supportSearch}
                  onChange={(e) => setSupportSearch(e.target.value)}
                  placeholder="Search by user ID or name"
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-xs text-slate-700 outline-none focus:ring-2 focus:ring-sda-blue"
                />
              </div>
            </div>

            {filteredActiveCalls.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                <Video className="w-10 h-10 text-slate-300 mx-auto mb-3 animate-pulse" />
                <p className="font-bold font-sans text-slate-700">No active calls or support requests match that search.</p>
                <p className="text-slate-400 mt-0.5">Try a different user ID or member name.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredActiveCalls.map((match) => {
                  const INVALID_NAMES = new Set(['', 'Unknown', 'Unknown User', 'undefined', 'null']);
                  const getUser = (id: string, embeddedName: string, embeddedPhoto: string, embeddedDenom: string) => {
                    const p = profiles.find(pr => pr.id === id);
                    if (p) {
                      return {
                        id,
                        fullName: p.fullName || embeddedName || 'User',
                        image: p.image || embeddedPhoto || `https://ui-avatars.com/api/?name=${encodeURIComponent(p.fullName || 'User')}&background=004896&color=fff&size=128`,
                        denomination: p.denomination || embeddedDenom || 'SDA Member'
                      };
                    }

                    const nameIsValid = embeddedName && !INVALID_NAMES.has(embeddedName);
                    if (nameIsValid) {
                      return {
                        id,
                        fullName: embeddedName,
                        image: embeddedPhoto || `https://ui-avatars.com/api/?name=${encodeURIComponent(embeddedName)}&background=004896&color=fff&size=128`,
                        denomination: embeddedDenom || 'SDA Member'
                      };
                    }
                    return {
                      id,
                      fullName: 'Unresolved User',
                      image: `https://ui-avatars.com/api/?name=?&background=e2e8f0&color=94a3b8&size=128`,
                      denomination: 'SDA Member'
                    };
                  };

                  const user1 = getUser(match.user1Id, match.user1Name, match.user1Photo, match.user1Denomination);
                  const user2 = getUser(match.user2Id, match.user2Name, match.user2Photo, match.user2Denomination);

                  const status = match.adminAssistanceStatus;
                  const isSupportRequested = status === 'active';
                  const isSupportScheduled = status === 'scheduled';
                  const isSupportActive = status === 'joined';
                  const isSupportLeft = status === 'left';

                  return (
                    <div key={match.id} className={`border p-6 rounded-[24px] bg-white shadow-md flex flex-col justify-between gap-4 transition-all duration-200 ${
                      isSupportRequested ? "border-rose-300 bg-rose-50/10" : "border-slate-100"
                    }`}>
                      <div className="flex items-center justify-between gap-2 border-b border-slate-50 pb-3">
                        <div className="flex items-center gap-2">
                          <img src={user1.image} alt={user1.fullName} className="w-12 h-12 rounded-full object-cover border border-slate-200 shadow-xs" />
                          <div className="text-[11px] leading-tight font-sans">
                            <p className="font-bold text-slate-850">{user1.fullName}</p>
                            <p className="text-slate-405">{user1.denomination}</p>
                          </div>
                        </div>

                        <div className="text-slate-300 font-extrabold text-[10px] shrink-0 font-serif">💍 COVENANT 💍</div>

                        <div className="flex items-center gap-2">
                          <div className="text-[11px] leading-tight font-sans text-right">
                            <p className="font-bold text-slate-850">{user2.fullName}</p>
                            <p className="text-slate-405">{user2.denomination}</p>
                          </div>
                          <img src={user2.image} alt={user2.fullName} className="w-12 h-12 rounded-full object-cover border border-slate-200 shadow-xs" />
                        </div>
                      </div>

                      <div className="text-xs space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Facilitation Status</span>
                          {isSupportRequested && (
                            <span className="bg-rose-100 text-rose-700 font-extrabold text-[9px] px-2 py-0.5 rounded-full uppercase animate-pulse">
                              🚨 Support Requested
                            </span>
                          )}
                          {isSupportScheduled && (
                            <span className="bg-amber-100 text-amber-800 border border-amber-200 font-extrabold text-[9px] px-2 py-0.5 rounded-full uppercase">
                              📅 Scheduled
                            </span>
                          )}
                          {isSupportActive && (
                            <span className="bg-emerald-100 text-emerald-700 font-extrabold text-[9px] px-2 py-0.5 rounded-full uppercase animate-pulse">
                              🟢 Active Session
                            </span>
                          )}
                          {isSupportLeft && (
                            <span className="bg-slate-100 text-slate-500 font-extrabold text-[9px] px-2 py-0.5 rounded-full uppercase">
                              ✓ Facilitation Concluded
                            </span>
                          )}
                        </div>

                        {match.scheduledCallTime && (
                          <div className="bg-amber-50 border border-amber-100 rounded-lg p-2.5 flex items-center gap-2 text-amber-800">
                            <CalendarRange className="w-4 h-4 shrink-0 text-amber-600" />
                            <span className="font-bold">Scheduled time: {new Date(match.scheduledCallTime).toLocaleString()}</span>
                          </div>
                        )}
                      </div>

                      <div className="border-t border-slate-50 pt-4 flex flex-col gap-2">
                        {isSupportRequested && (
                          <div className="space-y-2.5">
                            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                              Choose Facilitation Timeslot:
                            </label>
                            <div className="flex gap-2">
                              <input
                                type="datetime-local"
                                value={scheduleTimes[match.id] || ""}
                                onChange={(e) => setScheduleTimes(prev => ({ ...prev, [match.id]: e.target.value }))}
                                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 outline-none focus:ring-1 focus:ring-sda-purple focus:border-transparent font-sans"
                              />
                              <button
                                type="button"
                                onClick={() => handleScheduleCall(match.id, scheduleTimes[match.id])}
                                className="bg-gradient-to-r from-sda-blue to-sda-purple hover:opacity-95 text-white font-extrabold px-4 rounded-xl text-xs uppercase tracking-wider cursor-pointer shadow"
                              >
                                Schedule
                              </button>
                            </div>
                          </div>
                        )}

                        {isSupportScheduled && (
                          <button
                            type="button"
                            onClick={() => handleJoinCall(match.id)}
                            className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold py-3 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md"
                          >
                            <Video className="w-4 h-4" />
                            <span>Start Call Facilitation</span>
                          </button>
                        )}

                        {isSupportActive && (
                          <div className="space-y-3">
                            <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-emerald-800 text-[11px] leading-relaxed font-medium">
                              Pastor Support is active! The users can now hear your facilitation captions in their meeting client.
                            </div>
                            <button
                              type="button"
                              onClick={() => handleLeaveCall(match.id)}
                              className="w-full bg-rose-600 hover:bg-rose-700 text-white font-extrabold py-3 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md"
                            >
                              <X className="w-4 h-4" />
                              <span>Leave Support Session</span>
                            </button>
                          </div>
                        )}

                        {isSupportLeft && (
                          <p className="text-[10px] text-center text-slate-400 italic">
                            Pastoral facilitation has successfully finished for this session.
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* APPROVE PHOTOS */}
        {activeTab === 'photos' && (
          <div className="space-y-6">
            <div className="border-b border-slate-150 pb-4">
              <h2 className="font-serif text-xl font-bold text-slate-800">Photo Moderation Queue</h2>
              <p className="text-xs text-slate-400 mt-1">Review uploaded avatars to filter out non-matrimonial or inappropriate imagery.</p>
            </div>

            {photoQueue.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                <Check className="w-10 h-10 text-emerald-400 mx-auto mb-3" />
                <p className="font-bold">No photos pending review.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {photoQueue.map(item => (
                  <div key={item.id} className="border border-slate-100 bg-slate-50/50 p-4 rounded-2xl flex flex-col sm:flex-row gap-4 items-center sm:items-start justify-between">
                    <div className="flex gap-4 items-center">
                      <img src={item.image} alt={item.name} className="w-20 h-20 rounded-xl object-cover border border-slate-200 shadow-sm" />
                      <div className="text-xs">
                        <p className="font-extrabold text-slate-800">{item.name}</p>
                        <p className="text-slate-400 mt-0.5">Uploaded Profile Portrait</p>
                        <span className="inline-block mt-2 text-[9px] bg-amber-50 text-amber-600 border border-amber-100 font-extrabold px-2 py-0.5 rounded uppercase">
                          Pending Review
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-row sm:flex-col gap-2 w-full sm:w-auto">
                      <button
                        onClick={() => handleApprovePhoto(item.id, item.name)}
                        className="flex-1 sm:flex-none bg-emerald-50 text-emerald-600 border border-emerald-100 hover:bg-emerald-500 hover:text-white px-3 py-2 rounded-xl text-[10px] font-extrabold uppercase transition-all flex items-center justify-center gap-1 shadow-2xs"
                      >
                        <Check className="w-3.5 h-3.5" /> Approve
                      </button>
                      <button
                        onClick={() => handleRejectPhoto(item.id, item.name)}
                        className="flex-1 sm:flex-none bg-red-50 text-red-600 border border-red-100 hover:bg-red-500 hover:text-white px-3 py-2 rounded-xl text-[10px] font-extrabold uppercase transition-all flex items-center justify-center gap-1"
                      >
                        <X className="w-3.5 h-3.5" /> Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MANAGE REPORTED USERS */}
        {activeTab === 'reports' && (
          <div className="space-y-6">
            <div className="border-b border-slate-150 pb-4">
              <h2 className="font-serif text-xl font-bold text-slate-800">Reported Profile Flags</h2>
              <p className="text-xs text-slate-400 mt-1">Review profiles flagged by members for behavior violation or inaccurate claims.</p>
            </div>

            {reports.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                <Shield className="w-10 h-10 text-emerald-400 mx-auto mb-3" />
                <p className="font-bold">No profiles are currently flagged.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {reports.map(rep => (
                  <div key={rep.id} className="border border-slate-100 bg-slate-50/50 p-5 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-xs">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <ShieldAlert className="w-4 h-4 text-red-500" />
                        <span className="font-extrabold text-slate-800">Flagged: {rep.name}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 space-y-0.5">
                        <p><span className="font-bold">Reason:</span> {rep.reason}</p>
                        <p><span className="font-bold">Reported By:</span> {rep.reporter} • <span className="font-bold">Date:</span> {rep.date}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 w-full md:w-auto">
                      <button
                        onClick={() => handleOpenWarningModal(rep)}
                        className="flex-1 md:flex-none bg-amber-500 hover:bg-amber-600 text-white font-bold py-2 px-4 rounded-xl transition shadow cursor-pointer text-[11px]"
                      >
                        Issue Warning
                      </button>
                      <button
                        onClick={() => handleOpenSuspendModal(rep)}
                        className="flex-1 md:flex-none bg-red-650 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-xl transition shadow cursor-pointer text-[11px]"
                      >
                        Suspend User
                      </button>
                      <button
                        onClick={() => handleDismissReport(rep.id, rep.name)}
                        className="flex-1 md:flex-none bg-slate-150 hover:bg-slate-200 text-slate-700 font-bold py-2 px-4 rounded-xl transition text-[11px]"
                      >
                        Dismiss Report
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* VIEW PREMIUM MEMBERS */}
        {activeTab === 'premium' && (
          <div className="space-y-6">
            <div className="border-b border-slate-150 pb-4">
              <h2 className="font-serif text-xl font-bold text-slate-800">Premium Members Ledger</h2>
              <p className="text-xs text-slate-400 mt-1">Review active premium plan subscriptions and revenue sources.</p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 font-extrabold uppercase text-[10px]">
                    <th className="py-3 px-4">Member</th>
                    <th className="py-3 px-4">Tier</th>
                    <th className="py-3 px-4">Billing Status</th>
                    <th className="py-3 px-4">Billing Auto Renew</th>
                  </tr>
                </thead>
                <tbody>
                  {premiumProfiles.map((p, idx) => (
                    <tr key={p.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors font-medium">
                      <td className="py-3 px-4 flex items-center gap-3">
                        <img src={p.image} alt={p.fullName} className="w-9 h-9 rounded-full object-cover border border-slate-200" />
                        <div>
                          <p className="font-bold text-slate-800">{p.fullName}</p>
                          <p className="text-slate-400 text-[10px]">{p.email}</p>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-100 font-extrabold text-[9px] px-2 py-0.5 rounded-full uppercase tracking-wider">
                          <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />
                          <span>{idx % 3 === 0 ? 'Covenant Life' : 'Premium Plus'}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 font-sans text-emerald-600 font-bold">$19.99/mo Paid</td>
                      <td className="py-3 px-4 text-slate-500 font-sans">June {28 + (idx % 3)}, 2026</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* CERTIFICATES REVIEW QUEUE */}
        {activeTab === 'certificates' && (
          <div className="space-y-6">
            <div className="border-b border-slate-150 pb-4">
              <h2 className="font-serif text-xl font-bold text-slate-800">Certificate Verification Queue</h2>
              <p className="text-xs text-slate-400 mt-1">Review church credentials, baptism seals, and other proof documents verified by the AI Authenticity Prompting model.</p>
            </div>

            {certificatesQueue.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                <CheckCircle className="w-10 h-10 text-emerald-400 mx-auto mb-3" />
                <p className="font-bold font-sans">Verification queue is completely clear!</p>
                <p className="text-slate-400 mt-0.5">All candidate certificates have been processed.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
                
                {/* Certificates List (Left Column) */}
                <div className="xl:col-span-4 space-y-3">
                  <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2">Submissions ({certificatesQueue.length})</h3>
                  <div className="space-y-2">
                    {certificatesQueue.map((cert) => {
                      const candidate = adminProfiles.find(p => p.id === cert.profile_id) || { fullName: 'Sarah Andrews', email: 'sarah@example.com' };
                      const isSelected = selectedCert?.id === cert.id;
                      return (
                        <button
                          key={cert.id}
                          onClick={() => setSelectedCert(cert)}
                          className={`w-full text-left p-4 rounded-2xl border transition-all duration-200 ${
                            isSelected 
                              ? 'bg-white border-sda-blue shadow-md ring-2 ring-sda-blue/5' 
                              : 'bg-slate-50/50 border-slate-100 hover:bg-slate-50 hover:border-slate-200'
                          }`}
                        >
                          <p className="text-xs font-bold text-slate-800 truncate">{candidate.fullName}</p>
                          <p className="text-[9px] text-slate-400 truncate uppercase mt-0.5">{cert.document_type.replace(/_/g, ' ')}</p>
                          <div className="flex items-center justify-between mt-3">
                            <span className="text-[9px] font-extrabold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                              Trust: {cert.trust_score}%
                            </span>
                            <span className={`text-[9px] font-extrabold px-2 py-0.5 rounded ${
                              cert.status === 'flagged' ? 'bg-amber-50 text-amber-700' : 'bg-indigo-50 text-indigo-700'
                            }`}>
                              {cert.status.toUpperCase()}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Detailed Review Panel (Right Column) */}
                <div className="xl:col-span-8">
                  {selectedCert ? (
                    <CertificateAdminReview
                      key={selectedCert.id}
                      certificate={selectedCert}
                      candidateName={
                        adminProfiles.find(p => p.id === selectedCert.profile_id)?.fullName || 'Sarah Andrews'
                      }
                      candidateEmail={
                        adminProfiles.find(p => p.id === selectedCert.profile_id)?.email || 'sarah@example.com'
                      }
                      onApprove={async (id, notes) => {
                        setCertificatesQueue(prev => prev.filter(c => c.id !== id));
                        showToast(`Successfully verified certificate! Rev notes: ${notes}`);
                        setSelectedCert(null);
                      }}
                      onReject={async (id, notes) => {
                        setCertificatesQueue(prev => prev.filter(c => c.id !== id));
                        showToast(`Rejected certificate. Reason: ${notes}`);
                        setSelectedCert(null);
                      }}
                    />
                  ) : (
                    <div className="h-64 border-2 border-dashed border-slate-200 rounded-3xl flex flex-col items-center justify-center text-slate-400 bg-slate-50/20">
                      <FileText className="w-10 h-10 mb-2 opacity-25" />
                      <p className="text-xs font-semibold">Select a certificate from the queue to start reviewing.</p>
                    </div>
                  )}
                </div>

              </div>
            )}
          </div>
        )}

        {/* VIDEO CALL SUPPORT */}
        {activeTab === 'calls' && (
          <div className="space-y-6">
            <div className="border-b border-slate-150 pb-4">
              <h2 className="font-serif text-xl font-bold text-slate-800">Video Call Support Desk</h2>
              <p className="text-xs text-slate-400 mt-1">Facilitate matrimonial connections. View call status, schedule timeslots, or join as a real pastoral mediator.</p>
            </div>

            {activeCalls.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                <Video className="w-10 h-10 text-slate-300 mx-auto mb-3 animate-pulse" />
                <p className="font-bold font-sans text-slate-700">No active calls or support requests.</p>
                <p className="text-slate-400 mt-0.5">When users mutually press the "Request Admin Assistance" button in a call, it will appear here.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {activeCalls.map((match) => {
                  // Read names directly from the embedded fields in the match document.
                  // These are written by InterestsPage when a call is initiated.
                  // Treat 'Unknown'/'Unknown User'/empty as unresolved and fall back to profiles list.
                  const INVALID_NAMES = new Set(['', 'Unknown', 'Unknown User', 'undefined', 'null']);
                  const getUser = (id: string, embeddedName: string, embeddedPhoto: string, embeddedDenom: string) => {
                    // Try real-time profiles array first
                    const p = profiles.find(pr => pr.id === id);
                    if (p) {
                      return {
                        id,
                        fullName: p.fullName || embeddedName || 'User',
                        image: p.image || embeddedPhoto || `https://ui-avatars.com/api/?name=${encodeURIComponent(p.fullName || 'User')}&background=004896&color=fff&size=128`,
                        denomination: p.denomination || embeddedDenom || 'SDA Member'
                      };
                    }

                    const nameIsValid = embeddedName && !INVALID_NAMES.has(embeddedName);
                    if (nameIsValid) {
                      return {
                        id,
                        fullName: embeddedName,
                        image: embeddedPhoto || `https://ui-avatars.com/api/?name=${encodeURIComponent(embeddedName)}&background=004896&color=fff&size=128`,
                        denomination: embeddedDenom || 'SDA Member'
                      };
                    }
                    // Last resort: generic placeholder
                    return {
                      id,
                      fullName: 'Unresolved User',
                      image: `https://ui-avatars.com/api/?name=?&background=e2e8f0&color=94a3b8&size=128`,
                      denomination: 'SDA Member'
                    };
                  };

                  const user1 = getUser(match.user1Id, match.user1Name, match.user1Photo, match.user1Denomination);
                  const user2 = getUser(match.user2Id, match.user2Name, match.user2Photo, match.user2Denomination);

                  const status = match.adminAssistanceStatus;
                  const isSupportRequested = status === 'active';
                  const isSupportScheduled = status === 'scheduled';
                  const isSupportActive = status === 'joined';
                  const isSupportLeft = status === 'left';

                  return (
                    <div key={match.id} className={`border p-6 rounded-[24px] bg-white shadow-md flex flex-col justify-between gap-4 transition-all duration-200 ${
                      isSupportRequested ? "border-rose-300 bg-rose-50/10" : "border-slate-100"
                    }`}>
                      
                      {/* Connection Header (Both profiles) */}
                      <div className="flex items-center justify-between gap-2 border-b border-slate-50 pb-3">
                        <div className="flex items-center gap-2">
                          <img src={user1.image} alt={user1.fullName} className="w-12 h-12 rounded-full object-cover border border-slate-200 shadow-xs" />
                          <div className="text-[11px] leading-tight font-sans">
                            <p className="font-bold text-slate-850">{user1.fullName}</p>
                            <p className="text-slate-405">{user1.denomination}</p>
                          </div>
                        </div>

                        <div className="text-slate-300 font-extrabold text-[10px] shrink-0 font-serif">💍 COVENANT 💍</div>

                        <div className="flex items-center gap-2">
                          <div className="text-[11px] leading-tight font-sans text-right">
                            <p className="font-bold text-slate-850">{user2.fullName}</p>
                            <p className="text-slate-405">{user2.denomination}</p>
                          </div>
                          <img src={user2.image} alt={user2.fullName} className="w-12 h-12 rounded-full object-cover border border-slate-200 shadow-xs" />
                        </div>
                      </div>

                      {/* Middle description / status block */}
                      <div className="text-xs space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Facilitation Status</span>
                          {isSupportRequested && (
                            <span className="bg-rose-100 text-rose-700 font-extrabold text-[9px] px-2 py-0.5 rounded-full uppercase animate-pulse">
                              🚨 Support Requested
                            </span>
                          )}
                          {isSupportScheduled && (
                            <span className="bg-amber-100 text-amber-800 border border-amber-200 font-extrabold text-[9px] px-2 py-0.5 rounded-full uppercase">
                              📅 Scheduled
                            </span>
                          )}
                          {isSupportActive && (
                            <span className="bg-emerald-100 text-emerald-700 font-extrabold text-[9px] px-2 py-0.5 rounded-full uppercase animate-pulse">
                              🟢 Active Session
                            </span>
                          )}
                          {isSupportLeft && (
                            <span className="bg-slate-100 text-slate-500 font-extrabold text-[9px] px-2 py-0.5 rounded-full uppercase">
                              ✓ Facilitation Concluded
                            </span>
                          )}
                        </div>

                        {/* Scheduled time info if present */}
                        {match.scheduledCallTime && (
                          <div className="bg-amber-50 border border-amber-100 rounded-lg p-2.5 flex items-center gap-2 text-amber-800">
                            <CalendarRange className="w-4 h-4 shrink-0 text-amber-600" />
                            <span className="font-bold">Scheduled time: {new Date(match.scheduledCallTime).toLocaleString()}</span>
                          </div>
                        )}
                      </div>

                      {/* Actions Box */}
                      <div className="border-t border-slate-50 pt-4 flex flex-col gap-2">
                        {/* 1. If active support requested: Show Schedule Form */}
                        {isSupportRequested && (
                          <div className="space-y-2.5">
                            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                              Choose Facilitation Timeslot:
                            </label>
                            <div className="flex gap-2">
                              <input
                                type="datetime-local"
                                value={scheduleTimes[match.id] || ""}
                                onChange={(e) => setScheduleTimes(prev => ({ ...prev, [match.id]: e.target.value }))}
                                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 outline-none focus:ring-1 focus:ring-sda-purple focus:border-transparent font-sans"
                              />
                              <button
                                type="button"
                                onClick={() => handleScheduleCall(match.id, scheduleTimes[match.id])}
                                className="bg-gradient-to-r from-sda-blue to-sda-purple hover:opacity-95 text-white font-extrabold px-4 rounded-xl text-xs uppercase tracking-wider cursor-pointer shadow"
                              >
                                Schedule
                              </button>
                            </div>
                          </div>
                        )}

                        {/* 2. If scheduled: Show "Start Call" button */}
                        {isSupportScheduled && (
                          <button
                            type="button"
                            onClick={() => handleJoinCall(match.id)}
                            className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold py-3 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md cursor-pointer transition-all active:scale-[0.98]"
                          >
                            <Video className="w-4 h-4" />
                            <span>Start Call Facilitation</span>
                          </button>
                        )}

                        {/* 3. If active/joined: Show "Leave call" button */}
                        {isSupportActive && (
                          <div className="space-y-3">
                            <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-emerald-800 text-[11px] leading-relaxed font-medium">
                              Pastor Support is active! The users can now hear your facilitation captions in their meeting client.
                            </div>
                            <button
                              type="button"
                              onClick={() => handleLeaveCall(match.id)}
                              className="w-full bg-rose-600 hover:bg-rose-700 text-white font-extrabold py-3 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md cursor-pointer transition-all active:scale-[0.98]"
                            >
                              <X className="w-4 h-4" />
                              <span>Leave Support Session</span>
                            </button>
                          </div>
                        )}

                        {/* 4. If left: Show badge and clear/remove action */}
                        {isSupportLeft && (
                          <p className="text-[10px] text-center text-slate-400 italic">
                            Pastoral facilitation has successfully finished for this session.
                          </p>
                        )}
                      </div>

                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

      </main>

      {/* Warning user reason modal */}
      {showWarningModal && selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
          <div className="w-full max-w-md rounded-3xl border border-slate-100 bg-white shadow-2xl p-6 space-y-4 font-sans text-slate-800">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-1.5 border-b border-slate-100 pb-3">
              <AlertTriangle className="text-amber-500" size={18} /> Issue Warning to User
            </h3>
            <p className="text-xs text-slate-500">
              Enter a warning message for <span className="font-bold">{selectedReport.name}</span>. This records the warning in their profile and resolves the flag.
            </p>
            <textarea
              value={warningReason}
              onChange={(e) => setWarningReason(e.target.value)}
              placeholder="Warning message (e.g. Harassment is not tolerated / Please follow community rules)..."
              className="w-full h-24 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs outline-none focus:ring-2 focus:ring-amber-500 text-slate-700 resize-none"
            />
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleConfirmWarning}
                className="flex-1 rounded-xl bg-amber-500 hover:bg-amber-600 text-white py-2.5 text-xs font-bold transition shadow-md cursor-pointer"
              >
                Confirm Warning
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowWarningModal(false);
                  setWarningReason("");
                  setSelectedReport(null);
                }}
                className="flex-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 py-2.5 text-xs font-bold transition cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Suspend user confirmation modal */}
      {showSuspendModal && selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
          <div className="w-full max-w-md rounded-3xl border border-slate-100 bg-white shadow-2xl p-6 space-y-4 font-sans text-slate-800">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-1.5 border-b border-slate-100 pb-3">
              <ShieldAlert className="text-red-500" size={18} /> Suspend User Account
            </h3>
            <p className="text-xs text-slate-500">
              Are you sure you want to suspend <span className="font-bold">{selectedReport.name}</span>? This will prevent them from accessing their account and hide their profile.
            </p>
            <textarea
              value={suspendReason}
              onChange={(e) => setSuspendReason(e.target.value)}
              placeholder="Suspension reason (e.g. Repeated policy violations / Commercial solicitation)..."
              className="w-full h-24 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs outline-none focus:ring-2 focus:ring-red-500 text-slate-700 resize-none"
            />
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleConfirmSuspend}
                className="flex-1 rounded-xl bg-red-600 hover:bg-red-750 text-white py-2.5 text-xs font-bold transition shadow-md cursor-pointer"
              >
                Confirm Suspend
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowSuspendModal(false);
                  setSuspendReason("");
                  setSelectedReport(null);
                }}
                className="flex-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 py-2.5 text-xs font-bold transition cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminPanel;
