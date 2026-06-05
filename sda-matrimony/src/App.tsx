/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import DashboardPage from "./pages/DashboardPage";
import React, { useEffect } from 'react';
import { HashRouter as Router, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { CallProvider } from './context/CallContext';
import { GlobalCallUI } from './components/GlobalCallUI';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ProfileSetupPage } from './pages/ProfileSetupPage';
import { MatchesPage } from './pages/MatchesPage';
import { InterestsPage } from './pages/InterestsPage';
import { AdminPanel } from './pages/AdminPanel';
import { ProfilePage } from './pages/ProfilePage';
import { HelpPage } from './pages/HelpPage';
import FlaggedProfilesPage from './admin/FlaggedProfilesPage';
import { Sparkles, MessageSquare, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

function GlobalNotification() {
  const { notification, setNotification } = useApp();
  const navigate = useNavigate();

  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => {
      setNotification(null);
    }, 6000);
    return () => clearTimeout(timer);
  }, [notification, setNotification]);

  if (!notification) return null;

  const handleClick = () => {
    if (notification.type === 'support') {
      navigate('/help', { state: { tab: 'chat' } });
    } else if (notification.type === 'match' && notification.targetId) {
      navigate('/interests', { state: { chatPartnerId: notification.targetId } });
    }
    setNotification(null);
  };

  return (
    <div className="fixed top-5 right-5 z-[9999] max-w-sm w-full pointer-events-none">
      <div 
        onClick={handleClick}
        className="pointer-events-auto bg-slate-900/95 backdrop-blur-md border border-white/10 rounded-2xl p-4 shadow-2xl flex gap-3 items-start cursor-pointer hover:bg-slate-900 transition-all select-none hover:scale-[1.02] active:scale-[0.98]"
      >
        <div className={`p-2 rounded-xl text-white ${notification.type === 'support' ? 'bg-gradient-to-br from-sda-blue to-sda-purple' : 'bg-gradient-to-br from-emerald-500 to-teal-650'}`}>
          {notification.type === 'support' ? <Sparkles className="w-5 h-5" /> : <MessageSquare className="w-5 h-5" />}
        </div>
        
        <div className="flex-1 min-w-0">
          <h4 className="text-xs font-bold text-white truncate">{notification.title}</h4>
          <p className="text-[11px] text-slate-300 mt-1 line-clamp-2 leading-normal">
            {notification.message}
          </p>
          <span className="text-[9px] text-slate-500 font-medium block mt-1.5 uppercase tracking-wider">Click to open chat</span>
        </div>

        <button 
          onClick={(e) => {
            e.stopPropagation();
            setNotification(null);
          }}
          className="p-1 rounded-lg hover:bg-white/5 text-slate-500 hover:text-white transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { currentUser } = useApp();
  if (!currentUser) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { currentUser, isAdmin } = useApp();
  if (!currentUser) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const element = document.getElementById(hash.substring(1));
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return null;
}

export default function App() {
  // Global click feedback ripple animation
  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement).closest("button, a, [role='button'], .clickable") as HTMLElement;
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
    <AppProvider>
      <CallProvider>
        <Router>
          <ScrollToTop />
          <GlobalNotification />
          <GlobalCallUI />
          <div className="flex flex-col min-h-screen bg-gradient-to-tr from-[var(--bg-gradient-start)] via-[var(--bg-gradient-via)] to-[var(--bg-gradient-end)] theme-transition relative overflow-x-hidden">
            {/* Ambient Frosted Background Blobs */}
            <div className="absolute top-[-120px] right-[-120px] w-[500px] h-[500px] rounded-full bg-[#3b82f6]/10 dark:bg-blue-400/8 blur-[120px] pointer-events-none z-0 animate-blob-slow"></div>
            <div className="absolute bottom-[20%] left-[-150px] w-[500px] h-[500px] rounded-full bg-[#ec4899]/12 dark:bg-pink-400/10 blur-[120px] pointer-events-none z-0 animate-blob-medium"></div>
            <div className="absolute top-[45%] right-[-200px] w-[450px] h-[450px] rounded-full bg-[#3b82f6]/10 dark:bg-blue-400/8 blur-[100px] pointer-events-none z-0 animate-blob-fast"></div>
            <div className="absolute bottom-[-100px] left-[10%] w-[520px] h-[520px] rounded-full bg-[#ec4899]/10 dark:bg-pink-400/8 blur-[120px] pointer-events-none z-0 animate-blob-slow"></div>

            <Navbar />
            <main className="flex-grow z-10 relative">
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/help" element={<HelpPage />} />
                <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
                <Route path="/profile-setup" element={<ProtectedRoute><ProfileSetupPage /></ProtectedRoute>} />
                <Route path="/matches" element={<ProtectedRoute><MatchesPage /></ProtectedRoute>} />
                <Route path="/interests" element={<ProtectedRoute><InterestsPage /></ProtectedRoute>} />
                <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
                <Route path="/admin" element={<AdminRoute><AdminPanel /></AdminRoute>} />
                <Route path="/admin/moderation" element={<AdminRoute><FlaggedProfilesPage /></AdminRoute>} />
                {/* Fallback default routing */}
                <Route path="*" element={<LandingPage />} />
              </Routes>
            </main>
            <Footer />
          </div>
        </Router>
      </CallProvider>
    </AppProvider>
  );
}

