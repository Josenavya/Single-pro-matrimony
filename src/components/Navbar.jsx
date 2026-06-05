import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Sun, Moon, Bell, Info } from "lucide-react";
import { DatabaseService } from "../services/DatabaseService";
import { useAuth } from "../context/AuthContext";

const Navbar = () => {
  const location = useLocation();
  const { isMockMode } = useAuth();
  
  const [notifications, setNotifications] = useState([]);
  const [showNotif, setShowNotif] = useState(false);
  
  // Theme state
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("theme") || "light";
  });

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    localStorage.setItem("theme", theme);
  }, [theme]);

  // Fetch admin activity logs / notifications in real-time
  useEffect(() => {
    const unsubscribe = DatabaseService.subscribeNotifications((list) => {
      setNotifications(list.slice(0, 10)); // keep last 10
    });
    return () => unsubscribe();
  }, []);

  const getPageTitle = () => {
    switch (location.pathname) {
      case "/dashboard": return "Overview & Analytics";
      case "/pending": return "Pending Approvals";
      case "/verification": return "ID Verification Desk";
      case "/matches": return "Matchmaking Center";
      default: return "Dashboard";
    }
  };

  const toggleTheme = (event) => {
    const isDark = theme === "dark";
    
    // Fallback if view transitions are not supported
    if (!document.startViewTransition) {
      setTheme(isDark ? "light" : "dark");
      return;
    }

    // Get coordinates from click event, or fallback to center of screen
    const x = event?.clientX ?? window.innerWidth / 2;
    const y = event?.clientY ?? window.innerHeight / 2;
    
    // Calculate distance to furthest corner of the screen
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = document.startViewTransition(() => {
      setTheme(isDark ? "light" : "dark");
    });

    transition.ready.then(() => {
      const clipPath = [
        `circle(0px at ${x}px ${y}px)`,
        `circle(${endRadius}px at ${x}px ${y}px)`
      ];
      
      document.documentElement.animate(
        {
          clipPath: isDark ? [...clipPath].reverse() : clipPath,
        },
        {
          duration: 550,
          easing: "cubic-bezier(0.4, 0, 0.2, 1)",
          pseudoElement: isDark
            ? "::view-transition-old(root)"
            : "::view-transition-new(root)",
        }
      );
    });
  };

  return (
    <header className="glass-panel sticky top-0 z-20 flex h-16 w-full items-center justify-between px-6 border-b border-white/20">
      {/* Title */}
      <div>
        <h1 className="font-display text-lg font-bold text-slate-800 dark:text-slate-100 md:text-xl">
          {getPageTitle()}
        </h1>
      </div>

      {/* Action panel */}
      <div className="flex items-center gap-4">
        {/* Mock/Demo Mode Badge */}
        {isMockMode && (
          <div className="hidden items-center gap-1.5 rounded-full bg-pink-500/10 px-3 py-1 text-xs font-semibold text-pink-600 dark:bg-pink-400/15 dark:text-pink-400 sm:flex">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-pink-400 opacity-75"></span>
              <span className="relative inline-flex h-2 w-2 rounded-full bg-pink-500"></span>
            </span>
            Demo Mode
          </div>
        )}

        {/* Theme Toggle */}
        <button
          onClick={(e) => toggleTheme(e)}
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/5 text-blue-600 hover:bg-blue-500/10 dark:text-blue-400 dark:hover:bg-blue-500/20"
          title="Toggle Theme"
        >
          {theme === "light" ? <Moon size={20} /> : <Sun size={20} />}
        </button>

        {/* Notifications Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowNotif(!showNotif)}
            className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/5 text-blue-600 hover:bg-blue-500/10 dark:text-blue-400 dark:hover:bg-blue-500/20"
          >
            <Bell size={20} />
            {notifications.length > 0 && (
              <span className="absolute top-2 right-2 flex h-2 w-2 rounded-full bg-pink-500"></span>
            )}
          </button>

          {showNotif && (
            <>
              <div 
                className="fixed inset-0 z-30" 
                onClick={() => setShowNotif(false)}
              ></div>
              <div className="glass-panel absolute right-0 mt-2 z-40 w-80 rounded-2xl border border-white/20 p-4 shadow-xl">
                <div className="mb-2 flex items-center justify-between border-b border-blue-500/10 pb-2">
                  <h3 className="font-semibold text-slate-800 dark:text-slate-100 text-sm">Admin Logs</h3>
                  <span className="text-[10px] text-pink-500 font-bold uppercase tracking-wider">Real-time</span>
                </div>
                <div className="max-h-60 overflow-y-auto space-y-2">
                  {notifications.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-400">No logs reported yet.</p>
                  ) : (
                    notifications.map((n) => (
                      <div key={n.id} className="rounded-lg bg-blue-500/5 p-2 text-left text-xs transition-colors hover:bg-blue-500/10">
                        <p className="text-slate-700 dark:text-slate-300">{n.text}</p>
                        <span className="mt-1 block text-[9px] text-slate-400">
                          {new Date(n.time?.seconds * 1000 || n.time).toLocaleTimeString()}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
