import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  Heart, Search, Bell, X, Menu, LogOut,
  User, ShieldCheck, ChevronDown, HelpCircle, Star,
  Compass, HeartHandshake, Link2, Sparkles, BookOpen,
  Sun, Moon
} from 'lucide-react';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase';

/* ─── Nav definitions ─────────────────────────────────── */
const LOGGED_IN_NAV = [
  { label: 'Home', path: '/dashboard', icon: Compass },
  { label: "Divine Matches", path: '/matches', icon: HeartHandshake },
  { label: 'Proposal Center', path: '/interests', icon: Link2 },
  { label: 'Prayer Circle', path: '/help', icon: BookOpen },
];

const PUBLIC_NAV = [
  { label: 'Home', path: '/', icon: Heart },
  { label: 'About', path: '/#features-section', icon: Sparkles },
];

/* ─── Component ───────────────────────────────────────── */
export const Navbar: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchVal, setSearchVal] = useState('');

  const searchRef = useRef<HTMLInputElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const { currentUser, setCurrentUser, isAdmin, supportUnreadCount, matchesUnreadCount } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  // Theme state
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('theme') || 'light';
  });

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = (event: React.MouseEvent) => {
    const isDark = theme === 'dark';

    // Fallback if view transitions are not supported
    // @ts-ignore
    if (!document.startViewTransition) {
      setTheme(isDark ? 'light' : 'dark');
      return;
    }

    const x = event.clientX;
    const y = event.clientY;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    // @ts-ignore
    const transition = document.startViewTransition(() => {
      setTheme(isDark ? 'light' : 'dark');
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
          easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
          pseudoElement: isDark
            ? '::view-transition-old(root)'
            : '::view-transition-new(root)',
        }
      );
    });
  };

  const isLoggedIn = !!currentUser || localStorage.getItem('isLoggedIn') === 'true';
  const navItems = isLoggedIn ? LOGGED_IN_NAV : PUBLIC_NAV;
  const userInit = currentUser?.fullName?.[0]?.toUpperCase() || 'U';
  const firstName = currentUser?.fullName?.split(' ')[0] || 'Member';
  const userPhoto = currentUser?.image || currentUser?.photoURL || null;

  /* close dropdowns on outside click */
  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  /* auto-focus search */
  useEffect(() => { if (searchOpen) searchRef.current?.focus(); }, [searchOpen]);

  const handleLogout = async () => {
    await signOut(auth);
    setCurrentUser(null);
    localStorage.removeItem('isLoggedIn');
    setMobileOpen(false);
    navigate('/');
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchOpen(false);
    navigate(searchVal.trim() ? `/matches?keyword=${encodeURIComponent(searchVal.trim())}` : '/matches');
    setSearchVal('');
  };

  const isActive = (path: string) => {
    if (path.includes('#')) return location.pathname === '/' && location.hash === `#${path.split('#')[1]}`;
    return location.pathname === path;
  };

  const notifications = [
    { id: 1, text: 'Elena Petrova sent you an interest!', time: '2h ago', unread: true },
    { id: 2, text: 'Rebecca Vance accepted your request.', time: '5h ago', unread: true },
    { id: 3, text: 'Profile verification complete.', time: '1d ago', unread: false },
  ];

  /* ── Logo ────────────────────────────────────────────── */
  const Logo = (
    <Link to={isLoggedIn ? '/dashboard' : '/'} className="flex items-center gap-2 shrink-0 group">
      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sda-blue to-sda-purple flex items-center justify-center shadow-md shadow-sda-blue/20 group-hover:scale-105 transition-transform duration-200">
        <Heart className="w-[15px] h-[15px] fill-white text-white" />
      </div>
      <span className="font-extrabold text-[15px] tracking-tight">
        <span className="bg-gradient-to-r from-sda-blue to-sda-purple bg-clip-text text-transparent">SINGLE PRO </span>
        <span className="text-slate-700">Matrimony</span>
      </span>
    </Link>
  );

  /* ═══════════════════════════════════════════════════════
     RENDER
  ═══════════════════════════════════════════════════════ */
  return (
    <>
      {/* ── NAVBAR ───────────────────────────────────────── */}
      <header className="sticky top-0 z-50 w-full glass-nav shadow-[0_1px_4px_rgba(15,95,191,0.07)]">
        <div className="max-w-7xl mx-auto px-5 md:px-10 h-[58px] flex items-center justify-between relative gap-4">

          {/* LEFT — Logo */}
          {Logo}

          {/* CENTER — Nav (desktop, absolutely centered) */}
          <nav className="absolute left-1/2 -translate-x-1/2 hidden md:flex items-center gap-0.5">
            {navItems.map(item => {
              const active = isActive(item.path);
              const Icon = item.icon;
              let badgeCount = 0;
              if (item.path === '/interests') {
                badgeCount = matchesUnreadCount;
              } else if (item.path === '/help') {
                badgeCount = supportUnreadCount;
              }
              return (
                <Link
                  key={item.label}
                  to={item.path}
                  className={`
                    relative flex items-center gap-[5px] px-3 py-[7px] rounded-xl
                    text-[11.5px] font-semibold tracking-[0.01em]
                    transition-all duration-200 group
                    ${active
                      ? 'text-sda-blue bg-gradient-to-r from-sda-blue/[0.08] to-sda-purple/[0.06]'
                      : 'text-slate-500 hover:text-slate-800 hover:bg-gradient-to-r hover:from-sda-blue/[0.04] hover:to-sda-purple/[0.03]'
                    }
                  `}
                >
                  <Icon
                    className={`
                      w-[13px] h-[13px] shrink-0 transition-colors duration-200
                      ${active ? 'text-sda-blue' : 'text-slate-400 group-hover:text-sda-purple/70'}
                    `}
                  />
                  <span className="whitespace-nowrap">{item.label}</span>
                  {badgeCount > 0 && (
                    <span className="flex items-center justify-center min-w-[15px] h-[15px] rounded-full bg-rose-500 text-white text-[9px] font-bold px-1 ml-1 animate-pulse shadow-sm shadow-rose-500/20">
                      {badgeCount}
                    </span>
                  )}

                  {/* Active underline pip */}
                  {active && (
                    <span className="absolute -bottom-[14.5px] left-1/2 -translate-x-1/2 w-6 h-[2.5px] rounded-full bg-gradient-to-r from-sda-blue to-sda-purple" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* RIGHT — Actions */}
          <div className="flex items-center gap-1 ml-auto">
            {isLoggedIn ? (
              <>
                {/* Expandable Search */}
                <div className="hidden sm:flex items-center">
                  {searchOpen ? (
                    <form
                      onSubmit={handleSearch}
                      className="flex items-center gap-1.5 animate-in fade-in slide-in-from-right-2 duration-200"
                    >
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                        <input
                          ref={searchRef}
                          type="text"
                          value={searchVal}
                          onChange={e => setSearchVal(e.target.value)}
                          onBlur={() => { if (!searchVal.trim()) setSearchOpen(false); }}
                          placeholder="Find your match..."
                          className="w-52 text-[12px] font-medium pl-8 pr-3 py-2 bg-slate-100 border border-slate-200 focus:border-sda-blue/50 focus:bg-white focus:outline-none rounded-full transition-all duration-200"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => { setSearchOpen(false); setSearchVal(''); }}
                        className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  ) : (
                    <button
                      onClick={() => setSearchOpen(true)}
                      className="p-2 text-slate-500 hover:text-sda-blue hover:bg-sda-blue/5 rounded-full transition-all duration-200"
                      title="Search matches"
                    >
                      <Search className="w-[17px] h-[17px]" />
                    </button>
                  )}
                </div>

                {/* Theme Toggle */}
                <button
                  onClick={(e) => toggleTheme(e)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/5 text-blue-600 dark:text-blue-400 hover:bg-blue-500/10 dark:hover:bg-blue-500/20 transition-all duration-200"
                  title="Toggle Theme"
                >
                  {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
                </button>

                {/* Notifications */}
                <div ref={notifRef} className="relative">
                  <button
                    onClick={() => { setNotifOpen(!notifOpen); setProfileOpen(false); }}
                    className="relative p-2 text-slate-500 hover:text-sda-blue hover:bg-sda-blue/5 rounded-full transition-all duration-200"
                  >
                    <Bell className="w-[17px] h-[17px]" />
                    {notifications.some(n => n.unread) && (
                      <span className="absolute top-[7px] right-[7px] w-[7px] h-[7px] bg-sda-purple rounded-full border-2 border-white" />
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 top-full mt-2.5 w-[310px] glass-card rounded-2xl border border-slate-100 dark:border-slate-800 overflow-hidden z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                      <div className="px-5 py-3 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-sda-blue/[0.03] to-sda-purple/[0.03]">
                        <span className="text-[13px] font-bold text-slate-800">Notifications</span>
                        <button
                          className="text-[11px] text-sda-blue font-semibold hover:underline"
                          onClick={() => setNotifOpen(false)}
                        >
                          Mark all read
                        </button>
                      </div>
                      {notifications.map(n => (
                        <div
                          key={n.id}
                          className={`flex items-start gap-3 px-5 py-3.5 border-b border-slate-50 last:border-0 hover:bg-slate-50/70 cursor-pointer transition-colors ${n.unread ? 'bg-sda-blue/[0.025]' : ''}`}
                        >
                          <div className={`w-[7px] h-[7px] rounded-full mt-[5px] shrink-0 ${n.unread ? 'bg-sda-purple' : 'bg-slate-200'}`} />
                          <div>
                            <p className="text-[12px] text-slate-700 font-medium leading-relaxed">{n.text}</p>
                            <p className="text-[10px] text-slate-400 mt-0.5 font-medium">{n.time}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Profile */}
                <div ref={profileRef} className="relative">
                  <button
                    onClick={() => { setProfileOpen(!profileOpen); setNotifOpen(false); }}
                    className={`flex items-center gap-2 pl-1.5 pr-2.5 py-[5px] rounded-full border transition-all duration-200 ${profileOpen
                      ? 'bg-slate-100 border-slate-200'
                      : 'border-transparent hover:bg-slate-100 hover:border-slate-200'
                      }`}
                  >
                    <div className="w-[27px] h-[27px] rounded-full overflow-hidden bg-gradient-to-br from-sda-blue to-sda-purple flex items-center justify-center text-white text-[11px] font-bold shadow-sm">
                      {userPhoto
                        ? <img src={userPhoto} alt={firstName} className="w-full h-full object-cover" />
                        : userInit
                      }
                    </div>
                    <span className="hidden sm:block text-[12.5px] font-semibold text-slate-700 max-w-[70px] truncate">
                      {firstName}
                    </span>
                    <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${profileOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {profileOpen && (
                    <div className="absolute right-0 top-full mt-2.5 w-[248px] glass-card rounded-2xl border border-slate-100 dark:border-slate-800 overflow-hidden z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                      {/* User card */}
                      <div className="px-4 py-4 bg-gradient-to-br from-sda-blue/[0.06] to-sda-purple/[0.06]">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full overflow-hidden bg-gradient-to-br from-sda-blue to-sda-purple flex items-center justify-center text-white text-sm font-bold shadow-md shrink-0">
                            {userPhoto
                              ? <img src={userPhoto} alt={firstName} className="w-full h-full object-cover" />
                              : userInit
                            }
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[13px] font-bold text-slate-800 truncate">{currentUser?.fullName || 'Member'}</p>
                            <p className="text-[11px] text-slate-500 truncate">{currentUser?.email || ''}</p>
                          </div>
                        </div>
                        {isAdmin && (
                          <span className="inline-flex items-center gap-1 mt-2.5 text-[9.5px] bg-sda-blue/10 text-sda-blue font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-widest">
                            <ShieldCheck className="w-3 h-3" /> System Admin
                          </span>
                        )}
                      </div>

                      {/* Links */}
                      <div className="py-1.5">
                        {[
                          { icon: User, label: 'My Profile', path: '/profile' },
                          { icon: Heart, label: "Divine Matches", path: '/matches' },
                          { icon: HelpCircle, label: 'Prayer Circle', path: '/help' },
                        ].map(item => {
                          const Icon = item.icon;
                          return (
                            <Link
                              key={item.label}
                              to={item.path}
                              onClick={() => setProfileOpen(false)}
                              className="flex items-center gap-3 px-4 py-2.5 text-[12.5px] text-slate-600 hover:bg-gradient-to-r hover:from-sda-blue/[0.04] hover:to-sda-purple/[0.03] hover:text-slate-900 font-medium transition-all duration-150"
                            >
                              <Icon className="w-4 h-4 text-slate-400" />
                              {item.label}
                            </Link>
                          );
                        })}
                      </div>

                      <div className="border-t border-slate-100 py-1.5">
                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-[12.5px] text-rose-500 hover:bg-rose-50 font-semibold transition-colors"
                        >
                          <LogOut className="w-4 h-4" />
                          Sign Out
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Mobile hamburger */}
                <button
                  onClick={() => setMobileOpen(true)}
                  className="md:hidden p-2 text-slate-600 hover:text-sda-blue hover:bg-sda-blue/5 rounded-full transition-colors ml-0.5"
                >
                  <Menu className="w-5 h-5" />
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="hidden sm:inline-flex text-[13px] font-semibold text-slate-600 hover:text-slate-900 px-4 py-2 rounded-full hover:bg-slate-100 transition-all duration-200"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="text-[13px] font-bold text-white bg-gradient-to-r from-sda-blue to-sda-purple px-5 py-2 rounded-full shadow-md shadow-sda-blue/25 hover:shadow-lg hover:scale-[1.03] active:scale-95 transition-all duration-200"
                >
                  Begin Journey
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ── MOBILE DRAWER ────────────────────────────────── */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[100] md:hidden">
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute right-0 top-0 bottom-0 w-[288px] bg-white flex flex-col shadow-2xl animate-in slide-in-from-right duration-250">

            {/* Drawer header */}
            <div className="flex items-center justify-between px-5 h-[58px] border-b border-slate-100 shrink-0">
              {Logo}
              <button
                onClick={() => setMobileOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Nav links */}
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
              {navItems.map(item => {
                const active = isActive(item.path);
                const Icon = item.icon;
                let badgeCount = 0;
                if (item.path === '/interests') {
                  badgeCount = matchesUnreadCount;
                } else if (item.path === '/help') {
                  badgeCount = supportUnreadCount;
                }
                return (
                  <Link
                    key={item.label}
                    to={item.path}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-[13.5px] font-semibold transition-all duration-150 ${active
                      ? 'bg-gradient-to-r from-sda-blue/[0.09] to-sda-purple/[0.06] text-sda-blue'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-sda-blue' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                    {badgeCount > 0 && (
                      <span className="flex items-center justify-center min-w-[18px] h-[18px] rounded-full bg-rose-500 text-white text-[10px] font-bold px-1 ml-2 animate-pulse shadow-sm shadow-rose-500/20">
                        {badgeCount}
                      </span>
                    )}
                    {active && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-gradient-to-br from-sda-blue to-sda-purple" />}
                  </Link>
                );
              })}

              {isLoggedIn && (
                <>
                  <div className="h-px bg-slate-100 my-2 mx-2" />
                  <Link
                    to="/profile"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 rounded-xl text-[13.5px] font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
                  >
                    <User className="w-4 h-4 text-slate-400" /> My Profile
                  </Link>
                </>
              )}
            </nav>

            {/* Bottom user card */}
            {isLoggedIn && (
              <div className="border-t border-slate-100 p-4 space-y-3 shrink-0 bg-gradient-to-b from-white to-slate-50/60">
                {currentUser && (
                  <div className="flex items-center gap-3 px-1">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-sda-blue to-sda-purple flex items-center justify-center text-white text-sm font-bold shrink-0 shadow-sm">
                      {userInit}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold text-slate-800 truncate">{currentUser.fullName}</p>
                      <p className="text-[11px] text-slate-500 truncate">{currentUser.email}</p>
                    </div>
                  </div>
                )}
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-500 font-bold rounded-xl text-[13px] transition-colors"
                >
                  <LogOut className="w-4 h-4" /> Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
