import React from "react";
import { Sparkles } from "lucide-react";

const CompatibilityBadge = ({ score }) => {
  const getScoreStyle = () => {
    if (score >= 80) {
      return {
        bg: "from-emerald-500/80 to-teal-600/80 text-white shadow-emerald-500/10",
        border: "border-emerald-400/40",
        text: "Highly Compatible"
      };
    } else if (score >= 60) {
      return {
        bg: "from-amber-500/80 to-orange-600/80 text-white shadow-orange-500/10",
        border: "border-amber-400/40",
        text: "Good Match"
      };
    } else {
      return {
        bg: "from-rose-500/80 to-pink-600/80 text-white shadow-rose-500/10",
        border: "border-rose-400/40",
        text: "Potential Match"
      };
    }
  };

  const style = getScoreStyle();

  return (
    <div className={`flex items-center gap-1 rounded-full bg-gradient-to-r ${style.bg} px-2.5 py-1 text-xs font-bold shadow-lg backdrop-blur-md border ${style.border}`}>
      <Sparkles size={11} className="fill-current animate-pulse" />
      <span>{score}%</span>
    </div>
  );
};

export default CompatibilityBadge;
