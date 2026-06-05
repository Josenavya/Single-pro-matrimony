import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useCallContext } from '../context/CallContext';
import { 
  Phone, Video, VideoOff, Mic, MicOff, Check, X, Loader2, User, 
  CalendarRange, Clock, ShieldCheck, Volume2, Star, Sparkles, Ban
} from 'lucide-react';
import { db } from '../firebase';
import { doc, updateDoc, getDoc } from 'firebase/firestore';

export function GlobalCallUI() {
  const { profiles, currentUser } = useApp();
  const {
    incomingCall,
    activeCallMatch,
    showGMeetCall,
    showCallingScreen,
    callStatusMessage,
    isCallerRole,
    callDuration,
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
    acceptIncomingCall,
    rejectIncomingCall,
    finishCall,
    completedCallMatch,
    clearCompletedCallMatch
  } = useCallContext();

  const handleHangUp = async () => {
    await finishCall();
  };

  const handleCancelCall = async () => {
    if (activeCallMatch?.id) {
      await updateDoc(doc(db, "matches", activeCallMatch.id), {
        gmeetStatus: 'completed',
        updatedAt: new Date().toISOString()
      });
    }
    await finishCall();
  };

  const handleRequestAdminAssistance = async () => {
    if (activeCallMatch?.id) {
      await updateDoc(doc(db, "matches", activeCallMatch.id), {
        adminAssistanceStatus: 'active',
        adminRequestedBy: currentUser?.uid,
        adminRequestedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    }
  };

  const handleAdminLeave = async () => {
    if (activeCallMatch?.id) {
      await updateDoc(doc(db, "matches", activeCallMatch.id), {
        adminAssistanceStatus: 'left',
        adminLeftAt: new Date().toISOString()
      });
    }
  };

  // Find the partner's profile
  let partnerId = incomingCall?.partnerId;
  if (!partnerId && activeCallMatch) {
    partnerId = activeCallMatch.user1Id === currentUser?.uid ? activeCallMatch.user2Id : activeCallMatch.user1Id;
  }
  if (!partnerId && completedCallMatch) {
    partnerId = completedCallMatch.user1Id === currentUser?.uid ? completedCallMatch.user2Id : completedCallMatch.user1Id;
  }
  const partnerProfile = profiles.find(p => p.id === partnerId);
  
  // Post-Call Review State
  const [spiritualRating, setSpiritualRating] = useState(5);
  const [communicationRating, setCommunicationRating] = useState(5);
  const [lifeGoalsRating, setLifeGoalsRating] = useState(5);
  const [connectionDecision, setConnectionDecision] = useState<'fixed' | 'explore' | 'rejected'>('explore');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!completedCallMatch || !partnerProfile) return;
    const myUid = currentUser?.uid || "mock-user-id";

    setIsSubmittingReview(true);
    try {
      const matchDocRef = doc(db, "matches", completedCallMatch.id);
      const reviewObj = {
        spiritual: spiritualRating,
        communication: communicationRating,
        lifeGoals: lifeGoalsRating,
        decision: connectionDecision,
        submittedAt: new Date().toISOString()
      };

      const feedbackObj = {
        scores: {
          spiritual: spiritualRating,
          communication: communicationRating,
          lifeGoals: lifeGoalsRating
        },
        action: connectionDecision === 'rejected' ? 'block' : connectionDecision,
        nextCallDate: null,
        submittedAt: new Date().toISOString()
      };

      await updateDoc(matchDocRef, {
        [`reviews.${myUid}`]: reviewObj,
        feedback: feedbackObj,
        gmeetStatus: "completed",
        status: connectionDecision === 'rejected' ? 'rejected' : 'accepted',
        updatedAt: new Date().toISOString()
      });

      if (connectionDecision === 'rejected') {
        const saved = localStorage.getItem('sda_acceptedInterests');
        if (saved) {
          const list = JSON.parse(saved) as string[];
          const updated = list.filter((id: string) => id !== partnerProfile.id);
          localStorage.setItem('sda_acceptedInterests', JSON.stringify(updated));
        }

        // Also update interest collection documents to rejected so they won't show in accepted tab
        const interestId1 = `${myUid}_${partnerProfile.id}`;
        const interestId2 = `${partnerProfile.id}_${myUid}`;
        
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
      }

      clearCompletedCallMatch();
    } catch (err: any) {
      console.error("Failed to submit review:", err);
      alert(`Failed to submit review. Error: ${err.stack || err.message}`);
    } finally {
      setIsSubmittingReview(false);
    }
  };
  
  if (!incomingCall && !showCallingScreen && !showGMeetCall && !completedCallMatch) {
    return null; // Nothing to render globally
  }

  return (
    <>
      {/* ── RECIPIENT INCOMING CALL POPUP MODAL ── */}
      {incomingCall && !showCallingScreen && !showGMeetCall && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/70 backdrop-blur-md animate-fade-in p-4 text-white">
          <div className="w-full max-w-md rounded-[32px] border border-white/10 bg-slate-900 shadow-2xl p-6 md:p-8 space-y-6 text-center animate-scale-up">
            
            <div className="flex justify-center">
              <span className="text-[10px] font-extrabold text-emerald-400 bg-emerald-500/10 px-3.5 py-1 rounded-full border border-emerald-500/20 uppercase tracking-wider flex items-center gap-1.5 animate-pulse">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
                Incoming Faith Call
              </span>
            </div>

            <div className="flex flex-col items-center space-y-3">
              <div className="relative">
                <img 
                  src={partnerProfile?.image || ""} 
                  alt={partnerProfile?.fullName || "Member"} 
                  className="w-24 h-24 rounded-full object-cover border-4 border-emerald-500/50 shadow-xl"
                />
                <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-emerald-500 border-2 border-slate-900 flex items-center justify-center shadow-lg text-white">
                  <Phone className="w-3.5 h-3.5 animate-bounce" />
                </div>
              </div>
              <div className="space-y-1">
                <h3 className="text-xl font-serif font-bold text-white">{partnerProfile?.fullName || "Member"}</h3>
                <p className="text-xs text-slate-400">Is inviting you to a secure video covenant talk</p>
              </div>
            </div>

            <p className="text-[10px] text-slate-400 leading-relaxed border-t border-white/5 pt-4">
              Accepting this call will initiate a Google Meet session. Pastor Facilitator assistance can be requested during the conversation.
            </p>

            <div className="flex gap-4 pt-2">
              <button
                type="button"
                onClick={acceptIncomingCall}
                className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold py-3.5 rounded-2xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/10 transition-transform active:scale-[0.98] cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Accept Call</span>
              </button>
              
              <button
                type="button"
                onClick={rejectIncomingCall}
                className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-extrabold py-3.5 rounded-2xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-rose-600/10 transition-transform active:scale-[0.98] cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>Decline</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── OUTGOING RINGING SCREEN OVERLAY ── */}
      {showCallingScreen && partnerProfile && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/90 backdrop-blur-lg animate-fade-in p-4 text-white">
          <div className="w-full max-w-md text-center space-y-8 flex flex-col items-center">
            
            <div className="relative flex items-center justify-center">
              <div className="absolute w-44 h-44 rounded-full border-2 border-pink-500/20 animate-ping duration-1000" />
              <div className="absolute w-56 h-56 rounded-full border-2 border-pink-500/10 animate-ping duration-1500 delay-300" />
              <div className="absolute w-36 h-36 rounded-full bg-pink-500/10 animate-pulse" />
              
              <img 
                src={partnerProfile.image} 
                alt={partnerProfile.fullName} 
                className="relative z-10 w-28 h-28 rounded-full object-cover border-4 border-pink-500/60 shadow-2xl"
              />
              
              <div className="absolute bottom-0 right-4 z-20 w-8 h-8 rounded-full bg-pink-500 flex items-center justify-center shadow-lg border-2 border-slate-950 text-white">
                <Video className="w-4 h-4 animate-bounce" />
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-[10px] font-extrabold text-pink-400 uppercase tracking-widest bg-pink-500/10 px-3.5 py-1 rounded-full border border-pink-500/20">
                {isCallerRole ? 'Outgoing Faith Video Call' : 'Connecting Vault...'}
              </span>
              <h2 className="text-2xl font-serif font-bold tracking-tight text-white mt-3">
                {isCallerRole ? `Calling ${partnerProfile.fullName}` : `Connecting to ${partnerProfile.fullName}`}
              </h2>
              <p className="text-xs text-slate-400">Seventh-day Adventist Matrimony Network</p>
            </div>

            <div className="flex items-center gap-2 text-sm text-pink-300 font-medium">
              <Loader2 className="w-4 h-4 animate-spin text-pink-400" />
              <span>{callStatusMessage}</span>
            </div>

            <div className="pt-4 flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={handleCancelCall}
                className="w-14 h-14 rounded-full bg-rose-600 hover:bg-rose-700 flex items-center justify-center text-white transition-transform hover:scale-105 active:scale-95 shadow-lg shadow-rose-600/35 border border-rose-500/20 cursor-pointer"
              >
                <Phone className="w-5 h-5 rotate-[135deg]" />
              </button>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-1">Cancel Call</span>
            </div>

          </div>
        </div>
      )}

      {/* ── ACTIVE VIDEO CALL INTERFACE ── */}
      {showGMeetCall && activeCallMatch && partnerProfile && (
        <div className="fixed inset-0 z-[9999] flex flex-col bg-slate-950 text-white font-sans animate-fade-in select-none">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 bg-slate-900/80 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500 text-slate-950 font-bold shadow-lg shadow-emerald-500/20">
                <Video size={20} />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white">Google Meet Video Consultation</h3>
                <p className="text-[10px] text-slate-400">
                  Secure Live Niche Connection • Room ID: sda-meet-{activeCallMatch.id?.slice(-8) || "match-room"}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1.5 text-[10px] font-bold text-emerald-400 border border-emerald-500/20 shadow-xs">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                </span>
                Secure & Encrypted
              </div>
            </div>
          </div>

          {/* Scheduled Banner Indicator */}
          {activeCallMatch.adminAssistanceStatus === 'scheduled' && activeCallMatch.scheduledCallTime && (
            <div className="bg-amber-500 text-slate-950 px-6 py-3 font-extrabold text-xs flex items-center justify-between animate-fade-in shadow-md border-y border-amber-400">
              <span className="flex items-center gap-2">
                <CalendarRange size={16} className="animate-bounce" />
                <span>Pastor Support has scheduled facilitation for: {
                  (() => {
                    try {
                      return new Date(activeCallMatch.scheduledCallTime).toLocaleString([], { 
                        month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' 
                      });
                    } catch(e) {
                      return activeCallMatch.scheduledCallTime;
                    }
                  })()
                }</span>
              </span>
              <span className="bg-slate-950 text-white rounded-full px-2.5 py-1 text-[9px] font-extrabold uppercase animate-pulse">
                Awaiting Pastor to Join
              </span>
            </div>
          )}

          {/* WebRTC Video Grid */}
          <div className="flex-1 p-4 md:p-6 flex items-center justify-center bg-slate-950">
            <div className={`w-full max-w-6xl grid gap-4 md:gap-6 ${
              activeCallMatch.adminAssistanceStatus === 'joined' 
                ? 'grid-cols-1 md:grid-cols-3' 
                : 'grid-cols-1 md:grid-cols-2'
            }`}>
              
              {/* LOCAL VIDEO */}
              <div className="relative rounded-3xl overflow-hidden border border-white/10 bg-slate-900 aspect-video flex items-center justify-center shadow-2xl">
                <video 
                  ref={localVideoRef} 
                  autoPlay 
                  playsInline 
                  muted 
                  className={`absolute inset-0 w-full h-full object-cover scale-x-[-1] transition-opacity duration-300 ${
                    isLocalReady && !isVideoOff ? 'opacity-100' : 'opacity-0'
                  }`}
                />

                {!isLocalReady && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900">
                    <Loader2 size={32} className="text-pink-400 animate-spin mb-3" />
                    <p className="text-slate-400 text-xs font-semibold">Starting camera…</p>
                    <p className="text-slate-500 text-[10px] mt-1">Allow camera & microphone access</p>
                  </div>
                )}

                {isLocalReady && isVideoOff && (
                  <div className="absolute inset-0 bg-gradient-to-br from-sda-blue/20 to-sda-purple/20 flex flex-col items-center justify-center">
                    <div className="h-20 w-20 rounded-full bg-slate-800 border-2 border-white/20 flex items-center justify-center shadow-xl">
                      <User className="h-10 w-10 text-slate-400" />
                    </div>
                    <span className="text-[10px] text-slate-400 mt-3 font-semibold uppercase tracking-wider">Camera Off</span>
                  </div>
                )}

                <div className="absolute bottom-4 left-4 z-10 rounded-full bg-slate-950/80 px-3.5 py-1.5 text-[10px] font-bold text-white border border-white/10 backdrop-blur-md flex items-center gap-1.5">
                  <div className={`h-1.5 w-1.5 rounded-full ${isVideoOff ? 'bg-slate-400' : 'bg-pink-500 animate-pulse'}`} />
                  {currentUser?.fullName || 'You'} (You)
                  {isMuted && <MicOff size={9} className="text-rose-400 ml-1" />}
                </div>

                {isLocalReady && !isMuted && (
                  <div className="absolute bottom-4 right-4 flex gap-0.5 items-end h-6 z-10 bg-slate-950/50 p-1.5 rounded-lg border border-white/5 backdrop-blur-xs">
                    {[1, 2, 3, 2, 1, 2, 3, 2, 1].map((h, i) => (
                      <span key={i} className="w-[2px] bg-pink-500 rounded-full animate-pulse"
                        style={{ height: `${h * 3}px`, animationDelay: `${i * 0.08}s` }} />
                    ))}
                  </div>
                )}
              </div>

              {/* REMOTE VIDEO */}
              <div className="relative rounded-3xl overflow-hidden border border-white/10 bg-slate-900 aspect-video flex items-center justify-center shadow-2xl">
                <video 
                  ref={remoteVideoRef} 
                  autoPlay 
                  playsInline 
                  className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${isRemoteReady ? 'opacity-100' : 'opacity-0'}`}
                />

                {!isRemoteReady && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900">
                    {partnerProfile.image && (
                      <img 
                        src={partnerProfile.image} 
                        alt="" 
                        className="absolute inset-0 w-full h-full object-cover opacity-10 blur-md"
                      />
                    )}
                    <div className="relative z-10 flex flex-col items-center">
                      <div className="relative">
                        {partnerProfile.image ? (
                          <img src={partnerProfile.image} alt={partnerProfile.fullName}
                            className="h-20 w-20 rounded-full object-cover border-4 border-sda-blue/40 shadow-xl" />
                        ) : (
                          <div className="h-20 w-20 rounded-full bg-slate-800 border-2 border-white/20 flex items-center justify-center">
                            <User className="h-10 w-10 text-slate-400" />
                          </div>
                        )}
                        <div className="absolute -inset-1 rounded-full border-2 border-sda-blue/40 animate-ping" />
                      </div>
                      <div className="mt-4 flex items-center gap-2">
                        <Loader2 size={14} className="text-sda-blue animate-spin" />
                        <p className="text-slate-300 text-xs font-semibold">
                          {connectionState === 'failed' 
                            ? 'Connection failed — check network'
                            : isInitializing
                            ? 'Starting connection…' 
                            : 'Waiting for partner to connect…'}
                        </p>
                      </div>
                      {connectionState === 'connecting' && (
                        <p className="text-slate-500 text-[10px] mt-1">Exchanging ICE candidates via Firestore</p>
                      )}
                    </div>
                  </div>
                )}

                <div className="absolute bottom-4 left-4 z-10 rounded-full bg-slate-950/80 px-3.5 py-1.5 text-[10px] font-bold text-white border border-white/10 backdrop-blur-md flex items-center gap-1.5">
                  <div className={`h-1.5 w-1.5 rounded-full ${isRemoteReady ? 'bg-sda-blue animate-pulse' : 'bg-slate-500'}`} />
                  {partnerProfile.fullName} (Partner)
                  {isRemoteReady && <span className="ml-1 text-emerald-400 text-[9px]">• LIVE</span>}
                </div>

                {isRemoteReady && (
                  <div className="absolute bottom-4 right-4 flex gap-0.5 items-end h-6 z-10 bg-slate-950/50 p-1.5 rounded-lg border border-white/5 backdrop-blur-xs">
                    {[2, 3, 4, 3, 2, 3, 4, 3, 2].map((h, i) => (
                      <span key={i} className="w-[2px] bg-sda-blue rounded-full animate-pulse"
                        style={{ height: `${h * 3}px`, animationDelay: `${i * 0.12}s` }} />
                    ))}
                  </div>
                )}
              </div>

              {/* Admin Video Card */}
              {activeCallMatch.adminAssistanceStatus === 'joined' && (
                <div className="relative rounded-3xl overflow-hidden border border-emerald-500/30 bg-slate-900 aspect-video flex items-center justify-center shadow-2xl animate-fade-in group">
                  <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-xs z-0" />
                  <div className="relative z-10 text-center">
                    <div className="mx-auto h-20 w-20 rounded-full border-4 border-emerald-500 overflow-hidden shadow-2xl bg-slate-800 flex items-center justify-center">
                      <Volume2 className="h-10 w-10 text-emerald-400" />
                    </div>
                    <div className="mt-3 text-xs text-emerald-400 font-bold animate-pulse flex items-center justify-center gap-1">
                      <ShieldCheck size={14} /> Pastor Support Active
                    </div>
                  </div>
                  <div className="absolute bottom-4 left-4 z-10 rounded-full bg-slate-950/70 px-3.5 py-1.5 text-[10px] font-bold text-white border border-emerald-500/20 backdrop-blur-md flex items-center gap-1.5">
                    <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
                    Pastor Support Facilitator (Admin)
                  </div>
                  <div className="absolute bottom-4 right-4 flex gap-0.5 items-end h-6 z-10 bg-slate-950/50 p-1.5 rounded-lg border border-white/5 backdrop-blur-xs">
                    {[3, 4, 5, 4, 3, 4, 5, 4, 3].map((h, i) => (
                      <span
                        key={i}
                        className="w-[2px] bg-emerald-400 rounded-full animate-pulse"
                        style={{ height: `${h * 3}px`, animationDelay: `${i * 0.05}s` }}
                      />
                    ))}
                  </div>
                </div>
              )}

            </div>
          </div>

          {/* Bottom Control Bar */}
          <div className="bg-slate-900 px-8 py-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-xs text-slate-400 flex items-center gap-3 flex-wrap">
              <span>
                Duration: <span className="font-mono text-white text-sm font-bold bg-slate-950 px-2.5 py-1 rounded-lg border border-white/5">{Math.floor(callDuration / 60)}:{(callDuration % 60).toString().padStart(2, '0')}</span>
              </span>
              <span className={`font-bold flex items-center gap-1 ${isLocalReady ? 'text-pink-400' : 'text-slate-500'}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${isLocalReady ? 'bg-pink-400 animate-pulse' : 'bg-slate-600'}`} />
                Cam: {isLocalReady ? 'On' : 'Starting…'}
              </span>
              <span className={`font-bold flex items-center gap-1 ${isRemoteReady ? 'text-emerald-400' : connectionState === 'failed' ? 'text-rose-400' : 'text-amber-400 animate-pulse'}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${isRemoteReady ? 'bg-emerald-400' : connectionState === 'failed' ? 'bg-rose-400' : 'bg-amber-400 animate-pulse'}`} />
                Partner: {isRemoteReady ? '🟢 Live' : connectionState === 'failed' ? '🔴 Failed' : '🟡 Connecting…'}
              </span>
            </div>
            
            {/* Center controls */}
            <div className="flex items-center gap-4">
              <button 
                type="button" 
                onClick={toggleVideo}
                className={`h-12 w-12 rounded-full flex items-center justify-center border transition-all cursor-pointer shadow-md ${
                  isVideoOff 
                    ? "bg-rose-600 border-rose-500 text-white" 
                    : "bg-slate-800 hover:bg-slate-700 border-white/10 text-white"
                }`}
              >
                {isVideoOff ? <VideoOff size={18} /> : <Video size={18} />}
              </button>
              <button 
                type="button" 
                onClick={toggleMute}
                className={`h-12 w-12 rounded-full flex items-center justify-center border transition-all cursor-pointer shadow-md ${
                  isMuted 
                    ? "bg-rose-600 border-rose-500 text-white" 
                    : "bg-slate-800 hover:bg-slate-700 border-white/10 text-white"
                }`}
              >
                {isMuted ? <MicOff size={18} /> : <Mic size={18} />}
              </button>

              {/* Admin Assistance Button */}
              {(() => {
                if (activeCallMatch.adminAssistanceStatus === 'joined') {
                  return (
                    <div className="px-4 py-2.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-bold flex items-center gap-1.5">
                      <ShieldCheck size={14} className="animate-pulse" />
                      <span>Admin Present</span>
                    </div>
                  );
                } else if (activeCallMatch.adminAssistanceStatus === 'active') {
                  return (
                    <div className="px-4 py-2.5 rounded-full bg-rose-500/10 text-rose-455 border border-rose-500/20 text-xs font-bold flex items-center gap-1.5 animate-pulse">
                      <Loader2 size={14} className="animate-spin text-rose-500" />
                      <span>Waiting for Pastor...</span>
                    </div>
                  );
                } else if (activeCallMatch.adminAssistanceStatus === 'scheduled') {
                  return (
                    <div className="px-4 py-2.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 text-xs font-bold flex items-center gap-1.5 animate-pulse">
                      <CalendarRange size={14} />
                      <span>Scheduled: {
                        (() => {
                          try {
                            return new Date(activeCallMatch.scheduledCallTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                          } catch(e) {
                            return activeCallMatch.scheduledCallTime;
                          }
                        })()
                      }</span>
                    </div>
                  );
                } else if (activeCallMatch.adminAssistanceStatus === 'left') {
                  return (
                    <div className="px-4 py-2.5 rounded-full bg-slate-800 text-slate-400 border border-white/5 text-xs font-semibold">
                      Support Concluded
                    </div>
                  );
                } else {
                  return null;
                }
              })()}

              <button
                type="button"
                onClick={handleHangUp}
                className="px-6 h-12 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center gap-2 text-xs font-extrabold shadow-lg shadow-rose-600/20 border border-rose-500/20 cursor-pointer transition-all active:scale-[0.97]"
              >
                <Phone size={16} className="rotate-[135deg]" />
                <span>Hang Up</span>
              </button>
            </div>

            {/* Fast-forward/Skip button */}
            {activeCallMatch.adminAssistanceStatus === 'joined' ? (
              <button
                type="button"
                onClick={handleAdminLeave}
                className="text-xs font-bold text-emerald-400 hover:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 px-4 py-2 rounded-xl border border-emerald-500/20 cursor-pointer transition-colors"
              >
                Skip Admin Facilitation ≫
              </button>
            ) : (
              <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                Active SDA Meet
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── POST-CALL SCORING & EVALUATION MODAL ── */}
      {completedCallMatch && partnerProfile && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
          <div className="w-full max-w-lg rounded-[32px] border border-white/10 bg-slate-900 text-slate-100 shadow-2xl p-6 md:p-8 space-y-6 max-h-[90vh] overflow-y-auto animate-scale-up">
            {/* Header */}
            <div className="border-b border-white/5 pb-4">
              <span className="text-[9px] font-extrabold text-pink-400 uppercase tracking-widest flex items-center gap-1.5">
                <Star size={11} className="fill-current text-pink-500" /> Post-Call Matrimony Evaluation
              </span>
              <h3 className="text-xl font-serif font-bold text-white mt-1">
                Scoring & Action Desk for {partnerProfile.fullName}
              </h3>
              <p className="text-xs text-slate-400 mt-1">Please rate the call based on your connection criteria and choose the next steps.</p>
            </div>

            <form onSubmit={handleReviewSubmit} className="space-y-6">
              
              {/* Scoring criteria (1-5 stars) */}
              <div className="space-y-4">
                <h4 className="text-xs font-extrabold text-sda-blue uppercase tracking-widest">1. Connection Evaluation</h4>
                
                {/* Criteria 1: Spiritual Alignment */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-200">Spiritual & Faith Alignment</span>
                    <span className="font-bold text-pink-400 bg-pink-500/10 px-2 py-0.5 rounded-md border border-pink-500/20">{spiritualRating} / 5 Stars</span>
                  </div>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setSpiritualRating(star)}
                        className="hover:scale-115 transition-transform cursor-pointer text-slate-400"
                      >
                        <Star
                          size={24}
                          className={star <= spiritualRating ? "fill-pink-500 text-pink-500" : "text-slate-655 fill-slate-700/20"}
                        />
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] text-slate-400">Sabbath observance, theological views, and Adventist church values.</p>
                </div>

                {/* Criteria 2: Communication */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-200">Communication & Chemistry</span>
                    <span className="font-bold text-pink-400 bg-pink-500/10 px-2 py-0.5 rounded-md border border-pink-500/20">{communicationRating} / 5 Stars</span>
                  </div>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setCommunicationRating(star)}
                        className="hover:scale-115 transition-transform cursor-pointer text-slate-400"
                      >
                        <Star
                          size={24}
                          className={star <= communicationRating ? "fill-pink-500 text-pink-500" : "text-slate-655 fill-slate-700/20"}
                        />
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] text-slate-400">Dialogue flow, conversational openness, and personal chemistry.</p>
                </div>

                {/* Criteria 3: Life Goals */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-200">Life Goals & Lifestyle Alignment</span>
                    <span className="font-bold text-pink-400 bg-pink-500/10 px-2 py-0.5 rounded-md border border-pink-500/20">{lifeGoalsRating} / 5 Stars</span>
                  </div>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setLifeGoalsRating(star)}
                        className="hover:scale-115 transition-transform cursor-pointer text-slate-400"
                      >
                        <Star
                          size={24}
                          className={star <= lifeGoalsRating ? "fill-pink-500 text-pink-500" : "text-slate-655 fill-slate-700/20"}
                        />
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] text-slate-400">Location preferences, health/lifestyle values, and career compatibility.</p>
                </div>
              </div>

              {/* Decision Section */}
              <div className="space-y-4 border-t border-white/5 pt-4">
                <h4 className="text-xs font-extrabold text-sda-blue uppercase tracking-widest font-sans">2. Matrimony Connection Decision</h4>
                
                <div className="space-y-3">
                  {/* Option 1: Fix Connection */}
                  <label className={`flex items-start gap-3 p-3.5 rounded-2xl border cursor-pointer transition-all ${
                    connectionDecision === "fixed" 
                      ? "border-amber-500/60 bg-amber-500/5 text-amber-200" 
                      : "border-white/5 bg-slate-950/20 text-slate-350 hover:bg-slate-950/30"
                  }`}>
                    <input
                      type="radio"
                      name="connectionDecision"
                      value="fixed"
                      checked={connectionDecision === "fixed"}
                      onChange={() => setConnectionDecision("fixed")}
                      className="mt-1 accent-amber-500"
                    />
                    <div className="text-xs space-y-0.5">
                      <span className="font-extrabold flex items-center gap-1.5 text-slate-100">
                        <Sparkles size={13} className="text-amber-400 fill-current" />
                        Fix Connection (Engage / Lock status)
                      </span>
                      <p className="text-[10px] text-slate-400">Commit to this candidate. This will lock your connection status and show a fixed badge.</p>
                    </div>
                  </label>

                  {/* Option 2: Explore others */}
                  <label className={`flex items-start gap-3 p-3.5 rounded-2xl border cursor-pointer transition-all ${
                    connectionDecision === "explore" 
                      ? "border-purple-500/60 bg-purple-500/5 text-purple-200" 
                      : "border-white/5 bg-slate-950/20 text-slate-350 hover:bg-slate-950/30"
                  }`}>
                    <input
                      type="radio"
                      name="connectionDecision"
                      value="explore"
                      checked={connectionDecision === "explore"}
                      onChange={() => setConnectionDecision("explore")}
                      className="mt-1 accent-purple-500"
                    />
                    <div className="text-xs space-y-0.5">
                      <span className="font-extrabold flex items-center gap-1.5 text-slate-100">
                        <CalendarRange size={13} className="text-purple-400" />
                        Keep and Explore Others
                      </span>
                      <p className="text-[10px] text-slate-400">Retain this accepted match as a valid option, but continue exploring other opposite-gender profiles.</p>
                    </div>
                  </label>

                  {/* Option 3: Reject match */}
                  <label className={`flex items-start gap-3 p-3.5 rounded-2xl border cursor-pointer transition-all ${
                    connectionDecision === "rejected" 
                      ? "border-rose-500/60 bg-rose-500/5 text-rose-200" 
                      : "border-white/5 bg-slate-950/20 text-slate-350 hover:bg-slate-950/30"
                  }`}>
                    <input
                      type="radio"
                      name="connectionDecision"
                      value="rejected"
                      checked={connectionDecision === "rejected"}
                      onChange={() => setConnectionDecision("rejected")}
                      className="mt-1 accent-rose-500"
                    />
                    <div className="text-xs space-y-0.5">
                      <span className="font-extrabold flex items-center gap-1.5 text-rose-400">
                        <Ban size={13} className="text-rose-500" />
                        Reject Connection (Close channel)
                      </span>
                      <p className="text-[10px] text-slate-400">Mark this match as rejected. This will dissolve the connection and remove it from your list.</p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex gap-4 pt-3 border-t border-white/5">
                <button
                  type="submit"
                  disabled={isSubmittingReview}
                  className="flex-1 rounded-2xl bg-gradient-to-r from-pink-500 to-sda-purple hover:opacity-95 text-white font-extrabold py-3.5 text-xs shadow-lg flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98] disabled:opacity-50"
                >
                  {isSubmittingReview ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Submitting Evaluation...</span>
                    </>
                  ) : (
                    <span>Submit Evaluation & Save Connection</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
