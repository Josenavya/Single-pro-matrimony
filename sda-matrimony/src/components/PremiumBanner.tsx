import React from "react";
import { Check, Sparkles } from "lucide-react";

interface PremiumBannerProps {
  onUpgradeClick?: () => void;
}

export const PremiumBanner: React.FC<PremiumBannerProps> = ({ onUpgradeClick }) => {
  const benefits = [
    "Unlimited Messaging",
    "Priority Matching",
    "View Contact Details",
  ];

  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0F5FBF] to-[#C8378C] p-8 md:p-10 text-white shadow-xl">
      {/* Absolute floating ambient blobs for extra glassmorphic texture */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-2xl -mr-20 -mt-20"></div>
      <div className="absolute bottom-0 left-0 w-48 h-48 bg-[#900060]/20 rounded-full blur-xl -ml-16 -mb-16"></div>

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
        {/* Left Benefits Content */}
        <div className="flex-1 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-[10px] font-sans font-bold tracking-wider uppercase">
            <Sparkles className="w-3 h-3 text-pink-200 fill-pink-200" />
            <span>Limited Time Offer</span>
          </div>

          <h2 className="font-sans font-extrabold text-2xl md:text-3xl lg:text-4xl text-white tracking-tight mt-4 leading-tight">
            Unlock Your Divine Connection
          </h2>

          <p className="font-sans text-sm md:text-base text-white/90 font-medium mt-3 leading-relaxed">
            Upgrade to Premium for unlimited messaging, priority match visibility, and access to exclusive faith-based profile insights.
          </p>

          {/* Benefits bullets inline grid */}
          <div className="flex flex-wrap gap-x-6 gap-y-3 mt-6">
            {benefits.map((benefit, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-white/20 border border-white/30 flex items-center justify-center">
                  <Check className="w-2.5 h-2.5 text-white stroke-[3.5]" />
                </div>
                <span className="font-sans text-xs md:text-sm font-semibold text-white/95">
                  {benefit}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Action CTA Card */}
        <div className="flex flex-col items-center justify-center shrink-0 lg:self-center">
          <button
            onClick={onUpgradeClick}
            className="px-8 py-3.5 bg-white text-[#004896] hover:text-[#0F5FBF] font-sans font-bold text-base rounded-xl shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 w-full lg:w-auto text-center"
          >
            Upgrade Now
          </button>
          <span className="text-[11px] font-sans font-semibold text-white/80 mt-2 text-center">
            Starting at $19.99/month
          </span>
        </div>
      </div>
    </div>
  );
};

export default PremiumBanner;
