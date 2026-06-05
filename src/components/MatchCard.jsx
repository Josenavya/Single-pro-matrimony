import React from "react";
import { ShieldCheck, MapPin, Briefcase } from "lucide-react";
import { motion } from "framer-motion";
import CompatibilityBadge from "./CompatibilityBadge";

const MatchCard = ({ user, score, isSelected, onClick }) => {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      whileHover={{ y: -4, border: "1px solid rgba(59, 130, 246, 0.4)", boxShadow: "0 12px 24px -10px rgba(59, 130, 246, 0.2)" }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 350, damping: 25 }}
      onClick={onClick}
      className={`glass-panel overflow-hidden rounded-[24px] border cursor-pointer transition-colors duration-300 ${
        isSelected
          ? "border-pink-500 ring-2 ring-pink-500/20 bg-pink-500/5 shadow-pink-500/10 shadow-lg"
          : "border-white/20"
      }`}
    >
      {/* Image Panel */}
      <div className="relative h-44 w-full">
        <img
          src={user.profilePhoto || "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=300"}
          alt={user.fullName}
          className="h-full w-full object-cover"
        />
        
        {/* Compatibility badge bottom left */}
        {score !== undefined && (
          <div className="absolute bottom-3 left-3 z-10">
            <CompatibilityBadge score={score} />
          </div>
        )}

        {/* Verified seal */}
        {user.verifiedBadge && (
          <div className="absolute top-3 right-3 rounded-full bg-blue-500 p-1 text-white shadow-md">
            <ShieldCheck size={12} className="fill-current" />
          </div>
        )}
      </div>

      {/* Details Box */}
      <div className="p-4 space-y-2.5">
        <div>
          <h4 className="font-display font-bold text-slate-800 dark:text-slate-100 text-sm md:text-base flex items-center justify-between">
            <span className="truncate">{user.fullName}</span>
            <span className="text-xs font-medium text-slate-400 font-sans ml-2">{user.age} yrs</span>
          </h4>
          <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">{user.denomination}</span>
        </div>

        <div className="space-y-1 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-1.5 truncate">
            <Briefcase size={12} className="text-slate-400" />
            <span className="truncate">{user.profession}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <MapPin size={12} className="text-slate-400" />
            <span>{user.location}</span>
          </div>
        </div>
      </div>

    </motion.div>
  );
};

export default MatchCard;
