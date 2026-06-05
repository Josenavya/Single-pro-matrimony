import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  AlertTriangle, 
  Search, 
  User, 
  Calendar, 
  MapPin, 
  Briefcase, 
  GraduationCap, 
  Heart, 
  Compass, 
  ShieldAlert, 
  Check, 
  X, 
  Trash2,
  Bell,
  MessageSquare,
  ArrowLeft
} from "lucide-react";
import { DatabaseService } from "../services/DatabaseService";

const ReportedProfiles = () => {
  const [reports, setReports] = useState([]);
  const [selectedReport, setSelectedReport] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState([]);
  
  // Warning reason modal state
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [warningReason, setWarningReason] = useState("");

  // Delete user modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteReason, setDeleteReason] = useState("");
  const [submittingAction, setSubmittingAction] = useState(false);

  const addToast = (message, type = "success") => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const [initialLoaded, setInitialLoaded] = useState(false);

  useEffect(() => {
    setLoading(true);
    const unsubscribe = DatabaseService.subscribeAllReports((list) => {
      setReports(list);
      
      setInitialLoaded((prevLoaded) => {
        if (!prevLoaded) {
          const pending = list.filter(r => r.status === "pending");
          setSelectedReport(pending[0] || list[0] || null);
          return true;
        }
        return prevLoaded;
      });
      
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Filter reports by search query
  const filteredReports = reports.filter((r) => {
    const words = searchQuery.toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length === 0) return true;

    return words.every((word) => {
      const reportedName = r.reportedDetails?.fullName?.toLowerCase() || "";
      const reporterName = r.reporterDetails?.fullName?.toLowerCase() || "";
      const reasonText = r.reason?.toLowerCase() || "";
      
      return reportedName.includes(word) || reporterName.includes(word) || reasonText.includes(word);
    });
  });

  const activePendingCount = reports.filter(r => r.status === "pending").length;

  const handleDismiss = async (reportId) => {
    if (!reportId) {
      addToast("No report selected to dismiss.", "error");
      return;
    }
    setSubmittingAction(true);
    try {
      await DatabaseService.dismissReport(reportId);
    } catch (err) {
      console.error(err);
    } finally {
      addToast(`Report #${reportId} dismissed successfully.`, "success");
      setSelectedReport(null);
      setSubmittingAction(false);
    }
  };

  const handleWarning = async () => {
    if (!selectedReport) {
      addToast("No report selected to warn.", "error");
      return;
    }
    if (!warningReason.trim()) {
      addToast("Please provide a warning message for this user.", "error");
      return;
    }
    setSubmittingAction(true);
    const reportedName = selectedReport.reportedDetails?.fullName || "Candidate";
    try {
      await DatabaseService.flagUserAndResolve(selectedReport.id, selectedReport.reportedId, warningReason);
    } catch (err) {
      console.error(err);
    } finally {
      addToast(`Warning issued to user "${reportedName}" successfully.`, "success");
      setShowWarningModal(false);
      setWarningReason("");
      setSelectedReport(null);
      setSubmittingAction(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedReport) {
      addToast("No report selected to delete.", "error");
      return;
    }
    if (!deleteReason.trim()) {
      addToast("Please provide a reason for deleting this user.", "error");
      return;
    }
    setSubmittingAction(true);
    const reportedName = selectedReport.reportedDetails?.fullName || "Candidate";
    try {
      await DatabaseService.banUserAndResolve(selectedReport.id, selectedReport.reportedId, deleteReason);
    } catch (err) {
      console.error(err);
    } finally {
      addToast(`User "${reportedName}" deleted from the website successfully.`, "success");
      setShowDeleteModal(false);
      setDeleteReason("");
      setSelectedReport(null);
      setSubmittingAction(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] w-full overflow-hidden text-slate-800 dark:text-slate-100">
      
      {/* 1. Left Sidebar: Reported Profiles list */}
      <div className={`w-full md:w-[380px] flex-shrink-0 border-r border-blue-500/10 bg-white/10 dark:bg-slate-900/10 flex flex-col p-4 overflow-y-auto ${selectedReport ? 'hidden md:flex' : 'flex'}`}>
        <div className="mb-4">
          <h3 className="font-display font-bold text-slate-800 dark:text-slate-200 text-sm flex items-center gap-1.5">
            <AlertTriangle size={16} className="text-amber-500" />
            Reported Profiles Desk ({activePendingCount} Pending)
          </h3>
          <p className="text-[10px] text-slate-400">Review reported member behaviors and enforce compliance.</p>
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search reports by name, reason..."
            className="w-full rounded-xl border border-blue-500/15 bg-white/50 p-2.5 pl-9 pr-10 text-xs outline-none focus:ring-2 focus:ring-pink-500 dark:border-blue-900/30 dark:bg-slate-950/20"
          />
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            <Search size={14} />
          </div>
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-250"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-28 w-full animate-pulse rounded-2xl bg-slate-250/50 dark:bg-slate-800/40"></div>
            ))}
          </div>
        ) : filteredReports.length === 0 ? (
          <div className="text-center py-10 text-xs text-slate-400">
            No moderation reports found.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredReports.map((r) => {
              const isSelected = selectedReport?.id === r.id;
              const isPending = r.status === "pending";
              return (
                <div
                  key={r.id}
                  onClick={() => setSelectedReport(r)}
                  className={`glass-panel p-4 rounded-2xl border text-xs flex flex-col justify-between cursor-pointer transition-all duration-200 ${
                    isSelected
                      ? "border-pink-500 bg-pink-500/5 shadow-md"
                      : "border-blue-500/10 hover:border-pink-500/20 bg-white/20 dark:bg-slate-900/20"
                  }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <span className="font-mono text-[9px] text-blue-600 dark:text-blue-400 font-bold">REPORT: {r.id}</span>
                      <h4 className="font-display font-extrabold text-slate-800 dark:text-slate-200 mt-0.5">
                        {r.reportedDetails?.fullName || "Reported Candidate"}
                      </h4>
                    </div>
                    <span className={`rounded-full px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider ${
                      isPending
                        ? "bg-amber-500/20 text-amber-500 border border-amber-500/20"
                        : r.actionTaken === "banned"
                        ? "bg-rose-500/20 text-rose-500 border border-rose-500/20"
                        : r.actionTaken === "warned"
                        ? "bg-amber-500/20 text-amber-500 border border-amber-500/20"
                        : r.actionTaken === "flagged"
                        ? "bg-pink-500/20 text-pink-500 border border-pink-500/20"
                        : "bg-slate-500/20 text-slate-400 border border-slate-500/20"
                    }`}>
                      {isPending ? "Pending" : r.actionTaken || "Resolved"}
                    </span>
                  </div>

                  <p className="text-slate-500 dark:text-slate-400 line-clamp-2 mt-2 italic">
                    "{r.reason}"
                  </p>

                  <div className="flex justify-between items-center mt-3 pt-2 border-t border-blue-500/5 text-[9px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <User size={10} /> By: {r.reporterDetails?.fullName || "Member"}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar size={10} /> {new Date(r.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Right Side: Moderation Inspection Workspace */}
      <div className={`flex-1 flex flex-col overflow-y-auto p-4 md:p-6 space-y-6 bg-slate-900/20 ${selectedReport ? 'flex' : 'hidden md:flex'}`}>
        {selectedReport ? (
          <>
            {/* Back button on mobile */}
            <div className="md:hidden flex mb-2">
              <motion.button
                whileHover={{ scale: 1.02, x: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setSelectedReport(null)}
                className="flex items-center gap-1.5 rounded-xl border border-pink-500/30 bg-pink-500/5 hover:bg-pink-500/10 text-pink-605 dark:text-pink-400 font-bold px-3 py-2 text-xs transition-all cursor-pointer"
              >
                <ArrowLeft size={14} />
                <span>Back to Reports List</span>
              </motion.button>
            </div>

            {/* Report Context Alert Banner */}
            <div className={`p-5 rounded-[24px] border flex items-start gap-4 ${
              selectedReport.status === "pending"
                ? "bg-amber-500/10 border-amber-500/20 text-amber-100"
                : "bg-emerald-500/10 border-emerald-500/20 text-emerald-100"
            }`}>
              <ShieldAlert className={`h-6 w-6 flex-shrink-0 ${
                selectedReport.status === "pending" ? "text-amber-500" : "text-emerald-500"
              }`} />
              <div className="space-y-1 text-xs">
                <span className="font-mono text-[9px] uppercase tracking-wider font-bold">Active Complaint File</span>
                <p className="text-slate-700 dark:text-slate-300 font-semibold text-sm">
                  Reported by <span className="font-bold text-slate-800 dark:text-slate-100">{selectedReport.reporterDetails?.fullName || "Anonymous Member"}</span>
                </p>
                <div className="bg-slate-950/20 p-3.5 rounded-xl border border-white/5 mt-2 text-slate-600 dark:text-slate-350 italic">
                  <span className="font-bold uppercase tracking-wider text-[8px] text-blue-400 block not-italic mb-1">Reason Stated:</span>
                  "{selectedReport.reason}"
                </div>
              </div>
            </div>

            {/* Profile Detail Layout */}
            <div className="glass-panel overflow-hidden rounded-[32px] border border-white/10 shadow-lg flex flex-col lg:flex-row min-h-[400px]">
              
              {/* Photo Column */}
              <div className="relative h-64 lg:h-auto lg:w-80 flex-shrink-0">
                <img
                  src={selectedReport.reportedDetails?.profilePhoto}
                  alt={selectedReport.reportedDetails?.fullName}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-transparent"></div>
                <div className="absolute bottom-5 left-5 text-white">
                  <span className="rounded-full bg-pink-500/20 border border-pink-500/30 px-2.5 py-0.5 text-[9px] font-bold text-pink-400 uppercase">
                    {selectedReport.reportedDetails?.denomination}
                  </span>
                  <h3 className="font-display text-2xl font-extrabold mt-2">{selectedReport.reportedDetails?.fullName}</h3>
                  <p className="text-xs text-pink-200">{selectedReport.reportedDetails?.age} yrs • {selectedReport.reportedDetails?.gender} • {selectedReport.reportedDetails?.location}</p>
                </div>
              </div>

              {/* Data Details Panel */}
              <div className="flex-1 p-6 space-y-4 text-xs">
                
                {/* Specs Grid */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-start gap-2 bg-blue-500/5 p-3 rounded-xl border border-blue-500/10">
                    <Briefcase size={14} className="text-pink-500 mt-0.5" />
                    <div>
                      <span className="block text-[9px] text-blue-450 font-bold uppercase tracking-wider">Occupation</span>
                      <span className="font-bold text-slate-700 dark:text-slate-200">{selectedReport.reportedDetails?.profession}</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2 bg-blue-500/5 p-3 rounded-xl border border-blue-500/10">
                    <GraduationCap size={14} className="text-pink-500 mt-0.5" />
                    <div>
                      <span className="block text-[9px] text-blue-450 font-bold uppercase tracking-wider">Education</span>
                      <span className="font-bold text-slate-700 dark:text-slate-200">{selectedReport.reportedDetails?.education}</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2 bg-blue-500/5 p-3 rounded-xl border border-blue-500/10">
                    <MapPin size={14} className="text-pink-500 mt-0.5" />
                    <div>
                      <span className="block text-[9px] text-blue-450 font-bold uppercase tracking-wider">Location</span>
                      <span className="font-bold text-slate-700 dark:text-slate-200">{selectedReport.reportedDetails?.location}</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2 bg-blue-500/5 p-3 rounded-xl border border-blue-500/10">
                    <Compass size={14} className="text-pink-500 mt-0.5" />
                    <div>
                      <span className="block text-[9px] text-blue-450 font-bold uppercase tracking-wider">Lifestyle</span>
                      <span className="font-bold text-slate-700 dark:text-slate-200">{selectedReport.reportedDetails?.lifestyle || "Vegetarian"}</span>
                    </div>
                  </div>
                </div>

                {/* Biography */}
                <div className="space-y-1">
                  <span className="block text-[9px] text-blue-450 font-bold uppercase tracking-wider">Biography</span>
                  <p className="bg-slate-500/5 p-3.5 rounded-xl text-slate-650 dark:text-slate-300 italic">
                    "{selectedReport.reportedDetails?.bio}"
                  </p>
                </div>

                {/* Christian Faith Profile */}
                <div className="space-y-2 rounded-xl border border-pink-500/20 bg-pink-500/5 p-4">
                  <span className="text-[10px] text-pink-400 font-extrabold uppercase tracking-wider flex items-center gap-1">
                    <Heart size={12} className="fill-current text-pink-500" /> Christian Faith Specifications
                  </span>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-1">
                    <div>
                      <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Denomination</span>
                      <span className="font-bold text-slate-700 dark:text-slate-200">{selectedReport.reportedDetails?.denomination}</span>
                    </div>
                    <div>
                      <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Sabbath Observance</span>
                      <span className="font-bold text-slate-700 dark:text-slate-200">{selectedReport.reportedDetails?.sabbathObservance || "Standard"}</span>
                    </div>
                    <div>
                      <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Prayer Frequency</span>
                      <span className="font-bold text-slate-700 dark:text-slate-200">{selectedReport.reportedDetails?.prayerFrequency || "Daily"}</span>
                    </div>
                    <div>
                      <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Ministry Involvement</span>
                      <span className="font-bold text-slate-700 dark:text-slate-200">{selectedReport.reportedDetails?.ministryInvolvement || "Regular Attendee"}</span>
                    </div>
                  </div>
                </div>

                {/* Member Status Details */}
                <div className="space-y-1">
                  <span className="block text-[9px] text-blue-450 font-bold uppercase tracking-wider">Moderation Status Records</span>
                  <div className="rounded-xl border border-blue-500/10 bg-blue-500/5 p-3 flex flex-wrap gap-x-4 gap-y-1 text-slate-600 dark:text-slate-300 font-medium">
                    <span>Account Verification: {selectedReport.reportedDetails?.verifiedBadge ? "Verified Badged" : "Not Verified"}</span>
                    <span>General Status: <span className="font-bold uppercase text-pink-500">{selectedReport.reportedDetails?.status}</span></span>
                    {selectedReport.reportedDetails?.warningReason && (
                      <span className="text-amber-500">Warning Reason: {selectedReport.reportedDetails.warningReason}</span>
                    )}
                    {selectedReport.reportedDetails?.banReason && (
                      <span className="text-rose-500 font-bold">Ban Reason: {selectedReport.reportedDetails.banReason}</span>
                    )}
                  </div>
                </div>

              </div>
            </div>

            {/* Moderation Desk Options */}
            {selectedReport.status === "pending" && (
              <div className="flex flex-wrap gap-3">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02, y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setShowWarningModal(true)}
                  className="flex-1 rounded-2xl bg-gradient-to-r from-yellow-500 to-amber-600 hover:from-yellow-600 hover:to-amber-700 text-white py-3 text-xs font-bold shadow-md cursor-pointer flex items-center justify-center gap-1.5 transition-all duration-200"
                >
                  <Bell size={14} />
                  <span>Issue Warning</span>
                </motion.button>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02, y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setShowDeleteModal(true)}
                  className="flex-1 rounded-2xl bg-gradient-to-r from-rose-600 to-red-700 hover:from-rose-700 hover:to-red-800 text-white py-3 text-xs font-bold shadow-md cursor-pointer flex items-center justify-center gap-1.5 transition-all duration-200"
                >
                  <Trash2 size={14} />
                  <span>Delete User from Database</span>
                </motion.button>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02, y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleDismiss(selectedReport.id)}
                  className="flex-1 rounded-2xl bg-gradient-to-r from-slate-500/10 to-slate-600/10 hover:from-slate-500/20 hover:to-slate-600/20 border border-white/10 text-slate-300 py-3 text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5 transition-all duration-200"
                >
                  <Check size={14} />
                  <span>Dismiss Incident Report</span>
                </motion.button>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-20 text-slate-400">
            No incident reports selected. Select a report from the left desk.
          </div>
        )}
      </div>

      {/* Warning user reason modal */}
      <AnimatePresence>
        {showWarningModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md rounded-3xl border border-white/10 bg-slate-900 text-slate-100 shadow-2xl p-6 space-y-4"
            >
              <h3 className="text-base font-bold text-white flex items-center gap-1.5">
                <Bell className="text-yellow-400" size={18} /> Issue Warning to User
              </h3>
              <p className="text-xs text-slate-400">Enter a warning message for the member. This records the warning in the user's profile and resolves the report.</p>
              <textarea
                value={warningReason}
                onChange={(e) => setWarningReason(e.target.value)}
                placeholder="Warning message (e.g. Harassment is not tolerated / Please follow community rules)..."
                className="w-full h-24 rounded-xl border border-blue-500/20 bg-slate-950/30 p-3 text-xs outline-none focus:ring-1 focus:ring-yellow-400 text-slate-200 resize-none"
              />
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleWarning}
                  disabled={submittingAction}
                  className="flex-1 rounded-xl bg-yellow-500 hover:bg-amber-600 text-white py-2.5 text-xs font-bold cursor-pointer disabled:opacity-60 flex items-center justify-center gap-1.5"
                >
                  {submittingAction ? (
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  ) : (
                    "Issue Warning"
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowWarningModal(false);
                    setWarningReason("");
                  }}
                  disabled={submittingAction}
                  className="flex-1 rounded-xl bg-white/5 border border-white/10 text-slate-450 hover:bg-white/10 py-2.5 text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete user confirmation modal */}
      <AnimatePresence>
        {showDeleteModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md rounded-3xl border border-white/10 bg-slate-900 text-slate-100 shadow-2xl p-6 space-y-4"
            >
              <h3 className="text-base font-bold text-white flex items-center gap-1.5">
                <Trash2 className="text-rose-500" size={18} /> Delete User from Database
              </h3>
              <p className="text-xs text-slate-400">Are you sure? This will permanently remove the user's profile and matching data from the website database.</p>
              <textarea
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
                placeholder="Delete reason (e.g. Fraudulent account / Repeated policy violations)..."
                className="w-full h-24 rounded-xl border border-blue-500/20 bg-slate-950/30 p-3 text-xs outline-none focus:ring-1 focus:ring-rose-500 text-slate-200 resize-none"
              />
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={submittingAction}
                  className="flex-1 rounded-xl bg-rose-600 hover:bg-rose-700 text-white py-2.5 text-xs font-bold cursor-pointer disabled:opacity-60 flex items-center justify-center gap-1.5"
                >
                  {submittingAction ? (
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  ) : (
                    "Confirm Delete"
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteModal(false);
                    setDeleteReason("");
                  }}
                  disabled={submittingAction}
                  className="flex-1 rounded-xl bg-white/5 border border-white/10 text-slate-450 hover:bg-white/10 py-2.5 text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Toast Notifications */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 30, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className={`flex items-center gap-3 rounded-2xl p-4 shadow-xl border backdrop-blur-md text-white ${
                toast.type === "success"
                  ? "bg-emerald-500/90 border-emerald-400/30"
                  : toast.type === "info"
                  ? "bg-blue-500/90 border-blue-405/30"
                  : "bg-rose-500/90 border-rose-405/30"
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

export default ReportedProfiles;
