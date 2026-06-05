import React from "react";
import {
  LayoutDashboard,
  LogOut,
  User,
  HeartHandshake,
  BadgeCheck,
  Settings,
  HelpCircle,
  Heart,
  Bookmark,
  MessageSquare,
  Award
} from "lucide-react";
import ProfileSummaryCard from "./ProfileSummaryCard";

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tabId: string) => void;
  onLogout?: () => void;
  onUpgradeClick?: () => void;
  completionPercentage?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  onLogout,
  onUpgradeClick,
  completionPercentage = 60
}) => {
  // Navigation menu items matching both text request and screenshot elements
  const primaryMenuItems = [
    { id: "dashboard", label: "Home", icon: LayoutDashboard },
    { id: "saved", label: "saved profiles", icon: Bookmark },
    { id: "interests", label: "Interests", icon: MessageSquare },
    { id: "premium", label: "Premium Hub", icon: Award },
  ];

  const profileMenuItems = [
    { id: "edit_profile", label: "Edit Profile", icon: User },
    { id: "preferences", label: "Partner Preferences", icon: HeartHandshake },
    { id: "verify_profile", label: "Verify Profile", icon: BadgeCheck },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  const utilityMenuItems = [
    { id: "help", label: "Help & Support", icon: HelpCircle },
  ];

  return (
    <div className="flex flex-col gap-6 w-full max-w-[280px] bg-transparent">
      {/* Profile Card Block in Left Sidebar */}
      <ProfileSummaryCard onUpgradeClick={onUpgradeClick} completionPercentage={completionPercentage} />

      {/* Navigation Sections in Left Sidebar */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] p-4 flex flex-col gap-6">
        
        {/* Primary Functional Matches Menu */}
        <div className="flex flex-col gap-1">
          {primaryMenuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-sans font-medium transition-all duration-200 text-left ${
                  isActive
                    ? "bg-[#D7E2FF] text-[#004896] font-semibold shadow-sm"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? "text-[#004896]" : "text-slate-400"}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <hr className="border-slate-100" />

        {/* Account and Preferences Menu */}
        <div className="flex flex-col gap-1">
          <span className="px-4 text-[11px] font-bold text-slate-400 font-sans uppercase tracking-wider mb-1">
            Account Details
          </span>
          {profileMenuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-sans font-medium transition-all duration-200 text-left ${
                  isActive
                    ? "bg-[#D7E2FF] text-[#004896] font-semibold"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? "text-[#004896]" : "text-slate-400"}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <hr className="border-slate-100" />

        {/* Utility & Logout */}
        <div className="flex flex-col gap-1">
          {utilityMenuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-sans font-medium transition-all duration-200 text-left ${
                  isActive
                    ? "bg-[#D7E2FF] text-[#004896] font-semibold"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? "text-[#004896]" : "text-slate-400"}`} />
                <span>{item.label}</span>
              </button>
            );
          })}

          <button
            onClick={onLogout}
            className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-sans font-medium text-rose-600 hover:bg-rose-50 transition-all duration-200 text-left w-full mt-1"
          >
            <LogOut className="w-4 h-4 text-rose-400" />
            <span>Logout</span>
          </button>
        </div>

      </div>
    </div>
  );
};

export default Sidebar;
