import React from "react";
import {
  CheckCircle2, Camera, Phone, GraduationCap,
  Briefcase, HeartHandshake, ChevronRight,
  Sparkles, Heart, Award, Star
} from "lucide-react";
import { ChecklistItem } from "../data/dummyProfiles";

/* ─── Props ─────────────────────────────────────────────── */
interface CompletionChecklistProps {
  tasks: ChecklistItem[];
  onToggleTask: (taskId: string) => void;
  completionPercentage: number;
}

/* ─── Icon map (task icon strings → Lucide components) ──── */
const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Camera:        Camera,
  PhoneCall:     Phone,
  GraduationCap: GraduationCap,
  Briefcase:     Briefcase,
  HeartHandshake:HeartHandshake,
};

/* ─── Milestone message by percentage ────────────────────── */
const getMilestone = (pct: number) => {
  if (pct === 100) return { text: "Your profile shines! Love may be right around the corner 🎉", color: "text-emerald-600" };
  if (pct >= 75)   return { text: "Almost there — your perfect match is waiting ✨",              color: "text-sda-blue"    };
  if (pct >= 50)   return { text: "Someone special may be looking for you right now 💕",           color: "text-sda-purple"  };
  if (pct >= 25)   return { text: "Your faith journey is unfolding beautifully 🙏",               color: "text-sda-blue"    };
  return           { text: "Take your first step toward a blessed union 🌿",                       color: "text-slate-600"   };
};

/* ─── Circular SVG progress ring ─────────────────────────── */
const CircularProgress: React.FC<{ pct: number }> = ({ pct }) => {
  const R    = 36;
  const circ = 2 * Math.PI * R;
  const dash = circ - (Math.min(pct, 100) / 100) * circ;
  return (
    <div className="relative w-[88px] h-[88px] flex items-center justify-center shrink-0">
      <svg width="88" height="88" className="-rotate-90 absolute inset-0">
        <circle cx="44" cy="44" r={R} fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="7" />
        <circle
          cx="44" cy="44" r={R}
          fill="none"
          stroke="white"
          strokeWidth="7"
          strokeDasharray={circ}
          strokeDashoffset={dash}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.8s ease-out' }}
        />
      </svg>
      <div className="relative z-10 text-center">
        <p className="text-[22px] font-extrabold text-white leading-none">{pct}%</p>
        <p className="text-[9px] text-white/70 font-semibold uppercase tracking-wider mt-0.5">done</p>
      </div>
    </div>
  );
};

/* ─── Main Component ─────────────────────────────────────── */
export const CompletionChecklist: React.FC<CompletionChecklistProps> = ({
  tasks,
  onToggleTask,
  completionPercentage,
}) => {
  const completed = tasks.filter(t => t.isCompleted).length;
  const total     = tasks.length;
  const milestone = getMilestone(completionPercentage);
  const allDone   = completionPercentage === 100;

  return (
    <div className="w-full rounded-3xl overflow-hidden shadow-[0_8px_40px_rgba(15,95,191,0.08)] border border-slate-100">

      {/* ── HERO HEADER ───────────────────────────────────── */}
      <div className="relative bg-gradient-to-br from-sda-blue via-[#1a4fad] to-sda-purple px-6 md:px-8 pt-7 pb-8 overflow-hidden">

        {/* Background blobs */}
        <div className="absolute top-[-40px] right-[-40px] w-[200px] h-[200px] rounded-full bg-white/5 blur-2xl pointer-events-none" />
        <div className="absolute bottom-[-30px] left-[-30px] w-[160px] h-[160px] rounded-full bg-sda-purple/20 blur-2xl pointer-events-none" />

        <div className="relative flex items-start justify-between gap-6">

          {/* Left: Headline */}
          <div className="flex-1 min-w-0">
            {/* Badge */}
            <div className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur-sm px-3 py-1 rounded-full mb-3">
              <Sparkles className="w-3 h-3 text-amber-300" />
              <span className="text-[10px] font-bold text-white/90 uppercase tracking-widest">
                {allDone ? 'Profile Complete!' : `${completed} of ${total} Steps Done`}
              </span>
            </div>

            <h2 className="font-serif text-2xl md:text-[26px] font-bold text-white leading-snug">
              {allDone
                ? "Your Profile Is Complete! 🎉"
                : "Someone Special May Be Looking for You 💕"
              }
            </h2>

            <p className="text-sm text-white/75 mt-2 leading-relaxed max-w-lg font-sans">
              {allDone
                ? "Congratulations! Your profile is fully set up and visible to faith-centered matches."
                : "Complete your profile to increase trust, visibility, and meaningful faith-centered matches."
              }
            </p>

            {/* Milestone message */}
            <div className="mt-3 flex items-center gap-2">
              <Heart className="w-3.5 h-3.5 text-pink-300 fill-pink-300 shrink-0" />
              <p className="text-[12px] text-white/80 font-medium italic">{milestone.text}</p>
            </div>
          </div>

          {/* Right: Circular progress */}
          <CircularProgress pct={completionPercentage} />
        </div>

        {/* Progress bar strip at bottom */}
        <div className="relative mt-5 h-1.5 bg-white/20 rounded-full overflow-hidden">
          <div
            className="h-full bg-white rounded-full transition-all duration-700 ease-out"
            style={{ width: `${completionPercentage}%` }}
          />
        </div>
      </div>

      {/* ── TASK CARDS ────────────────────────────────────── */}
      <div className="bg-white px-6 md:px-8 py-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {tasks.map(task => {
            const Icon  = ICON_MAP[task.icon] || Star;
            const done  = task.isCompleted;
            return (
              <div
                key={task.id}
                onClick={() => onToggleTask(task.id)}
                className={`
                  group relative flex items-start gap-4 p-4 rounded-2xl border cursor-pointer
                  transition-all duration-200 select-none
                  ${done
                    ? 'bg-emerald-50/60 border-emerald-200/80 hover:bg-emerald-50'
                    : 'bg-white border-slate-200/80 hover:border-sda-blue/40 hover:shadow-[0_4px_20px_rgba(15,95,191,0.08)] hover:-translate-y-[1px]'
                  }
                `}
              >
                {/* Icon bubble */}
                <div className={`
                  w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors
                  ${done
                    ? 'bg-emerald-100 text-emerald-600'
                    : 'bg-gradient-to-br from-sda-blue/10 to-sda-purple/10 text-sda-blue group-hover:from-sda-blue/20 group-hover:to-sda-purple/20'
                  }
                `}>
                  {done
                    ? <CheckCircle2 className="w-5 h-5 text-emerald-500 stroke-[2]" />
                    : <Icon className="w-5 h-5" />
                  }
                </div>

                {/* Text */}
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-bold leading-tight ${done ? 'text-emerald-700' : 'text-slate-800'}`}>
                    {task.title}
                  </p>
                  <p className={`text-[11.5px] mt-0.5 leading-relaxed ${done ? 'text-emerald-600/70' : 'text-slate-500'}`}>
                    {task.description}
                  </p>

                  {!done && (
                    <span className="inline-flex items-center gap-1 mt-2 text-[11px] font-semibold text-sda-blue group-hover:text-sda-purple transition-colors">
                      {task.actionLabel}
                      <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  )}
                </div>

                {/* Completed badge */}
                {done && (
                  <span className="shrink-0 text-[9px] font-extrabold uppercase tracking-wider text-emerald-600 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-200 self-start">
                    Done ✓
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* ── BOTTOM ROW: verse + "Get Noticed" ─────────── */}
        <div className="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-4">

          {/* Bible verse / faith callout */}
          <div className="flex items-start gap-3 p-4 rounded-2xl bg-gradient-to-br from-sda-blue/[0.04] to-sda-purple/[0.04] border border-sda-blue/10">
            <div className="w-8 h-8 rounded-lg bg-sda-blue/10 flex items-center justify-center shrink-0">
              <Heart className="w-4 h-4 text-sda-purple fill-sda-purple/40" />
            </div>
            <div>
              <p className="text-[11.5px] text-slate-700 leading-relaxed font-medium italic">
                "He who finds a wife finds what is good and receives favour from the Lord."
              </p>
              <p className="text-[10px] text-slate-400 font-bold mt-1 uppercase tracking-wider">Proverbs 18:22</p>
            </div>
          </div>

          {/* Get Noticed Faster card */}
          <div className="relative flex items-center gap-4 p-4 rounded-2xl bg-gradient-to-br from-slate-50 to-slate-100/60 border border-slate-200/70 overflow-hidden">
            <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-sda-blue/5 to-sda-purple/5 rounded-full blur-xl -mr-4 -mt-4 pointer-events-none" />
            <div className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-sda-purple stroke-[1.5]" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-800">Get Noticed Faster</p>
              <p className="text-[11.5px] text-slate-500 mt-0.5 leading-relaxed">
                A fully verified profile earns the trust badge and ranks higher in matches.
              </p>
              <div className="mt-2 inline-flex items-center gap-1.5 text-[10px] text-emerald-600 font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Boost Active Rank
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompletionChecklist;
