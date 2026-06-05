import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { 
  Users, 
  Hourglass, 
  CheckCircle, 
  AlertTriangle, 
  Heart, 
  XCircle,
  FileCheck,
  Award,
  ArrowUpRight,
  BarChart2,
  TrendingUp,
  PieChart,
  Activity
} from "lucide-react";
import { DatabaseService } from "../services/DatabaseService";
import { isMockMode } from "../firebase/firebaseConfig";

const Dashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalRegistered: 0,
    pendingRequests: 0,
    verifiedProfiles: 0,
    warnedProfiles: 0,
    successfulMatches: 0,
    rejectedProfiles: 0
  });
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [seedSuccess, setSeedSuccess] = useState(false);
  const [hoveredNode, setHoveredNode] = useState(null);
  const [matches, setMatches] = useState([]);
  const [activeSlice, setActiveSlice] = useState(null);

  useEffect(() => {
    const unsubscribeAnalytics = DatabaseService.subscribeAnalytics((data) => {
      setStats(data);
      setLoading(false);
    });

    const unsubscribeMatches = DatabaseService.subscribeMatches((matchesData) => {
      setMatches(matchesData || []);
    });

    return () => {
      unsubscribeAnalytics();
      unsubscribeMatches();
    };
  }, []);

  const statCards = [
    {
      title: "Total Registered",
      value: stats.totalRegistered,
      color: "from-blue-500/10 to-indigo-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25",
      icon: Users
    },
    {
      title: "Pending Requests",
      value: stats.pendingRequests,
      color: "from-amber-500/10 to-orange-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25",
      icon: Hourglass
    },
    {
      title: "Verified Profiles",
      value: stats.verifiedProfiles,
      color: "from-emerald-500/10 to-teal-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25",
      icon: CheckCircle
    },
    {
      title: "Warned Profiles",
      value: stats.warnedProfiles,
      color: "from-amber-500/10 to-orange-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25",
      icon: AlertTriangle
    },
    {
      title: "Successful Matches",
      value: stats.successfulMatches,
      color: "from-pink-500/10 to-blue-500/10 text-pink-600 dark:text-pink-400 border-pink-500/25",
      icon: Heart
    },
    {
      title: "Rejected Profiles",
      value: stats.rejectedProfiles,
      color: "from-slate-500/10 to-zinc-500/10 text-slate-600 dark:text-slate-400 border-slate-500/25",
      icon: XCircle
    }
  ];

  // Calculate curation report metrics
  const adminMatches = matches.filter(m => !m.creator || m.creator === "admin");
  const userMatches = matches.filter(m => m.creator === "user");

  const totalMatchesCount = adminMatches.length + userMatches.length;

  const adminMatchesCount = adminMatches.length;
  const userMatchesCount = userMatches.length;

  const adminPercentage = totalMatchesCount > 0 ? Math.round((adminMatchesCount / totalMatchesCount) * 100) : 0;
  const userPercentage = totalMatchesCount > 0 ? 100 - adminPercentage : 0;

  const acceptedAdminMatchesCount = adminMatches.filter(m => m.status === "accepted").length;
  const adminSuccessRate = adminMatchesCount > 0 ? Math.round((acceptedAdminMatchesCount / adminMatchesCount) * 100) : 0;

  // Pie chart arc lengths for circle circumference of 251.33 (radius 40)
  const adminArcLength = (adminPercentage / 100) * 251.33;
  const userArcLength = (userPercentage / 100) * 251.33;

  const getSuccessRateBadge = (rate) => {
    if (rate >= 80) return { text: "Excellent Curation", color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-550/25" };
    if (rate >= 60) return { text: "Highly Accurate", color: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-550/25" };
    if (rate >= 40) return { text: "Good Progress", color: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-550/25" };
    return { text: "Needs Curation Tune-up", color: "bg-rose-500/10 text-rose-650 dark:text-rose-450 border-rose-550/25" };
  };

  const warningRate = stats.totalRegistered > 0 ? Math.round((stats.warnedProfiles / stats.totalRegistered) * 100) : 0;
  const warningAnalysis = warningRate >= 8
    ? { label: "High warning load", tone: "text-rose-600", detail: "More than 8% of profiles are under warning." }
    : warningRate >= 4
      ? { label: "Moderate warning activity", tone: "text-amber-600", detail: "A growing number of profiles are currently warned." }
      : { label: "Healthy warning rate", tone: "text-emerald-600", detail: "Warning cases are low compared to total registered users." };

  const successBadge = getSuccessRateBadge(adminSuccessRate);

  return (
    <div className="space-y-8 p-6">
      
      {/* 1. Header Section */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-800 dark:text-slate-100">
            Welcome Back, Admin
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Here's the current state of Single Pro matchmaking and profile processing.
          </p>
        </div>
      </div>

      {/* Seeding Banner for live empty database */}
      {!isMockMode && !loading && stats.totalRegistered === 0 && (
        <div className="rounded-[24px] bg-pink-500/10 border border-pink-500/20 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 backdrop-blur-md">
          <div className="space-y-1">
            <h4 className="font-display font-bold text-pink-700 dark:text-pink-400 text-sm">
              Live Database Connected & Empty
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Your Firestore database is active but has no profiles. Click below to automatically seed it with 16 demo matrimony profiles for immediate testing.
            </p>
          </div>
          <button
            onClick={async () => {
              try {
                setSeeding(true);
                await DatabaseService.seedLiveFirestore();
                setSeedSuccess(true);
                // Refresh statistics
                const data = await DatabaseService.getAnalytics();
                setStats(data);
              } catch (err) {
                alert("Failed to seed: " + err.message);
              } finally {
                setSeeding(false);
              }
            }}
            disabled={seeding || seedSuccess}
            className="rounded-xl bg-pink-500 hover:bg-pink-600 text-white font-bold px-4 py-2.5 text-xs shadow-md transition-all disabled:opacity-50 flex items-center gap-1.5 flex-shrink-0 cursor-pointer"
          >
            {seeding ? "Seeding..." : seedSuccess ? "Database Seeded!" : "Seed Live Database"}
          </button>
        </div>
      )}

      {/* 2. Stats Grid */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        {statCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.title}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className={`glass-panel border flex flex-col justify-between p-4 rounded-2xl bg-gradient-to-br ${card.color}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {card.title}
                </span>
                <Icon size={16} />
              </div>
              <div className="mt-4">
                {loading ? (
                  <div className="h-8 w-16 animate-pulse rounded-lg bg-slate-300 dark:bg-slate-700"></div>
                ) : (
                  <span className="font-display text-2xl font-extrabold tracking-tight">
                    {card.value}
                  </span>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Graphical Charts & Platform Reports */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="glass-panel border border-amber-200 bg-amber-50 p-5 rounded-3xl">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">Warned Profile Analysis</p>
              <h3 className="mt-2 font-display text-lg font-bold text-slate-800 dark:text-slate-100">{warningRate}% of active accounts are warned</h3>
            </div>
            <span className="inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-amber-700">
              {stats.warnedProfiles} warned
            </span>
          </div>
          <p className={`mt-4 text-sm font-medium ${warningAnalysis.tone}`}>{warningAnalysis.label}</p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{warningAnalysis.detail}</p>
        </div>

        {/* SVG Area/Line Chart - Weekly Activity */}
        <div className="glass-panel border border-white/20 p-6 rounded-[24px] bg-gradient-to-br from-blue-500/5 to-indigo-500/5 flex flex-col justify-between min-h-[350px] relative">
          <div className="flex items-center justify-between border-b border-blue-500/10 pb-3">
            <div>
              <h3 className="font-display font-bold text-slate-800 dark:text-slate-200 text-sm flex items-center gap-1.5">
                <TrendingUp size={16} className="text-blue-500" />
                Weekly Platform Activity
              </h3>
              <p className="text-[10px] text-slate-400">Trend graph displaying weekly member registrations & compatible match curators.</p>
            </div>
            <div className="flex gap-4 text-[10px] font-semibold">
              <span className="flex items-center gap-1 text-pink-500">
                <span className="h-2 w-2 rounded-full bg-pink-500" /> Signups
              </span>
              <span className="flex items-center gap-1 text-blue-500">
                <span className="h-2 w-2 rounded-full bg-blue-500" /> Matches
              </span>
            </div>
          </div>

          {/* SVG Graph Plotter */}
          <div className="relative flex-1 h-56 mt-4 select-none">
            <svg viewBox="0 0 500 200" className="w-full h-full">
              {/* Guidelines */}
              <line x1="40" y1="20" x2="480" y2="20" stroke="rgba(148, 163, 184, 0.08)" strokeDasharray="3 3" />
              <line x1="40" y1="70" x2="480" y2="70" stroke="rgba(148, 163, 184, 0.08)" strokeDasharray="3 3" />
              <line x1="40" y1="120" x2="480" y2="120" stroke="rgba(148, 163, 184, 0.08)" strokeDasharray="3 3" />
              <line x1="40" y1="170" x2="480" y2="170" stroke="rgba(148, 163, 184, 0.15)" />

              {/* Y Axis Labels */}
              <text x="15" y="24" fill="#94a3b8" fontSize="8" fontWeight="bold">100</text>
              <text x="15" y="74" fill="#94a3b8" fontSize="8" fontWeight="bold">50</text>
              <text x="15" y="124" fill="#94a3b8" fontSize="8" fontWeight="bold">25</text>
              <text x="15" y="174" fill="#94a3b8" fontSize="8" fontWeight="bold">0</text>

              {/* Day Labels (X Axis) */}
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day, idx) => {
                const x = 40 + idx * 70;
                return (
                  <text key={day} x={x - 8} y="192" fill="#94a3b8" fontSize="8" fontWeight="bold">
                    {day}
                  </text>
                );
              })}

              {/* Area Under Pink Curve (Signups) */}
              <path
                d="M 40 170 L 40 119 L 110 102 L 180 67 L 250 91 L 320 56 L 390 35 L 460 26 L 460 170 Z"
                fill="url(#pinkGradient)"
                opacity="0.15"
              />

              {/* Area Under Blue Curve (Matches) */}
              <path
                d="M 40 170 L 40 152 L 110 128 L 180 110 L 250 123 L 320 98 L 390 77 L 460 66 L 460 170 Z"
                fill="url(#blueGradient)"
                opacity="0.15"
              />

              {/* Pink Line (Signups) */}
              <path
                d="M 40 119 L 110 102 L 180 67 L 250 91 L 320 56 L 390 35 L 460 26"
                fill="none"
                stroke="#ec4899"
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              {/* Blue Line (Matches) */}
              <path
                d="M 40 152 L 110 128 L 180 110 L 250 123 L 320 98 L 390 77 L 460 66"
                fill="none"
                stroke="#3b82f6"
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              {/* Definitions for gradients */}
              <defs>
                <linearGradient id="pinkGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ec4899" />
                  <stop offset="100%" stopColor="#ec4899" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="blueGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Signup Interactive Nodes */}
              {[119, 102, 67, 91, 56, 35, 26].map((y, idx) => {
                const x = 40 + idx * 70;
                const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
                const values = [34, 45, 68, 52, 75, 89, 95];
                
                return (
                  <circle
                    key={`signup-${idx}`}
                    cx={x}
                    cy={y}
                    r="4"
                    fill="#ec4899"
                    stroke="#ffffff"
                    strokeWidth="1.5"
                    className="cursor-pointer hover:r-6 transition-all"
                    onMouseEnter={(e) => {
                      setHoveredNode({
                        day: days[idx],
                        value: values[idx],
                        type: "Signups",
                        x: e.clientX,
                        y: e.clientY
                      });
                    }}
                    onMouseLeave={() => setHoveredNode(null)}
                  />
                );
              })}

              {/* Match Interactive Nodes */}
              {[152, 128, 110, 123, 98, 77, 66].map((y, idx) => {
                const x = 40 + idx * 70;
                const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
                const values = [12, 28, 40, 31, 48, 62, 70];
                
                return (
                  <circle
                    key={`match-${idx}`}
                    cx={x}
                    cy={y}
                    r="4"
                    fill="#3b82f6"
                    stroke="#ffffff"
                    strokeWidth="1.5"
                    className="cursor-pointer hover:r-6 transition-all"
                    onMouseEnter={(e) => {
                      setHoveredNode({
                        day: days[idx],
                        value: values[idx],
                        type: "Matches",
                        x: e.clientX,
                        y: e.clientY
                      });
                    }}
                    onMouseLeave={() => setHoveredNode(null)}
                  />
                );
              })}
            </svg>

            {/* Hover Tooltip */}
            {hoveredNode && (
              <div 
                className="absolute z-35 rounded-xl border border-white/20 bg-slate-950/85 px-2.5 py-1.5 text-[9px] font-bold text-white shadow-md backdrop-blur-xs flex flex-col"
                style={{ 
                  left: "35%", 
                  top: "10%"
                }}
              >
                <span className="text-slate-450">{hoveredNode.day} Platform Activity</span>
                <span className={`mt-0.5 ${hoveredNode.type === 'Signups' ? 'text-pink-500' : 'text-blue-550'}`}>
                  {hoveredNode.type}: {hoveredNode.value}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* HTML/CSS Bar Chart - Denomination Demographics */}
        <div className="glass-panel border border-white/20 p-6 rounded-[24px] bg-gradient-to-br from-pink-500/5 to-rose-500/5 flex flex-col justify-between min-h-[350px]">
          <div className="flex items-center justify-between border-b border-blue-500/10 pb-3">
            <div>
              <h3 className="font-display font-bold text-slate-800 dark:text-slate-200 text-sm flex items-center gap-1.5">
                <BarChart2 size={16} className="text-pink-500" />
                Denomination Demographics
              </h3>
              <p className="text-[10px] text-slate-400">Distribution analysis comparing registered candidates by denomination families.</p>
            </div>
            <span className="rounded-full bg-pink-500/10 px-2 py-0.5 text-[9px] font-bold text-pink-600 dark:text-pink-450 uppercase tracking-wider">
              Niche Niche
            </span>
          </div>

          {/* Bar Chart Grid */}
          <div className="flex-1 flex items-end justify-between gap-4 h-56 px-2 mt-4">
            {[
              { label: "Catholic", pct: 35, count: 24, color: "from-pink-550 to-pink-650 shadow-pink-500/25" },
              { label: "Protestant", pct: 25, count: 17, color: "from-blue-500 to-indigo-600 shadow-blue-500/25" },
              { label: "Pentecostal", pct: 18, count: 12, color: "from-emerald-500 to-teal-550 shadow-emerald-500/25" },
              { label: "Baptist", pct: 12, count: 8, color: "from-amber-500 to-orange-550 shadow-amber-500/25" },
              { label: "Orthodox", pct: 10, count: 7, color: "from-slate-500 to-zinc-600 shadow-slate-500/25" }
            ].map((bar) => (
              <div key={bar.label} className="flex-1 flex flex-col items-center gap-2 group h-full justify-end">
                {/* Value on Hover */}
                <span className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 text-[9px] font-bold text-slate-500 dark:text-slate-400">
                  {bar.count} ({bar.pct}%)
                </span>
                
                {/* Bar element */}
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${bar.pct * 1.3}%` }}
                  transition={{ type: "spring", stiffness: 100, damping: 15 }}
                  className={`w-full rounded-t-xl bg-gradient-to-t ${bar.color} cursor-pointer group-hover:brightness-105 shadow-md flex items-end justify-center pb-2`}
                >
                  <span className="text-[8px] font-bold text-white group-hover:scale-110 transition-transform hidden sm:inline">
                    {bar.pct}%
                  </span>
                </motion.div>

                {/* Axis Label */}
                <span className="text-[9px] font-bold text-slate-500 dark:text-slate-400 truncate block max-w-full" title={bar.label}>
                  {bar.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Age Bracket Composition */}
        <div className="glass-panel border border-white/20 p-6 rounded-[24px] bg-gradient-to-br from-emerald-500/5 to-teal-500/5 flex flex-col justify-between min-h-[350px]">
          <div className="flex items-center justify-between border-b border-blue-500/10 pb-3">
            <div>
              <h3 className="font-display font-bold text-slate-800 dark:text-slate-200 text-sm flex items-center gap-1.5">
                <Activity size={16} className="text-emerald-500" />
                Age Bracket Composition
              </h3>
              <p className="text-[10px] text-slate-400">Analysis of registered members by age bucket, highlighting recruitment balance.</p>
            </div>
            <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[9px] font-bold text-emerald-700 uppercase tracking-wider">
              Vital Insight
            </span>
          </div>

          <div className="mt-5 space-y-4 flex-1">
            {[
              { label: "18-24", pct: 22, color: "bg-emerald-500" },
              { label: "25-34", pct: 34, color: "bg-cyan-500" },
              { label: "35-44", pct: 26, color: "bg-sky-500" },
              { label: "45+", pct: 18, color: "bg-violet-500" }
            ].map((segment) => (
              <div key={segment.label} className="space-y-2">
                <div className="flex items-center justify-between text-[10px] text-slate-500">
                  <span>{segment.label}</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-100">{segment.pct}%</span>
                </div>
                <div className="h-3 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div className={`${segment.color} h-full rounded-full`} style={{ width: `${segment.pct}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-3xl border border-slate-200/70 bg-white/80 p-4 text-[10px] text-slate-500">
            <p className="font-semibold text-slate-800 dark:text-slate-100">Insight</p>
            <p className="mt-2 leading-snug">The largest share of registrations falls in the 25-34 range, while the 45+ bracket still represents a meaningful long-tail. Use this to adjust match recommendations and member outreach.</p>
          </div>
        </div>
      </div>

      {/* Platform Matching & Curation Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Admin vs User Matches Pie Chart */}
        <div className="glass-panel border border-white/20 p-6 rounded-[24px] bg-gradient-to-br from-blue-500/5 to-indigo-500/5 flex flex-col justify-between min-h-[350px]">
          <div className="flex items-center justify-between border-b border-blue-500/10 pb-3">
            <div>
              <h3 className="font-display font-bold text-slate-800 dark:text-slate-200 text-sm flex items-center gap-1.5">
                <PieChart size={16} className="text-blue-500" />
                Matrimony Match Origin
              </h3>
              <p className="text-[10px] text-slate-400">Comparing curation ratio: Admin suggestions vs. User-initiated pairings.</p>
            </div>
            <span className="rounded-full bg-blue-500/10 px-2 py-0.5 text-[9px] font-bold text-blue-600 dark:text-blue-450 uppercase tracking-wider">
              Pairing Ratio
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-around gap-6 py-6 flex-1">
            {/* SVG Pie/Donut Chart */}
            <div className="relative w-40 h-40 flex items-center justify-center">
              <svg viewBox="0 0 120 120" className="w-full h-full">
                <g transform="rotate(-90 60 60)">
                  {totalMatchesCount === 0 ? (
                    <circle
                      cx="60"
                      cy="60"
                      r="40"
                      fill="transparent"
                      stroke="rgba(148, 163, 184, 0.15)"
                      strokeWidth="10"
                    />
                  ) : (
                    <>
                      {/* Admin Curated Slice */}
                      {adminPercentage > 0 && (
                        <motion.circle
                          cx="60"
                          cy="60"
                          r="40"
                          fill="transparent"
                          stroke="#ec4899"
                          strokeWidth={activeSlice === "admin" ? 14 : 10}
                          strokeDasharray={`${adminArcLength} 251.33`}
                          strokeDashoffset={0}
                          className="transition-all duration-350 ease-out cursor-pointer origin-center"
                          style={{ transformOrigin: "60px 60px" }}
                          onMouseEnter={() => setActiveSlice("admin")}
                          onMouseLeave={() => setActiveSlice(null)}
                          whileHover={{ scale: 1.05 }}
                        />
                      )}
                      
                      {/* User Curated Slice */}
                      {userPercentage > 0 && (
                        <motion.circle
                          cx="60"
                          cy="60"
                          r="40"
                          fill="transparent"
                          stroke="#3b82f6"
                          strokeWidth={activeSlice === "user" ? 14 : 10}
                          strokeDasharray={`${userArcLength} 251.33`}
                          strokeDashoffset={-adminArcLength}
                          className="transition-all duration-350 ease-out cursor-pointer origin-center"
                          style={{ transformOrigin: "60px 60px" }}
                          onMouseEnter={() => setActiveSlice("user")}
                          onMouseLeave={() => setActiveSlice(null)}
                          whileHover={{ scale: 1.05 }}
                        />
                      )}
                    </>
                  )}
                </g>
              </svg>

              {/* Central Text */}
              <div className="absolute text-center pointer-events-none flex flex-col justify-center items-center">
                <span className="font-display text-2xl font-black text-slate-800 dark:text-slate-100 leading-none">
                  {totalMatchesCount}
                </span>
                <span className="text-[8px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mt-1">
                  Matches
                </span>
              </div>
            </div>

            {/* Legends */}
            <div className="flex flex-col gap-3.5 w-full sm:w-auto">
              <div 
                className={`p-3 rounded-2xl border transition-all duration-200 cursor-pointer ${
                  activeSlice === "admin" 
                    ? "bg-pink-500/10 border-pink-500/35 scale-[1.03]" 
                    : "bg-white/5 border-white/10 hover:bg-white/10"
                }`}
                onMouseEnter={() => setActiveSlice("admin")}
                onMouseLeave={() => setActiveSlice(null)}
              >
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-pink-500 shadow-md shadow-pink-500/20" />
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-350">Admin Curated</span>
                </div>
                <div className="mt-1 font-display font-extrabold text-slate-800 dark:text-slate-100 text-sm">
                  {adminMatchesCount} matches <span className="text-xs font-medium text-slate-400">({adminPercentage}%)</span>
                </div>
              </div>

              <div 
                className={`p-3 rounded-2xl border transition-all duration-200 cursor-pointer ${
                  activeSlice === "user" 
                    ? "bg-blue-500/10 border-blue-500/35 scale-[1.03]" 
                    : "bg-white/5 border-white/10 hover:bg-white/10"
                }`}
                onMouseEnter={() => setActiveSlice("user")}
                onMouseLeave={() => setActiveSlice(null)}
              >
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-blue-500 shadow-md shadow-blue-500/20" />
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-350">User Initiated</span>
                </div>
                <div className="mt-1 font-display font-extrabold text-slate-800 dark:text-slate-100 text-sm">
                  {userMatchesCount} matches <span className="text-xs font-medium text-slate-400">({userPercentage}%)</span>
                </div>
              </div>
            </div>
          </div>

          <div className="text-[10px] text-center text-slate-500 dark:text-slate-400 pt-2 border-t border-blue-500/10">
            {activeSlice === "admin" ? (
              <span className="text-pink-600 dark:text-pink-400 font-medium">Admin-curated matches are recommended by matching filters and approved by the console.</span>
            ) : activeSlice === "user" ? (
              <span className="text-blue-600 dark:text-blue-400 font-medium">User-initiated matches represent reciprocal likes directly generated on the client platform.</span>
            ) : (
              <span>Hover over slices or panels to filter matchmaking detail analysis.</span>
            )}
          </div>
        </div>

        {/* Admin Success Rate Panel */}
        <div className="glass-panel border border-white/20 p-6 rounded-[24px] bg-gradient-to-br from-pink-500/5 to-rose-500/5 flex flex-col justify-between min-h-[350px]">
          <div className="flex items-center justify-between border-b border-blue-500/10 pb-3">
            <div>
              <h3 className="font-display font-bold text-slate-800 dark:text-slate-200 text-sm flex items-center gap-1.5">
                <Activity size={16} className="text-pink-500" />
                Admin Success Analysis
              </h3>
              <p className="text-[10px] text-slate-400">Conversion rate measuring accepted match suggestions curated by admin.</p>
            </div>
            <span className={`rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${successBadge.color}`}>
              {successBadge.text}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-around gap-6 py-6 flex-1">
            {/* SVG Success Gauge */}
            <div className="relative w-40 h-40 flex items-center justify-center">
              <svg viewBox="0 0 120 120" className="w-full h-full">
                <defs>
                  <linearGradient id="successDialGradient" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#ec4899" />
                    <stop offset="100%" stopColor="#3b82f6" />
                  </linearGradient>
                </defs>
                <g transform="rotate(-90 60 60)">
                  {/* Underlay base circle */}
                  <circle
                    cx="60"
                    cy="60"
                    r="45"
                    fill="transparent"
                    stroke="rgba(148, 163, 184, 0.12)"
                    strokeWidth="8"
                  />
                  {/* Foreground indicator circle */}
                  <motion.circle
                    cx="60"
                    cy="60"
                    r="45"
                    fill="transparent"
                    stroke="url(#successDialGradient)"
                    strokeWidth="10"
                    strokeLinecap="round"
                    initial={{ strokeDashoffset: 282.74 }}
                    animate={{ strokeDashoffset: 282.74 - (adminSuccessRate / 100) * 282.74 }}
                    transition={{ duration: 1.2, ease: "easeOut" }}
                    strokeDasharray="282.74"
                  />
                </g>
              </svg>

              {/* Centered Large Rate */}
              <div className="absolute text-center flex flex-col justify-center items-center">
                <motion.span 
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.3 }}
                  className="font-display text-3xl font-black text-slate-800 dark:text-slate-100 leading-none"
                >
                  {adminSuccessRate}%
                </motion.span>
                <span className="text-[8px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mt-1.5">
                  Success Rate
                </span>
              </div>
            </div>

            {/* Performance Statistics Breakdown */}
            <div className="flex flex-col gap-2 w-full sm:w-auto text-xs">
              <div className="flex justify-between items-center gap-6 py-1.5 border-b border-white/10">
                <span className="text-slate-500 dark:text-slate-400 font-medium">Total suggestions</span>
                <span className="font-display font-extrabold text-slate-800 dark:text-slate-250">{adminMatchesCount}</span>
              </div>
              <div className="flex justify-between items-center gap-6 py-1.5 border-b border-white/10">
                <span className="text-emerald-500 font-medium">Accepted pairings</span>
                <span className="font-display font-extrabold text-emerald-600 dark:text-emerald-450">{acceptedAdminMatchesCount}</span>
              </div>
              <div className="flex justify-between items-center gap-6 py-1.5 border-b border-white/10">
                <span className="text-slate-500 dark:text-slate-400 font-medium">Rejected/Blocked</span>
                <span className="font-display font-extrabold text-slate-800 dark:text-slate-250">
                  {adminMatchesCount - acceptedAdminMatchesCount}
                </span>
              </div>
            </div>
          </div>

          <div className="text-[10px] text-center text-slate-500 dark:text-slate-400 pt-2 border-t border-blue-500/10">
            <span>Admin curation achieved a {adminSuccessRate}% conversion rate. Out of {adminMatchesCount} recommendations, {acceptedAdminMatchesCount} were approved by couples.</span>
          </div>
        </div>

      </div>

      {/* 3. Big Workflows (Figma Screenshots Inspired Section) */}
      <div className="space-y-4">
        <h3 className="font-display text-lg font-bold text-slate-800 dark:text-slate-200">
          Core Admin Modules
        </h3>
        
        <div 
          className="relative overflow-hidden rounded-[32px] border border-white/20 p-8 shadow-xl bg-cover bg-center min-h-[400px] flex items-center justify-center"
          style={{ 
            backgroundImage: "url('https://images.unsplash.com/photo-1519225495810-7517c29a2e2d?w=1600&auto=format&fit=crop&q=80')" 
          }}
        >
          {/* Transparent color tint overlay */}
          <div className="absolute inset-0 bg-pink-900/40 backdrop-blur-xs"></div>

          {/* Three Cards Layout */}
          <div className="relative z-10 grid w-full grid-cols-1 gap-6 md:grid-cols-3 max-w-5xl">
            
            {/* Card 1: Pending Approvals */}
            <motion.div
              whileHover={{ y: -8 }}
              onClick={() => navigate("/pending")}
              className="glass-card cursor-pointer rounded-3xl border border-white/30 bg-[#8c525a]/70 p-6 text-center text-white backdrop-blur-md flex flex-col justify-between min-h-[260px]"
            >
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-white text-[#8c525a] shadow-lg border border-[#8c525a]/10">
                {/* Simulated Figma hour glass icon */}
                <div className="relative flex h-14 w-14 items-center justify-center rounded-full border-4 border-dashed border-[#8c525a] animate-[spin_10s_linear_infinite]">
                  <Hourglass className="h-6 w-6 stroke-[2.5]" />
                </div>
              </div>

              <div>
                <h4 className="font-display font-bold uppercase tracking-wider text-sm mb-1 mt-4">
                  Approval of Pending Requests
                </h4>
                <p className="text-[10px] text-pink-100">
                  Verify and approve pending user registrations
                </p>
              </div>

              <div className="mt-4 flex items-center justify-center gap-2">
                <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
                  {stats.pendingRequests} Pending
                </span>
                <ArrowUpRight size={14} />
              </div>
            </motion.div>

            {/* Card 2: Government Verification */}
            <motion.div
              whileHover={{ y: -8 }}
              onClick={() => navigate("/verification")}
              className="glass-card cursor-pointer rounded-3xl border border-white/30 bg-[#8c525a]/70 p-6 text-center text-white backdrop-blur-md flex flex-col justify-between min-h-[260px]"
            >
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-white text-[#8c525a] shadow-lg border border-[#8c525a]/10">
                <div className="flex h-14 w-14 items-center justify-center rounded-full border-4 border-double border-[#8c525a]">
                  <FileCheck className="h-7 w-7 stroke-[2.5]" />
                </div>
              </div>

              <div>
                <h4 className="font-display font-bold uppercase tracking-wider text-sm mb-1 mt-4">
                  Verification of Government Files
                </h4>
                <p className="text-[10px] text-pink-100">
                  Inspect Aadhaar, PAN, Passport and Voter IDs
                </p>
              </div>

              <div className="mt-4 flex items-center justify-center gap-2">
                <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
                  Action Desk
                </span>
                <ArrowUpRight size={14} />
              </div>
            </motion.div>

            {/* Card 3: Curated Matches */}
            <motion.div
              whileHover={{ y: -8 }}
              onClick={() => navigate("/matches")}
              className="glass-card cursor-pointer rounded-3xl border border-white/30 bg-[#8c525a]/70 p-6 text-center text-white backdrop-blur-md flex flex-col justify-between min-h-[260px]"
            >
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-white text-[#8c525a] shadow-lg border border-[#8c525a]/10">
                <div className="flex h-14 w-14 items-center justify-center rounded-full border-4 border-pink-200">
                  <Heart className="h-7 w-7 fill-[#8c525a] stroke-none" />
                </div>
              </div>

              <div>
                <h4 className="font-display font-bold uppercase tracking-wider text-sm mb-1 mt-4">
                  Curated Matches
                </h4>
                <p className="text-[10px] text-pink-100">
                  Pair users using the AI Compatibility score
                </p>
              </div>

              <div className="mt-4 flex items-center justify-center gap-2">
                <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
                  Run Algorithm
                </span>
                <ArrowUpRight size={14} />
              </div>
            </motion.div>

          </div>
        </div>
      </div>

    </div>
  );
};

export default Dashboard;
