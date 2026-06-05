import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Video, CalendarRange, X, Check, Loader2, Heart } from "lucide-react";
import { DatabaseService } from "../services/DatabaseService";

const MOCK_PROFILES_MAP = {
  "mock-user-id": { fullName: "Thaheera Naseere", denomination: "SDA Member", profilePhoto: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300&auto=format&fit=crop&q=80" },
  "sda-1": { fullName: "Sarah Andrews", denomination: "General Conference SDA", profilePhoto: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=500" },
  "sda-2": { fullName: "Jonathan Miller", denomination: "SDA Reform Movement", profilePhoto: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=500" },
  "sda-3": { fullName: "Elena Petrova", denomination: "General Conference SDA", profilePhoto: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=500" },
  "sda-4": { fullName: "David Ebenezer", denomination: "General Conference SDA", profilePhoto: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=500" },
  "sda-5": { fullName: "Rebecca Vance", denomination: "General Conference SDA", profilePhoto: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=500" },
  "sda-6": { fullName: "Samuel Adebayo", denomination: "General Conference SDA", profilePhoto: "https://images.unsplash.com/photo-1621574539437-4b7cb63120b8?auto=format&fit=crop&q=80&w=500" }
};

const getUserDetail = (userId, usersList) => {
  const found = usersList.find((u) => u.uid === userId || u.id === userId);
  if (found) return found;
  if (MOCK_PROFILES_MAP[userId]) return MOCK_PROFILES_MAP[userId];
  return { fullName: `User (${userId.slice(0, 6)})`, denomination: "SDA Member", profilePhoto: "" };
};

const VideoCallSupport = () => {
  const [matches, setMatches] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState([]);
  const [scheduleTimes, setScheduleTimes] = useState({});

  const addToast = (message, type = "success") => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  useEffect(() => {
    setLoading(true);

    const unsubscribeUsers = DatabaseService.subscribeAllUsers((list) => {
      setUsers(list);
    });

    const unsubscribeMatches = DatabaseService.subscribeMatches((list) => {
      // Filter matches that require pastoral coordination/assistance
      const supportMatches = list.filter(
        (m) => m.adminAssistanceStatus && m.adminAssistanceStatus !== "none"
      );
      setMatches(supportMatches);
      setLoading(false);
    });

    return () => {
      unsubscribeUsers();
      unsubscribeMatches();
    };
  }, []);

  const handleScheduleCall = async (match, time) => {
    if (!time) {
      addToast("Please select a valid date & time.", "error");
      return;
    }
    try {
      await DatabaseService.scheduleAdminAssistance(match.user1Id, match.user2Id, time);
      addToast("Support call scheduled successfully!", "success");
    } catch (err) {
      console.error("Error scheduling support call:", err);
      addToast("Failed to schedule call.", "error");
    }
  };

  const handleJoinCall = async (match) => {
    try {
      await DatabaseService.joinAdminAssistance(match.user1Id, match.user2Id);
      addToast("Joined the facilitation meeting room.", "success");
    } catch (err) {
      console.error("Error joining call:", err);
      addToast("Failed to start meeting.", "error");
    }
  };

  const handleLeaveCall = async (match) => {
    try {
      await DatabaseService.leaveAdminAssistance(match.user1Id, match.user2Id);
      addToast("Pastor left the meeting room.", "info");
    } catch (err) {
      console.error("Error leaving call:", err);
      addToast("Failed to end support session.", "error");
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      
      {/* Header Panel */}
      <div className="flex items-center justify-between border-b border-blue-500/10 pb-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-800 dark:text-slate-100">
            Video Call Support Desk
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Monitor live GMeet matchmaking rooms, schedule pastoral timeslots, and join active sessions.
          </p>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-pink-500/10 text-pink-600 dark:bg-pink-400/10 dark:text-pink-400">
          <Video size={20} className="animate-pulse" />
        </div>
      </div>

      {/* Main List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="glass-panel h-48 w-full animate-pulse rounded-3xl bg-slate-200/50 dark:bg-slate-700/50"></div>
          ))}
        </div>
      ) : matches.length === 0 ? (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="glass-panel text-center py-16 px-4 rounded-3xl"
        >
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-slate-150 dark:bg-slate-800 text-slate-400 dark:text-slate-500">
            <Video size={28} />
          </div>
          <h3 className="font-display text-lg font-bold text-slate-800 dark:text-slate-200">No calls awaiting support</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs mx-auto">
            When users mutually click "Request Admin Assistance" inside an active meeting, requests will instantly appear here.
          </p>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <AnimatePresence mode="popLayout">
            {matches.map((match) => {
              const u1 = getUserDetail(match.user1Id, users);
              const u2 = getUserDetail(match.user2Id, users);

              const status = match.adminAssistanceStatus;
              const isSupportPending = status === "pending";
              const isSupportRequested = status === "active";
              const isSupportScheduled = status === "scheduled";
              const isSupportActive = status === "joined";
              const isSupportLeft = status === "left";

              return (
                <motion.div
                  key={match.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className={`glass-panel p-6 rounded-[28px] border transition-all duration-200 flex flex-col justify-between gap-5 ${
                    isSupportRequested || isSupportPending ? "border-rose-500/35 bg-rose-500/5" : "border-white/10"
                  }`}
                >
                  {/* Both Users side-by-side header */}
                  <div className="flex items-center justify-between gap-2 border-b border-blue-500/10 pb-3.5">
                    <div className="flex items-center gap-3">
                      {u1.profilePhoto ? (
                        <img src={u1.profilePhoto} alt={u1.fullName} className="w-12 h-12 rounded-full object-cover border border-white/20 shadow-sm" />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-slate-200 flex items-center justify-center text-slate-500"><Heart size={20} /></div>
                      )}
                      <div className="text-xs leading-tight">
                        <p className="font-extrabold text-slate-800 dark:text-slate-100">{u1.fullName}</p>
                        <p className="text-slate-400 text-[10px] mt-0.5">{u1.denomination}</p>
                      </div>
                    </div>

                    <div className="text-slate-300 font-extrabold text-[10px] tracking-wider uppercase">VS</div>

                    <div className="flex items-center gap-3 text-right">
                      <div className="text-xs leading-tight">
                        <p className="font-extrabold text-slate-800 dark:text-slate-100">{u2.fullName}</p>
                        <p className="text-slate-400 text-[10px] mt-0.5">{u2.denomination}</p>
                      </div>
                      {u2.profilePhoto ? (
                        <img src={u2.profilePhoto} alt={u2.fullName} className="w-12 h-12 rounded-full object-cover border border-white/20 shadow-sm" />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-slate-200 flex items-center justify-center text-slate-500"><Heart size={20} /></div>
                      )}
                    </div>
                  </div>

                  {/* Status Indicator */}
                  <div className="space-y-3">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-405 font-bold uppercase tracking-wider text-[10px]">Facilitator Status:</span>
                      {isSupportPending && (
                        <span className="bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 font-extrabold text-[9px] px-2.5 py-1 rounded-full uppercase tracking-wider">
                          ⏳ Pending Confirmation
                        </span>
                      )}
                      {isSupportRequested && (
                        <span className="bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 font-extrabold text-[9px] px-2.5 py-1 rounded-full uppercase tracking-wider animate-pulse">
                          🚨 Help Requested
                        </span>
                      )}
                      {isSupportScheduled && (
                        <span className="bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 font-extrabold text-[9px] px-2.5 py-1 rounded-full uppercase tracking-wider">
                          📅 Scheduled
                        </span>
                      )}
                      {isSupportActive && (
                        <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-extrabold text-[9px] px-2.5 py-1 rounded-full uppercase tracking-wider animate-pulse">
                          🟢 Live Active Call
                        </span>
                      )}
                      {isSupportLeft && (
                        <span className="bg-slate-500/10 border border-slate-500/20 text-slate-605 dark:text-slate-400 font-extrabold text-[9px] px-2.5 py-1 rounded-full uppercase tracking-wider">
                          ✓ Finished
                        </span>
                      )}
                    </div>

                    {/* Display time if scheduled */}
                    {match.scheduledCallTime && (
                      <div className="bg-amber-500/5 border border-amber-500/10 rounded-xl p-3 flex items-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-450">
                        <CalendarRange size={15} />
                        <span>Scheduled: {new Date(match.scheduledCallTime).toLocaleString()}</span>
                      </div>
                    )}
                  </div>

                  {/* Actions Drawer */}
                  <div className="border-t border-blue-500/5 pt-4 flex flex-col gap-2">
                    {/* A. Request Pending or Active: Accept, Schedule, or Wait for partner */}
                    {(isSupportRequested || isSupportPending) && (
                      <div className="space-y-3">
                        {isSupportRequested ? (
                          <button
                            type="button"
                            onClick={() => handleJoinCall(match)}
                            className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold py-3 rounded-2xl text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md cursor-pointer transition-all active:scale-[0.98]"
                          >
                            <Check size={14} />
                            <span>Accept & Join Call Now</span>
                          </button>
                        ) : (
                          <div className="rounded-2xl bg-amber-500/10 border border-amber-500/20 p-3 text-xs text-amber-700">
                            This match has requested admin assistance and is waiting for the second participant to confirm or be scheduled.
                          </div>
                        )}

                        <div className="relative flex py-1 items-center justify-center">
                          <div className="flex-grow border-t border-slate-200 dark:border-slate-800"></div>
                          <span className="flex-shrink mx-4 text-[9px] text-slate-400 font-extrabold uppercase tracking-widest">Or Schedule Call</span>
                          <div className="flex-grow border-t border-slate-200 dark:border-slate-800"></div>
                        </div>

                        <div className="space-y-2">
                          <label className="text-[10px] font-bold text-slate-550 dark:text-slate-400 uppercase tracking-widest block">
                            Choose Facilitation Timeslot
                          </label>
                          <div className="flex gap-2">
                            <input
                              type="datetime-local"
                              required
                              value={scheduleTimes[match.id] || ""}
                              onChange={(e) => setScheduleTimes((prev) => ({ ...prev, [match.id]: e.target.value }))}
                              className="flex-1 bg-blue-500/5 dark:bg-slate-950 border border-blue-500/10 rounded-xl p-2.5 text-xs outline-none focus:ring-2 focus:ring-pink-500"
                            />
                            <button
                              type="button"
                              onClick={() => handleScheduleCall(match, scheduleTimes[match.id])}
                              className="bg-gradient-to-r from-pink-500 to-blue-600 text-white font-extrabold px-4 py-2.5 rounded-xl text-xs uppercase tracking-wider cursor-pointer shadow-md transition-all active:scale-[0.98]"
                            >
                              Schedule
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* B. Scheduled: Start meeting */}
                    {isSupportScheduled && (
                      <button
                        type="button"
                        onClick={() => handleJoinCall(match)}
                        className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold py-3 rounded-2xl text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md cursor-pointer transition-all active:scale-[0.98]"
                      >
                        <Video size={14} />
                        <span>Start Scheduled Call</span>
                      </button>
                    )}

                    {/* C. Joined/Active: Leave support */}
                    {isSupportActive && (
                      <div className="space-y-3">
                        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs rounded-xl leading-relaxed">
                          Facilitation is active. Users are seeing your live presence indicator.
                        </div>
                        <button
                          type="button"
                          onClick={() => handleLeaveCall(match)}
                          className="w-full bg-rose-600 hover:bg-rose-700 text-white font-extrabold py-3 rounded-2xl text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md cursor-pointer transition-all active:scale-[0.98]"
                        >
                          <X size={14} />
                          <span>Leave Session</span>
                        </button>
                      </div>
                    )}

                    {/* D. Finished: Status banner */}
                    {isSupportLeft && (
                      <p className="text-xs text-center text-slate-400 italic">
                        Matrimonial call mediation completed.
                      </p>
                    )}
                  </div>

                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Toast Notification Container */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 30, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className={`flex items-center gap-3 rounded-2xl p-4 shadow-xl border backdrop-blur-md ${
                toast.type === "success" 
                  ? "bg-emerald-500/90 text-white border-emerald-400/30" 
                  : toast.type === "error"
                  ? "bg-rose-500/90 text-white border-rose-400/30"
                  : toast.type === "warning"
                  ? "bg-yellow-500/90 text-slate-900 border-yellow-400/30"
                  : "bg-blue-600/90 text-white border-blue-500/30"
              }`}
            >
              <span className="text-xs font-semibold">{toast.message}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

    </div>
  );
};

export default VideoCallSupport;
