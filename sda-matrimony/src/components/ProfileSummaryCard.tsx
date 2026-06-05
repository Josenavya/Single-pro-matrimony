import React, { useState, useRef } from "react";
import { useApp } from "../context/AppContext";
import { Camera, Loader2, Star } from "lucide-react";
import { doc, setDoc } from "firebase/firestore";
import { auth, db } from "../firebase";
import { syncUserMatches } from "../utils/profileSync";
import { checkProfilePhotoGender } from "../utils/genderDetector";

interface ProfileSummaryCardProps {
  onUpgradeClick?: () => void;
  completionPercentage?: number;
}

const compressImage = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const MAX = 300;
      let { width, height } = img;
      if (width > height) { if (width  > MAX) { height = Math.round(height * MAX / width);  width  = MAX; } }
      else                 { if (height > MAX) { width  = Math.round(width  * MAX / height); height = MAX; } }
      const canvas = document.createElement("canvas");
      canvas.width = width; canvas.height = height;
      canvas.getContext("2d")!.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.75));
    };
    img.onerror = reject;
    img.src = url;
  });

export const ProfileSummaryCard: React.FC<ProfileSummaryCardProps> = ({
  onUpgradeClick,
  completionPercentage = 60,
}) => {
  const { currentUser, setCurrentUser } = useApp();

  const [photo, setPhoto] = useState<string>(() =>
    localStorage.getItem("sda_profileImage") ||
    currentUser?.image ||
    currentUser?.photoURL ||
    ""
  );
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);

    try {
      const compressed = await compressImage(file);

      // Verify profile photo matches selected gender
      const userGender = currentUser?.gender;
      if (userGender === 'Male' || userGender === 'Female') {
        const genderCheck = await checkProfilePhotoGender(compressed, userGender as 'Male' | 'Female');
        if (!genderCheck.valid) {
          alert(genderCheck.message);
          setUploading(false);
          return;
        }
      }

      setPhoto(compressed);
      localStorage.setItem("sda_profileImage", compressed);
      if (currentUser) setCurrentUser({ ...currentUser, image: compressed });

      const uid = auth.currentUser?.uid;
      if (uid) {
        await setDoc(doc(db, "users", uid), { photoURL: compressed, updatedAt: new Date().toISOString() }, { merge: true });
        await setDoc(doc(db, "profiles", uid), { image: compressed, photoURL: compressed, updatedAt: new Date().toISOString() }, { merge: true });
        await syncUserMatches(uid, { photo: compressed });
      }
      alert('Profile photo updated successfully!');
    } catch {
      /* silently keep preview */
    } finally {
      setUploading(false);
    }
  };

  const displayName = currentUser?.fullName || "Member";
  const displayEmail = currentUser?.email || "";
  const initials = displayName[0]?.toUpperCase() || "M";
  const isPremium = currentUser?.isPremium || localStorage.getItem("sda_isPremium") === "true" || currentUser?.membershipType === "Premium Plus";

  return (
    <div className="flex flex-col items-center glass-card p-6 rounded-[24px] w-full">

      {/* Avatar with upload button */}
      <div className="relative group cursor-pointer" onClick={() => inputRef.current?.click()}>
        <div className="w-24 h-24 rounded-full p-[3px] bg-gradient-to-br from-sda-blue to-sda-purple">
          {photo ? (
            <img
              src={photo}
              alt={displayName}
              className="w-full h-full object-cover rounded-full border-2 border-white"
            />
          ) : (
            <div className="w-full h-full rounded-full border-2 border-white bg-gradient-to-br from-sda-blue/20 to-sda-purple/20 flex items-center justify-center text-sda-blue font-bold text-2xl">
              {initials}
            </div>
          )}
        </div>

        {/* Camera overlay */}
        <div className="absolute inset-0 rounded-full bg-slate-900/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          {uploading
            ? <Loader2 className="w-6 h-6 text-white animate-spin" />
            : <Camera className="w-6 h-6 text-white" />
          }
        </div>

        {/* Active status dot */}
        <span className="absolute bottom-1 right-2 w-4 h-4 bg-emerald-500 border-2 border-white rounded-full" />

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={handlePhotoChange}
        />
      </div>

      {uploading && (
        <p className="text-[10px] text-sda-blue font-semibold mt-1 animate-pulse">Saving photo...</p>
      )}

      {/* User info */}
      <div className="text-center mt-3">
        <h3 className="font-sans font-bold text-lg text-sda-blue tracking-tight leading-snug">
          {displayName}
        </h3>
        <p className="text-xs font-sans text-slate-500 font-medium mt-0.5 truncate max-w-[180px]">
          {displayEmail}
        </p>
      </div>

      {/* Completion bar */}
      <div className="w-full mt-4">
        <div className="flex justify-between items-center text-[11px] font-sans font-semibold text-slate-600 mb-1.5">
          <span>Profile Completion</span>
          <span className="text-sda-blue">{completionPercentage}%</span>
        </div>
        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
          <div
            className="bg-gradient-to-r from-sda-blue to-sda-purple h-full rounded-full transition-all duration-500"
            style={{ width: `${completionPercentage}%` }}
          />
        </div>
      </div>

      {/* Upgrade CTA / Premium Badge */}
      {isPremium ? (
        <div className="w-full mt-5 py-2.5 px-4 rounded-full font-sans font-bold text-[11px] text-center bg-gradient-to-r from-amber-500 to-amber-600 text-white shadow-md flex items-center justify-center gap-1.5">
          <Star className="w-3.5 h-3.5 fill-white text-white shrink-0" />
          <span>PREMIUM MEMBER</span>
        </div>
      ) : (
        <button
          onClick={onUpgradeClick}
          className="w-full mt-5 py-2.5 px-4 rounded-full font-sans font-bold text-xs text-white bg-gradient-to-r from-sda-blue to-sda-purple hover:opacity-95 active:scale-[0.98] transition-all duration-200 shadow-md hover:shadow-lg"
        >
          Upgrade Membership
        </button>
      )}
    </div>
  );
};

export default ProfileSummaryCard;
