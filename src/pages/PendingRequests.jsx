import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Hourglass, AlertCircle, X, Check, HeartCrack } from "lucide-react";
import confetti from "canvas-confetti";
import { DatabaseService } from "../services/DatabaseService";
import PendingRequestCard from "../components/PendingRequestCard";
import Modal from "../components/Modal";

const PendingRequests = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState([]);

  // Modal States
  const [rejectUser, setRejectUser] = useState(null); // stores user object
  const [rejectionReason, setRejectionReason] = useState("");
  const [flagUser, setFlagUser] = useState(null); // stores user object
  const [flagReason, setFlagReason] = useState("");

  const addToast = (message, type = "success") => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  useEffect(() => {
    setLoading(true);
    const unsubscribe = DatabaseService.subscribePendingUsers((list) => {
      setUsers(list);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleApprove = async (uid, name) => {
    try {
      await DatabaseService.approveUser(uid);
    } catch (err) {
      console.error("Error approving user:", err);
    }
    
    // Trigger approval confetti celebration
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      colors: ["#ec4899", "#8b5cf6", "#10b981"]
    });

    addToast(`Successfully approved ${name}'s profile!`, "success");
    setUsers((prev) => prev.filter((u) => u.uid !== uid));
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectionReason.trim()) {
      addToast("Please provide a rejection reason.", "error");
      return;
    }

    const uid = rejectUser.uid;
    const name = rejectUser.fullName;

    try {
      await DatabaseService.rejectUser(uid, rejectionReason);
    } catch (err) {
      console.error("Error rejecting user:", err);
    }
    
    addToast(`Profile for ${name} has been rejected.`, "info");
    setUsers((prev) => prev.filter((u) => u.uid !== uid));
    setRejectUser(null);
    setRejectionReason("");
  };

  const handleFlagSubmit = async (e) => {
    e.preventDefault();
    if (!flagReason.trim()) {
      addToast("Please provide a reason for flagging.", "error");
      return;
    }

    const uid = flagUser.uid;
    const name = flagUser.fullName;

    try {
      await DatabaseService.flagUser(uid, flagReason);
    } catch (err) {
      console.error("Error flagging user:", err);
    }
    
    addToast(`Profile for ${name} flagged as warning.`, "warning");
    setUsers((prev) => prev.filter((u) => u.uid !== uid));
    setFlagUser(null);
    setFlagReason("");
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      
      {/* Overview header */}
      <div className="flex items-center justify-between border-b border-blue-500/10 pb-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-800 dark:text-slate-100">
            Pending Registrations Queue
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Verify new profile credentials, bios, and approve/reject/flag accounts.
          </p>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:bg-amber-400/10 dark:text-amber-400">
          <Hourglass size={20} className="animate-[spin_4s_linear_infinite]" />
        </div>
      </div>

      {/* Main List Grid */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="glass-panel h-48 w-full animate-pulse rounded-3xl bg-slate-200/50 dark:bg-slate-700/50"></div>
          ))}
        </div>
      ) : users.length === 0 ? (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="glass-panel text-center py-16 px-4 rounded-3xl"
        >
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <Check size={28} />
          </div>
          <h3 className="font-display text-lg font-bold text-slate-800 dark:text-slate-200">All caught up!</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs mx-auto">
            There are no pending profile verification requests currently waiting in the database queue.
          </p>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          <AnimatePresence mode="popLayout">
            {users.map((user) => (
              <motion.div
                key={user.uid}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, x: -60 }}
                transition={{ duration: 0.25 }}
              >
                <PendingRequestCard
                  user={user}
                  onApprove={handleApprove}
                  onReject={(u) => setRejectUser(u)}
                  onFlag={(u) => setFlagUser(u)}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Rejection Modal */}
      <Modal
        isOpen={!!rejectUser}
        onClose={() => setRejectUser(null)}
        title="Confirm Profile Rejection"
      >
        <form onSubmit={handleRejectSubmit} className="space-y-4">
          <div className="rounded-xl bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-400 flex items-start gap-2">
            <HeartCrack size={16} className="flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Rejecting Profile: {rejectUser?.fullName}</p>
              <p className="mt-0.5">Please provide an administrative reason. This will be stored and logged in their records.</p>
            </div>
          </div>
          
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Rejection Reason
            </label>
            <textarea
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Inappropriate profile photo, vague bio or unverified claims..."
              className="w-full rounded-xl border border-blue-500/10 bg-blue-500/5 p-3 text-xs outline-none focus:ring-2 focus:ring-rose-500 dark:border-blue-900/30"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setRejectUser(null)}
              className="flex-1 rounded-xl bg-blue-500/5 hover:bg-blue-500/10 px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 rounded-xl bg-rose-500 text-white hover:bg-rose-600 px-4 py-2 text-xs font-bold shadow-md"
            >
              Confirm Reject
            </button>
          </div>
        </form>
      </Modal>

      {/* Flag Warning Modal */}
      <Modal
        isOpen={!!flagUser}
        onClose={() => setFlagUser(null)}
        title="Flag User Account"
      >
        <form onSubmit={handleFlagSubmit} className="space-y-4">
          <div className="rounded-xl bg-yellow-500/10 p-3 text-xs text-yellow-700 dark:text-yellow-400 flex items-start gap-2">
            <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Flagging Account: {flagUser?.fullName}</p>
              <p className="mt-0.5">Flagging a user adds a warning badge and automatically prevents them from matchmaking algorithms.</p>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Flag Reason
            </label>
            <textarea
              rows={3}
              value={flagReason}
              onChange={(e) => setFlagReason(e.target.value)}
              placeholder="e.g. Reported for suspicious behavior, multiple mismatch flags..."
              className="w-full rounded-xl border border-blue-500/10 bg-blue-500/5 p-3 text-xs outline-none focus:ring-2 focus:ring-yellow-500 dark:border-blue-900/30"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setFlagUser(null)}
              className="flex-1 rounded-xl bg-blue-500/5 hover:bg-blue-500/10 px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 rounded-xl bg-yellow-500 text-slate-900 hover:bg-yellow-600 px-4 py-2 text-xs font-bold shadow-md"
            >
              Flag Profile
            </button>
          </div>
        </form>
      </Modal>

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

export default PendingRequests;
