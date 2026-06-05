import React from "react";
import { Users2, ShieldAlert } from "lucide-react";
import { VisitorInfo } from "../data/dummyProfiles";

interface VisitorCardProps {
  person?: VisitorInfo;
  isViewMorePlaceholder?: boolean;
  viewMoreCount?: number;
  onClick?: () => void;
}

export const VisitorCard: React.FC<VisitorCardProps> = ({
  person,
  isViewMorePlaceholder = false,
  viewMoreCount = 12,
  onClick,
}) => {
  // Option 1: Render "+ View More" placeholder card
  if (isViewMorePlaceholder) {
    return (
      <div
        onClick={onClick}
        className="flex flex-col items-center justify-center p-4 bg-white rounded-2xl border border-dashed border-slate-300 min-w-[110px] sm:min-w-[120px] aspect-square cursor-pointer hover:bg-slate-50 hover:border-[#0F5FBF] transition-all duration-200 text-center"
      >
        <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 mb-2">
          <Users2 className="w-5 h-5" />
        </div>
        <span className="font-sans text-xs font-bold text-slate-600 block leading-tight">
          View {viewMoreCount} More
        </span>
      </div>
    );
  }

  if (!person) return null;

  return (
    <div
      onClick={onClick}
      className="flex flex-col items-center justify-center p-4 bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.01)] hover:shadow-md hover:border-slate-200/60 cursor-pointer transition-all duration-200 text-center min-w-[110px] sm:min-w-[125px] relative group"
    >
      {/* Avatar Container */}
      <div className="relative mb-2.5">
        <img
          src={person.image}
          alt={person.name}
          className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover border border-slate-200/80 group-hover:scale-105 transition-transform"
          referrerPolicy="no-referrer"
        />
      </div>

      {/* Profile Name */}
      <span className="font-sans font-bold text-xs sm:text-sm text-slate-800 leading-tight">
        {person.name}
      </span>

      {/* Secondary Label (TimeAgo) */}
      <span className="font-sans text-[11px] text-slate-400 mt-1 font-medium">
        {person.timeAgo || "Active"}
      </span>
    </div>
  );
};

export default VisitorCard;
