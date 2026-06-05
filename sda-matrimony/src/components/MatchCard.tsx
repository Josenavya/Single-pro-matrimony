import React, { useState } from "react";
import { Heart, MapPin, BadgeCheck } from "lucide-react";
import { MatchProfile } from "../data/dummyProfiles";

interface MatchCardProps {
  match: MatchProfile;
  onConnectClick?: (id: string) => void;
  onClick?: (id: string) => void;
  isSent?: boolean;
  isConnected?: boolean;
}

export const MatchCard: React.FC<MatchCardProps> = ({
  match,
  onConnectClick,
  onClick,
  isSent = false,
  isConnected = false,
}) => {
  return (
    <div 
      onClick={() => onClick?.(match.id)}
      className="bg-white rounded-2xl overflow-hidden border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] hover:shadow-lg transition-all duration-300 flex flex-col group h-full cursor-pointer"
    >
      {/* Profile Photo Area with Float Overlays */}
      <div className="relative aspect-[4/3.5] overflow-hidden bg-slate-100">
        <img
          src={match.image}
          alt={match.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          referrerPolicy="no-referrer"
        />
        
        {/* Verified Badge Header Overlay */}
        {match.verified && (
          <div className="absolute top-3 left-3 flex items-center gap-1 bg-white/95 backdrop-blur-sm shadow-xs px-2 py-1 rounded-full text-[10px] font-sans font-bold text-[#004896]">
            <BadgeCheck className="w-3.5 h-3.5 text-[#0F5FBF]" />
            <span>Verified</span>
          </div>
        )}
      </div>

      {/* Info Content Block */}
      <div className="p-4 flex flex-col flex-1">
        {/* Name and Age */}
        <h3 className="font-sans font-bold text-base text-slate-900 tracking-tight leading-snug">
          {match.name}, {match.age}
        </h3>

        {/* Stats List */}
        <p className="font-sans text-xs text-slate-500 font-medium mt-1 leading-snug">
          {[match.height, match.denomination, match.profession].filter(Boolean).map((text, i, arr) => (
            <React.Fragment key={i}>
              {text}
              {i < arr.length - 1 && <span className="text-slate-300 mx-1">•</span>}
            </React.Fragment>
          ))}
        </p>

        {/* Location Section */}
        {(match.city || match.state) && (
          <div className="flex items-center gap-1.5 text-slate-400 mt-2.5">
            <MapPin className="w-3.5 h-3.5 text-slate-450 shrink-0" />
            <span className="font-sans text-xs font-semibold text-slate-500">
              {[match.city, match.state].filter(Boolean).join(', ')}
            </span>
          </div>
        )}

        {/* Connect Action Button at Bottom */}
        <div className="mt-5 pt-1">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onConnectClick?.(match.id);
            }}
            disabled={isSent || isConnected}
            className={`w-full py-2 px-4 rounded-lg font-sans font-semibold text-sm transition-all text-center border ${
              isSent || isConnected
                ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed shadow-none"
                : "text-[#004896] border-[#004896] hover:bg-[#F0F5FF]/65 active:scale-[0.99]"
            }`}
          >
            {isConnected ? "Connected" : isSent ? "Interest Sent" : "Connect Now"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default MatchCard;
