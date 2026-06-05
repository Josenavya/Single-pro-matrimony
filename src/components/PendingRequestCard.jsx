import React, { useState } from "react";
import { ShieldCheck, Link2, Eye, EyeOff, ImageOff, FileImage } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { convertGDriveUrl } from "../utils/gdrive";

const PendingRequestCard = ({ user, onApprove, onReject, onFlag }) => {
  const [showPreview, setShowPreview] = useState(false);
  const [imgError, setImgError] = useState(false);

  const aadhaarLink = user.governmentIdImage || "";
  const previewUrl = convertGDriveUrl(aadhaarLink);
  const hasLink = aadhaarLink.trim().length > 0;

  return (
    <div className="glass-card flex flex-col overflow-hidden rounded-3xl border border-white/20 shadow-lg md:flex-row">
      
      {/* Profile Image Column */}
      <div className="relative h-48 w-full md:h-auto md:w-44 flex-shrink-0">
        <img
          src={user.profilePhoto || user.image || user.photoURL || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500"}
          alt={user.fullName}
          className="h-full w-full object-cover"
        />
        {user.verifiedBadge && (
          <div className="absolute top-3 left-3 rounded-full bg-blue-500 p-1.5 text-white shadow-md">
            <ShieldCheck size={14} className="fill-current" />
          </div>
        )}
      </div>

      {/* Profile Details Column */}
      <div className="flex flex-1 flex-col justify-between p-5 gap-3">
        
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h4 className="font-display text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              {user.fullName}
            </h4>
            <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500">
              ID: <span className="text-pink-500 dark:text-pink-400 font-bold">{user.uid}</span>
            </span>
          </div>
          <div className="rounded-full bg-blue-500/10 px-2.5 py-0.5 text-xs font-semibold text-blue-600 dark:text-blue-400">
            {user.denomination}
          </div>
        </div>

        {/* Grid Stats */}
        <div className="grid grid-cols-3 gap-2 border-y border-blue-500/5 py-2 text-xs">
          <div>
            <span className="block text-[10px] text-slate-400">Age</span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">{user.age} yrs</span>
          </div>
          <div>
            <span className="block text-[10px] text-slate-400">Gender</span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">{user.gender}</span>
          </div>
          <div>
            <span className="block text-[10px] text-slate-400">Profession</span>
            <span className="font-semibold text-slate-700 dark:text-slate-300 truncate block max-w-[100px]" title={user.profession}>
              {user.profession}
            </span>
          </div>
        </div>

        {/* Short Bio */}
        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 italic">
          "{user.bio || "No biography provided."}"
        </p>

        {/* ── Aadhaar Card Section (read-only, submitted by user) ── */}
        <div className={`rounded-2xl border p-3 space-y-2 ${
          hasLink
            ? "border-indigo-500/20 bg-indigo-500/5"
            : "border-slate-500/10 bg-slate-500/5"
        }`}>
          <div className="flex items-center justify-between">
            <div className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider ${
              hasLink ? "text-indigo-600 dark:text-indigo-400" : "text-slate-400"
            }`}>
              <FileImage size={11} />
              Aadhaar Card
            </div>

            {hasLink ? (
              <div className="flex items-center gap-1.5">
                {/* External link */}
                <a
                  href={aadhaarLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Open in Google Drive"
                  className="flex items-center gap-1 text-[10px] font-semibold text-indigo-500 hover:text-indigo-600 transition-colors"
                >
                  <Link2 size={10} />
                  Open link
                </a>

                {/* Preview toggle */}
                <button
                  type="button"
                  onClick={() => { setShowPreview(v => !v); setImgError(false); }}
                  title={showPreview ? "Hide preview" : "Preview image"}
                  className="flex items-center gap-1 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 px-2 py-0.5 text-[10px] font-semibold transition-colors"
                >
                  {showPreview ? <EyeOff size={11} /> : <Eye size={11} />}
                  {showPreview ? "Hide" : "Preview"}
                </button>
              </div>
            ) : (
              <span className="text-[10px] text-slate-400 italic">Not submitted</span>
            )}
          </div>

          {/* Link display */}
          {hasLink && (
            <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate" title={aadhaarLink}>
              {aadhaarLink}
            </p>
          )}

          {/* Image preview */}
          <AnimatePresence>
            {showPreview && hasLink && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                {imgError ? (
                  <div className="flex items-center gap-2 rounded-xl bg-rose-500/10 border border-rose-500/20 px-3 py-2 text-[10px] text-rose-500">
                    <ImageOff size={14} />
                    <span>Could not load — ensure the Google Drive file is set to <strong>Anyone with link</strong>.</span>
                  </div>
                ) : (
                  <img
                    src={previewUrl}
                    alt="Aadhaar preview"
                    onError={() => setImgError(true)}
                    onLoad={() => setImgError(false)}
                    className="w-full max-h-44 object-contain rounded-xl border border-indigo-500/20 bg-slate-50 dark:bg-slate-900/30"
                  />
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <motion.button
            whileHover={{ scale: 1.03, y: -1 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onApprove(user.uid, user.fullName)}
            className="flex-1 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 hover:from-emerald-500 hover:to-teal-600 text-slate-950 px-4 py-2 text-xs font-bold shadow-md cursor-pointer transition-all duration-200"
          >
            Approve
          </motion.button>
          
          <motion.button
            whileHover={{ scale: 1.03, y: -1 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onReject(user)}
            className="flex-1 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 text-white px-4 py-2 text-xs font-bold shadow-md cursor-pointer transition-all duration-200"
          >
            Reject
          </motion.button>
          
          <motion.button
            whileHover={{ scale: 1.03, y: -1 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onFlag(user)}
            className="flex-1 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 px-4 py-2 text-xs font-bold shadow-md cursor-pointer transition-all duration-200"
          >
            Flag
          </motion.button>
        </div>

      </div>
    </div>
  );
};

export default PendingRequestCard;
