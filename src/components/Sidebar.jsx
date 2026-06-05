import React, { useState, useEffect, useRef } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  LayoutDashboard, 
  Users, 
  ShieldCheck, 
  Heart, 
  LogOut, 
  ChevronLeft, 
  ChevronRight,
  UserCheck,
  AlertTriangle,
  MessageSquare,
  Video
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { DatabaseService } from "../services/DatabaseService";

const Sidebar = () => {
  const { logout, currentAdmin } = useAuth();
  const navigate = useNavigate();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [counts, setCounts] = useState({ pending: 0, unverified: 0, reports: 0, calls: 0, supportChats: 0 });
  const summarySubsRef = useRef({});

  // Subscribe to real-time database updates for badge counts
  useEffect(() => {
    const unsubPending = DatabaseService.subscribePendingUsers((list) => {
      setCounts((prev) => ({ ...prev, pending: list.length }));
    });
    const unsubUnverified = DatabaseService.subscribeUnverifiedUsers((list) => {
      setCounts((prev) => ({ ...prev, unverified: list.length }));
    });
    const unsubReports = DatabaseService.subscribePendingReports((list) => {
      setCounts((prev) => ({ ...prev, reports: list.length }));
    });
    const unsubCalls = DatabaseService.subscribeMatches((list) => {
      const activeCallsCount = list.filter(m => m.adminAssistanceStatus === 'active').length;
      setCounts((prev) => ({ ...prev, calls: activeCallsCount }));
    });

    // ── Per-user chat summary subscriptions for unread badge ──
    // We load users, then subscribe to each user's chat doc individually.
    // This avoids the collection-level query that often fails on Firestore rules.
    const unreadMap = {};
    DatabaseService.getUsers().then((list) => {
      const users = Array.isArray(list) ? list.filter(u => u && (u.uid || u.id)) : [];
      users.forEach((user) => {
        const uid = user.uid || user.id;
        if (summarySubsRef.current[uid]) return; // already subscribed

        const unsub = DatabaseService.subscribeUserChatSummary(uid, (summary) => {
          unreadMap[uid] = summary?.adminReceivedCount || 0;
          const totalUnread = Object.values(unreadMap).reduce((a, b) => a + b, 0);
          setCounts((prev) => ({ ...prev, supportChats: totalUnread }));
        });
        summarySubsRef.current[uid] = unsub;
      });
    }).catch(() => {});

    return () => {
      unsubPending();
      unsubUnverified();
      unsubReports();
      unsubCalls();
      Object.values(summarySubsRef.current).forEach(unsub => {
        if (typeof unsub === "function") unsub();
      });
      summarySubsRef.current = {};
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const navItems = [
    { 
      path: "/dashboard", 
      name: "Dashboard", 
      icon: LayoutDashboard 
    },
    { 
      path: "/pending", 
      name: "Pending Requests", 
      icon: Users, 
      badge: counts.pending 
    },
    { 
      path: "/verification", 
      name: "ID Verification", 
      icon: ShieldCheck, 
      badge: counts.unverified 
    },
    { 
      path: "/matches", 
      name: "Curated Matches", 
      icon: Heart 
    },
    { 
      path: "/reports", 
      name: "Reported Profiles", 
      icon: AlertTriangle,
      badge: counts.reports
    },
    { 
      path: "/chats", 
      name: "Support Chats", 
      icon: MessageSquare,
      badge: counts.supportChats
    },
    { 
      path: "/calls", 
      name: "Video Call Support", 
      icon: Video,
      badge: counts.calls
    }
  ];

  return (
    <motion.aside
      animate={{ width: isCollapsed ? "5rem" : "16rem" }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
      className="glass-panel sticky top-0 left-0 z-30 flex h-screen flex-col border-r border-white/20 p-4 text-slate-800 dark:text-slate-200"
    >
      {/* Brand Header */}
      <div className="relative flex h-14 items-center justify-between px-2">
        <AnimatePresence>
          {!isCollapsed && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="flex items-center gap-2"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-pink-500 to-blue-600 shadow-md shadow-pink-500/20 text-white">
                <Heart className="h-5 w-5 fill-current" />
              </div>
              <span className="font-display text-xl font-bold tracking-wide text-gradient">
                Single Pro
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {isCollapsed && (
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-pink-500 to-blue-600 shadow-md text-white">
            <Heart className="h-5 w-5 fill-current" />
          </div>
        )}

        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="absolute -right-7 top-4 flex h-6 w-6 items-center justify-center rounded-full border border-pink-300 bg-white shadow-sm text-pink-500 hover:bg-pink-50 dark:border-blue-900 dark:bg-slate-900 dark:text-blue-400 dark:hover:bg-slate-800"
        >
          {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>
      </div>

      {/* Nav Links */}
      <nav className="mt-8 flex-1 space-y-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const hasBadge = item.badge > 0;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `block rounded-xl transition-all duration-200 ${
                  isActive
                    ? "bg-gradient-to-r from-pink-500/10 to-blue-500/10 text-pink-600 dark:text-pink-400 border-l-4 border-pink-500 shadow-sm"
                    : "text-slate-600 hover:text-pink-600 dark:text-slate-400 dark:hover:text-pink-400 hover:bg-pink-500/5"
                }`
              }
            >
              <motion.div
                whileHover={{ x: 6 }}
                whileTap={{ scale: 0.98 }}
                transition={{ type: "spring", stiffness: 400, damping: 20 }}
                className="flex items-center gap-4 px-4 py-3 text-sm font-medium"
              >
                {/* Icon with badge dot for collapsed state */}
                <div className="relative flex-shrink-0">
                  <Icon className="h-5 w-5" />
                  {isCollapsed && hasBadge && (
                    <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-pink-500 text-[7px] font-bold text-white shadow-sm animate-pulse">
                      {item.badge > 9 ? "9+" : item.badge}
                    </span>
                  )}
                </div>
                {!isCollapsed && (
                  <span className="flex-1 truncate">{item.name}</span>
                )}
                {!isCollapsed && hasBadge && (
                  <span className={`flex h-5 min-w-[20px] items-center justify-center rounded-full bg-pink-500 px-1 text-[10px] font-bold text-white shadow-sm ${item.path === '/chats' ? 'animate-pulse' : ''}`}>
                    {item.badge}
                  </span>
                )}
              </motion.div>
            </NavLink>
          );
        })}
      </nav>

      {/* Footer Profile & Logout */}
      <div className="border-t border-blue-500/10 pt-4">
        {!isCollapsed ? (
          <div className="mb-4 flex items-center gap-3 rounded-xl bg-blue-500/5 p-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-pink-500/20 text-pink-600 dark:bg-pink-400/20 dark:text-pink-400">
              <UserCheck size={20} />
            </div>
            <div className="overflow-hidden">
              <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-200">
                {currentAdmin?.displayName || "Admin User"}
              </p>
              <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                {currentAdmin?.email || "admin@singlepro.com"}
              </p>
            </div>
          </div>
        ) : (
          <div className="mb-4 flex justify-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-pink-500/20 text-pink-600">
              <UserCheck size={20} />
            </div>
          </div>
        )}

        <button
          onClick={handleLogout}
          className={`flex w-full items-center gap-4 rounded-xl px-4 py-3 text-sm font-medium text-rose-600 hover:bg-rose-500/5 dark:text-rose-400 ${
            isCollapsed ? "justify-center" : ""
          }`}
        >
          <LogOut className="h-5 w-5 flex-shrink-0" />
          {!isCollapsed && <span>Sign Out</span>}
        </button>
      </div>
    </motion.aside>
  );
};

export default Sidebar;
