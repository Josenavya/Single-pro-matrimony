import React from "react";
import { ShieldCheck, Eye, Award } from "lucide-react";
import { motion } from "framer-motion";
import { convertGDriveUrl } from "../utils/gdrive";

const VerificationCard = ({ user, onViewDetails, onApproveBadge }) => {
  return (
    <div className="glass-card flex items-center justify-between p-4 rounded-2xl border border-white/20 shadow-md">
      
      {/* Left side: user profile summary */}
      <div className="flex items-center gap-4">
        <div className="relative h-14 w-14 flex-shrink-0 rounded-xl overflow-hidden border border-blue-500/10">
          <img
            src={convertGDriveUrl(user.profilePhoto) || "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100"}
            alt={user.fullName}
            className="h-full w-full object-cover"
          />
        </div>
        <div>
          <h4 className="font-display font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 text-sm md:text-base">
            {user.fullName}
            {user.verifiedBadge && (
              <ShieldCheck size={14} className="fill-current text-blue-500 stroke-white dark:stroke-slate-900" />
            )}
          </h4>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
            <span>ID: <span className="font-mono text-pink-500 dark:text-pink-400 font-bold">{user.uid}</span></span>
            <span className="h-1.5 w-1.5 rounded-full bg-blue-500/20"></span>
            <span className="font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
              {user.governmentIdType || "Aadhaar"}
            </span>
            {user.verificationScore !== undefined && user.verificationScore > 0 && (
              <>
                <span className="h-1.5 w-1.5 rounded-full bg-blue-500/20"></span>
                <span className={`font-mono font-bold ${
                  user.verificationScore >= 80 
                    ? "text-emerald-500" 
                    : user.verificationScore >= 50 
                    ? "text-amber-500" 
                    : "text-rose-500"
                }`}>
                  Score: {user.verificationScore}%
                </span>
              </>
            )}
            {user.status && (
              <>
                <span className="h-1.5 w-1.5 rounded-full bg-blue-500/20"></span>
                <span className={`px-2 py-0.25 rounded-full text-[8px] font-bold uppercase tracking-wider ${
                  user.status === "flagged"
                    ? "bg-rose-500/10 text-rose-500 border border-rose-500/25"
                    : user.status === "rejected"
                    ? "bg-slate-500/10 text-slate-400 border border-slate-500/20"
                    : user.status === "approved"
                    ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                    : "bg-amber-500/10 text-amber-500 border border-amber-500/20"
                }`}>
                  {user.status}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Right side: actions */}
      <div className="flex items-center gap-2">
        <motion.button
          whileHover={{ scale: 1.03, y: -1 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => onViewDetails(user)}
          className="flex items-center gap-1 rounded-xl bg-gradient-to-r from-blue-500/10 to-indigo-500/10 hover:from-blue-500/20 hover:to-indigo-500/20 text-blue-600 dark:text-blue-400 px-3.5 py-2 text-xs font-bold cursor-pointer transition-all duration-200"
          title="Inspect OCR & Details"
        >
          <Eye size={14} />
          <span className="hidden sm:inline">Inspect OCR</span>
        </motion.button>

        {!user.verifiedBadge ? (
          <motion.button
            whileHover={{ scale: 1.03, y: -1 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onApproveBadge(user.uid, user.fullName)}
            className="flex items-center gap-1 rounded-xl bg-gradient-to-r from-yellow-300 to-amber-500 hover:from-yellow-400 hover:to-amber-600 text-slate-950 px-3.5 py-2 text-xs font-bold shadow-sm cursor-pointer transition-all duration-200"
            title="Approve Verified Badge"
          >
            <Award size={14} className="fill-current text-slate-900" />
            <span className="hidden sm:inline">Approve</span>
          </motion.button>
        ) : (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[10px] font-bold text-emerald-700 uppercase tracking-wider">
            Verified
          </div>
        )}
      </div>

    </div>
  );
};

export default VerificationCard;
