import React, { useState, useEffect, useRef } from "react";
import { BrowserRouter, Routes, Route, Navigate, Outlet, useNavigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import { DatabaseService } from "./services/DatabaseService";
import { motion, AnimatePresence } from "framer-motion";
import { MessageSquare, X, Bell } from "lucide-react";

// Components
import Sidebar from "./components/Sidebar";
import Navbar from "./components/Navbar";

// Pages
import AdminLogin from "./pages/AdminLogin";
import Dashboard from "./pages/Dashboard";
import PendingRequests from "./pages/PendingRequests";
import VerificationPage from "./pages/VerificationPage";
import CuratedMatches from "./pages/CuratedMatches";
import ProfileDetails from "./pages/ProfileDetails";
import ReportedProfiles from "./pages/ReportedProfiles";
import SupportChats from "./pages/SupportChats";
import VideoCallSupport from "./pages/VideoCallSupport";

// Global toast for admin: fires when a user sends a new support message
// Uses per-user document subscriptions (NOT collection query) for reliability
function GlobalAdminNotification() {
  const navigate = useNavigate();
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);
  const prevCountsRef = useRef({}); // { [userId]: adminReceivedCount }
  const subsRef = useRef([]);       // per-user unsubscribe functions
  const isInitRef = useRef(false);

  useEffect(() => {
    // Load users then subscribe to each one's chat summary doc individually
    DatabaseService.getUsers().then((list) => {
      const users = Array.isArray(list) ? list.filter(u => u && (u.uid || u.id)) : [];

      users.forEach((user) => {
        const uid = user.uid || user.id;
        const userName = user.fullName || user.name || "A user";

        const unsub = DatabaseService.subscribeUserChatSummary(uid, (summary) => {
          if (!isInitRef.current) {
            // Record initial baseline counts without toasting
            prevCountsRef.current[uid] = summary?.adminReceivedCount || 0;
            return;
          }

          const prev = prevCountsRef.current[uid] || 0;
          const curr = summary?.adminReceivedCount || 0;

          if (curr > prev && summary?.lastMessageSenderId !== "admin") {
            const msgText = summary?.lastMessageText || "Sent a message";

            setToast({ userId: uid, userName, msgText });

            if (timerRef.current) clearTimeout(timerRef.current);
            timerRef.current = setTimeout(() => setToast(null), 6000);
          }

          prevCountsRef.current[uid] = curr;
        });

        subsRef.current.push(unsub);
      });

      // Mark initial load complete after short delay so we don't toast existing unread
      setTimeout(() => { isInitRef.current = true; }, 1500);
    }).catch(() => {});

    return () => {
      subsRef.current.forEach(unsub => { if (typeof unsub === "function") unsub(); });
      subsRef.current = [];
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleClick = () => {
    navigate("/chats");
    setToast(null);
  };

  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key="admin-toast"
          initial={{ opacity: 0, y: -20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.95 }}
          transition={{ type: "spring", stiffness: 380, damping: 28 }}
          className="fixed top-5 right-5 z-[9999] max-w-sm w-full pointer-events-none"
        >
          <div
            onClick={handleClick}
            className="pointer-events-auto bg-slate-900/97 backdrop-blur-md border border-white/10 rounded-2xl p-4 shadow-2xl flex gap-3 items-start cursor-pointer hover:bg-slate-800 transition-all select-none"
          >
            {/* Icon */}
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-pink-500 to-blue-600 text-white flex-shrink-0">
              <MessageSquare className="w-4 h-4" />
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 mb-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-pink-400 animate-pulse flex-shrink-0" />
                <span className="text-[10px] font-bold text-pink-400 uppercase tracking-wider">
                  New Support Message
                </span>
              </div>
              <h4 className="text-xs font-bold text-white truncate">{toast.userName}</h4>
              <p className="text-[11px] text-slate-300 mt-0.5 line-clamp-2 leading-normal">
                {toast.msgText}
              </p>
              <span className="text-[9px] text-slate-500 font-medium block mt-1.5 uppercase tracking-wider">
                Click to open Support Chats →
              </span>
            </div>

            {/* Close button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setToast(null);
              }}
              className="p-1 rounded-lg hover:bg-white/10 text-slate-500 hover:text-white transition-colors flex-shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// Layout Shell for Authenticated Admin
const AdminLayout = () => {
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-gradient-to-tr from-[var(--bg-gradient-start)] via-[var(--bg-gradient-via)] to-[var(--bg-gradient-end)] theme-transition relative">
      {/* Ambient Moving Glow Blobs in the background */}
      <div className="absolute top-[-100px] right-[-100px] w-[450px] h-[450px] rounded-full bg-blue-500/10 dark:bg-blue-400/8 blur-[120px] pointer-events-none z-0 animate-blob-slow"></div>
      <div className="absolute bottom-[10%] left-[-150px] w-[500px] h-[500px] rounded-full bg-pink-500/12 dark:bg-pink-400/10 blur-[120px] pointer-events-none z-0 animate-blob-medium"></div>

      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden z-10 relative">
        <Navbar />
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

function App() {
  // Global click feedback ripple animation
  useEffect(() => {
    const handleGlobalClick = (e) => {
      const target = e.target.closest("button, a, [role='button'], .clickable");
      if (!target) return;

      const ripple = document.createElement("div");
      ripple.className = "click-feedback-ripple";

      const rect = target.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 1.8;
      const x = e.clientX - rect.left - size / 2;
      const y = e.clientY - rect.top - size / 2;

      ripple.style.width = `${size}px`;
      ripple.style.height = `${size}px`;
      ripple.style.left = `${x}px`;
      ripple.style.top = `${y}px`;

      const originalPosition = window.getComputedStyle(target).position;
      if (originalPosition === "static") {
        target.style.position = "relative";
      }
      target.style.overflow = "hidden";

      target.appendChild(ripple);

      setTimeout(() => {
        ripple.remove();
      }, 550);
    };

    document.addEventListener("click", handleGlobalClick);
    return () => document.removeEventListener("click", handleGlobalClick);
  }, []);

  return (
    <BrowserRouter>
      <AuthProvider>
        <GlobalAdminNotification />
        <Routes>
          {/* Public Login Route */}
          <Route path="/login" element={<AdminLogin />} />

          {/* Protected Admin Routes */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            {/* Dashboard Redirect by Default */}
            <Route index element={<Navigate to="/dashboard" replace />} />
            
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="pending" element={<PendingRequests />} />
            <Route path="verification" element={<VerificationPage />} />
            <Route path="matches" element={<CuratedMatches />} />
            <Route path="reports" element={<ReportedProfiles />} />
            <Route path="chats" element={<SupportChats />} />
            <Route path="calls" element={<VideoCallSupport />} />
            <Route path="profile/:uid" element={<ProfileDetails />} />
          </Route>

          {/* Catch-all Redirect */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
