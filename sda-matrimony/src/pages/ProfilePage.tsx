import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  Camera, Save, User, ShieldCheck, Heart, BookOpen, Briefcase,
  CheckCircle, Loader2, Activity, Baby, Droplets, Church, Utensils, GraduationCap, AlertTriangle
} from 'lucide-react';
import { doc, setDoc, getDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { syncUserMatches } from '../utils/profileSync';
import { checkProfilePhotoGender } from '../utils/genderDetector';

const compressImage = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const MAX = 400;
      let { width, height } = img;
      if (width > height) { if (width > MAX) { height = Math.round(height * MAX / width); width = MAX; } }
      else { if (height > MAX) { width = Math.round(width * MAX / height); height = MAX; } }
      const canvas = document.createElement('canvas');
      canvas.width = width; canvas.height = height;
      canvas.getContext('2d')!.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.80));
    };
    img.onerror = reject;
    img.src = url;
  });

const calculateAge = (dob: string) => {
  if (!dob) return 25;
  const today = new Date();
  const birth = new Date(dob);
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age || 25;
};

const denominationsList = [
  'General Conference SDA', 'SDA Reform Movement',
  'Seventh-day Adventist Church (Traditional)', 'Other Adventist branches'
];
const divisionsList = [
  'North American Division', 'Southern Asia-Pacific Division', 'Inter-American Division',
  'Euro-Asia Division', 'Southern Africa-Indian Ocean Division', 'Trans-European Division'
];
const motherTonguesList = ['English', 'Spanish', 'Tamil', 'Russian', 'Tagalog', 'French', 'Hindi', 'Other'];
const religiousValuesList = ['Very Conservative / Orthodox', 'Moderate / Balanced', 'Liberal / Modern', 'Active Church Leadership'];
const heightsList = [
  "4' 11\" (150 cm)", "5' 0\" (152 cm)", "5' 1\" (155 cm)", "5' 2\" (157 cm)", "5' 3\" (160 cm)",
  "5' 4\" (162 cm)", "5' 5\" (165 cm)", "5' 6\" (168 cm)", "5' 7\" (170 cm)", "5' 8\" (172 cm)",
  "5' 9\" (175 cm)", "5' 10\" (177 cm)", "5' 11\" (180 cm)", "6' 0\" (182 cm)", "6' 1\" (185 cm)",
  "6' 2\" (188 cm)", "6' 3\" (190 cm)"
];
const incomeLevels = ['Below 1 Lakh', '1 to 3 Lakhs', '3 to 7 Lakhs', '7 to 15 Lakhs', '15 to 30 Lakhs', '30 Lakhs +'];

// Generic select field component for clean UI
const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="space-y-1">
    <label className="block font-bold text-slate-500 uppercase text-[10px] tracking-widest">{label}</label>
    {children}
  </div>
);

const inputCls = "w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs focus:outline-none focus:ring-1 focus:ring-sda-blue transition-shadow";
const selectCls = "w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs focus:outline-none focus:ring-1 focus:ring-sda-blue transition-shadow";

export const ProfilePage: React.FC = () => {
  const { currentUser, setCurrentUser, registration, updateRegistration } = useApp();

  const [loading, setLoading] = useState(true);
  const [photo, setPhoto] = useState<string>('');
  const [photoUploading, setPhotoUploading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [saving, setSaving] = useState(false);
  const [profileStatus, setProfileStatus] = useState('approved');
  const [warningReason, setWarningReason] = useState<string | null>(null);
  const [warningDismissed, setWarningDismissed] = useState(false);
  const warningDismissKey = currentUser?.uid ? `sda_warningDismissed_${currentUser.uid}` : null;

  useEffect(() => {
    if (!warningDismissKey) {
      setWarningDismissed(false);
      return;
    }

    if (!warningReason || profileStatus !== 'warned') {
      localStorage.removeItem(warningDismissKey);
      setWarningDismissed(false);
      return;
    }

    const storedReason = localStorage.getItem(warningDismissKey);
    setWarningDismissed(storedReason === warningReason);
  }, [warningDismissKey, warningReason, profileStatus]);

  const handleWarningAcknowledge = () => {
    setWarningDismissed(true);
    if (currentUser?.uid && warningReason) {
      localStorage.setItem(warningDismissKey, warningReason);
    }
  };

  // ── Section 1: Basic & Contact ──
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('');

  // ── Section 2: Religious & Cultural ──
  const [denomination, setDenomination] = useState('General Conference SDA');
  const [division, setDivision] = useState('North American Division');
  const [subcaste, setSubcaste] = useState('');
  const [motherTongue, setMotherTongue] = useState('English');
  const [marryFrom, setMarryFrom] = useState('Other Divisions Also');
  const [religiousValues, setReligiousValues] = useState('Moderate / Balanced');
  const [favoriteBibleVerse, setFavoriteBibleVerse] = useState('');

  // ── Section 3: Personal & Lifestyle ──
  const [maritalStatus, setMaritalStatus] = useState('Unmarried');
  const [height, setHeight] = useState("5' 6\" (168 cm)");
  const [physicalStatus, setPhysicalStatus] = useState('Normal');
  const [familyStatus, setFamilyStatus] = useState('Upper Middle');
  const [familyType, setFamilyType] = useState('Nuclear');
  const [vegNonVeg, setVegNonVeg] = useState('Veg');
  const [drinks, setDrinks] = useState('No');
  const [smoking, setSmoking] = useState('No');
  const [hobbies, setHobbies] = useState('');
  const [interestsField, setInterestsField] = useState('');

  // ── Section 4: Professional & Education ──
  const [highestEducation, setHighestEducation] = useState('Bachelors Degree');
  const [schoolName, setSchoolName] = useState('');
  const [collegeName, setCollegeName] = useState('');
  const [employedIn, setEmployedIn] = useState('Private');
  const [occupation, setOccupation] = useState('');
  const [annualIncome, setAnnualIncome] = useState('7 to 15 Lakhs');
  const [workLocation, setWorkLocation] = useState('');

  // ── Section 5: Faith & Family Details ──
  const [baptizedSdaMember, setBaptizedSdaMember] = useState('Yes');
  const [yearsAsSdaMember, setYearsAsSdaMember] = useState('');
  const [faithLevel, setFaithLevel] = useState('Strong SDA Believer');
  const [hasChildren, setHasChildren] = useState('No');
  const [childrenCount, setChildrenCount] = useState('');
  const [bloodGroup, setBloodGroup] = useState('O+');

  // ── Section 6: Partner Preferences ──
  const [prefMinAge, setPrefMinAge] = useState('20');
  const [prefMaxAge, setPrefMaxAge] = useState('35');
  const [prefMinHeight, setPrefMinHeight] = useState('');
  const [prefMaxHeight, setPrefMaxHeight] = useState('');
  const [acceptableMaritalStatus, setAcceptableMaritalStatus] = useState<string[]>(['Never Married']);
  const [childrenPreference, setChildrenPreference] = useState('Open');
  const [partnerEducationPreference, setPartnerEducationPreference] = useState('Any');
  const [partnerFaithLevel, setPartnerFaithLevel] = useState('Must be SDA');

  // ── Section 7: Health ──
  const [weight, setWeight] = useState('');
  const [overallHealth, setOverallHealth] = useState('Good');
  const [anyChronicIllness, setAnyChronicIllness] = useState('No');
  const [chronicIllnessDetails, setChronicIllnessDetails] = useState('');
  const [onLongTermMedication, setOnLongTermMedication] = useState('No');
  const [medicationDetails, setMedicationDetails] = useState('');
  const [exerciseHabits, setExerciseHabits] = useState('Few times a week');

  // ── Section 8: About & Partner ──
  const [aboutMe, setAboutMe] = useState('');
  const [partnerPreference, setPartnerPreference] = useState('');

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchAndFillProfile = async (targetUid?: string) => {
    const uid = targetUid || auth.currentUser?.uid || currentUser?.uid;
    if (!uid) return;

    try {
      const profileSnap = await getDoc(doc(db, 'profiles', uid));
      const userSnap = await getDoc(doc(db, 'users', uid));
      const pd = profileSnap.exists() ? profileSnap.data() : {};
      const ud = userSnap.exists() ? userSnap.data() : {};

      // Merge: profile takes priority, user as fallback, then registration context
      const d = { ...registration, ...ud, ...pd } as any;

      setFullName(d.fullName || registration.fullName || currentUser?.fullName || '');
      setEmail(d.email || registration.email || currentUser?.email || '');
      setMobile(d.mobile || registration.mobile || '');
      setDateOfBirth(d.dateOfBirth || d.dob || registration.dateOfBirth || '');
      setGender(d.gender || registration.gender || currentUser?.gender || '');
      setPhoto(d.image || d.photoURL || localStorage.getItem('sda_profileImage') || currentUser?.image || '');

      setDenomination(d.denomination || registration.denomination || 'General Conference SDA');
      setDivision(d.division || registration.division || 'North American Division');
      setSubcaste(d.subcaste || registration.subcaste || '');
      setMotherTongue(d.motherTongue || registration.motherTongue || 'English');
      setMarryFrom(d.marryFrom || registration.marryFrom || 'Other Divisions Also');
      setReligiousValues(d.religiousValues || registration.religiousValues || 'Moderate / Balanced');
      setFavoriteBibleVerse(d.favoriteBibleVerse || registration.favoriteBibleVerse || '');

      setMaritalStatus(d.maritalStatus || registration.maritalStatus || 'Unmarried');
      setHeight(d.height || registration.height || "5' 6\" (168 cm)");
      setPhysicalStatus(d.physicalStatus || registration.physicalStatus || 'Normal');
      setFamilyStatus(d.familyStatus || registration.familyStatus || 'Upper Middle');
      setFamilyType(d.familyType || registration.familyType || 'Nuclear');
      setVegNonVeg(d.vegNonVeg || registration.vegNonVeg || 'Veg');
      setDrinks(d.drinks || registration.drinks || 'No');
      setSmoking(d.smoking || registration.smoking || 'No');
      setHobbies(d.hobbies || registration.hobbies || '');
      setInterestsField(d.interests || registration.interests || '');

      setHighestEducation(d.highestEducation || d.education || registration.highestEducation || 'Bachelors Degree');
      setSchoolName(d.schoolName || registration.schoolName || '');
      setCollegeName(d.collegeName || registration.collegeName || '');
      setEmployedIn(d.employedIn || registration.employedIn || 'Private');
      setOccupation(d.occupation || registration.occupation || '');
      setAnnualIncome(d.annualIncome || registration.annualIncome || '7 to 15 Lakhs');
      setWorkLocation(d.workLocation || d.location || registration.workLocation || '');

      setBaptizedSdaMember(d.baptizedSdaMember || registration.baptizedSdaMember || 'Yes');
      setYearsAsSdaMember(String(d.yearsAsSdaMember || registration.yearsAsSdaMember || ''));
      setFaithLevel(d.faithLevel || registration.faithLevel || 'Strong SDA Believer');
      setHasChildren(d.hasChildren || registration.hasChildren || 'No');
      setChildrenCount(String(d.childrenCount || registration.childrenCount || ''));
      setBloodGroup(d.bloodGroup || registration.bloodGroup || 'O+');

      setPrefMinAge(String(d.prefMinAge || registration.prefMinAge || '20'));
      setPrefMaxAge(String(d.prefMaxAge || registration.prefMaxAge || '35'));
      setPrefMinHeight(d.prefMinHeight || registration.prefMinHeight || '');
      setPrefMaxHeight(d.prefMaxHeight || registration.prefMaxHeight || '');
      const ams = d.acceptableMaritalStatus || registration.acceptableMaritalStatus;
      setAcceptableMaritalStatus(Array.isArray(ams) ? ams : (typeof ams === 'string' && ams ? ams.split(', ') : ['Never Married']));
      setChildrenPreference(d.childrenPreference || registration.childrenPreference || 'Open');
      setPartnerEducationPreference(d.partnerEducationPreference || registration.partnerEducationPreference || 'Any');
      setPartnerFaithLevel(d.partnerFaithLevel || registration.partnerFaithLevel || 'Must be SDA');

      setWeight(String(d.weight || registration.weight || ''));
      setOverallHealth(d.overallHealth || registration.overallHealth || 'Good');
      setAnyChronicIllness(d.anyChronicIllness || registration.anyChronicIllness || 'No');
      setChronicIllnessDetails(d.chronicIllnessDetails || registration.chronicIllnessDetails || '');
      setOnLongTermMedication(d.onLongTermMedication || registration.onLongTermMedication || 'No');
      setMedicationDetails(d.medicationDetails || registration.medicationDetails || '');
      setExerciseHabits(d.exerciseHabits || registration.exerciseHabits || 'Few times a week');

      setAboutMe(d.aboutMe || registration.aboutMe || '');
      setPartnerPreference(d.partnerPreference || registration.partnerPreference || '');
      setProfileStatus(d.status || 'approved');
      setWarningReason(d.warningReason || null);
      
      console.log('Updated profile data fetched:', d);
    } catch (err) {
      console.error('Failed to load profile:', err);
    }
  };

  // Load profile data from Firestore on mount
  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true);
      await fetchAndFillProfile();
      setLoading(false);
    };
    loadProfile();
  }, [currentUser?.uid]);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    // 1. Verify Authentication
    const activeUser = auth.currentUser;
    if (!activeUser) {
      showToast('Session expired. Please log in again to update your photo.', 'error');
      return;
    }
    const uid = activeUser.uid;

    setPhotoUploading(true);
    try {
      const compressed = await compressImage(file);

      // 2. Verify profile photo matches selected gender
      if (gender === 'Male' || gender === 'Female') {
        const genderCheck = await checkProfilePhotoGender(compressed, gender as 'Male' | 'Female');
        if (!genderCheck.valid) {
          showToast(genderCheck.message, 'error');
          setPhotoUploading(false);
          return;
        }
      }

      console.log('Uploading photo for UID:', uid);
      
      // 3. Update Firestore Collections
      const timestamp = new Date().toISOString();
      
      // Update users collection
      try {
        await setDoc(doc(db, 'users', uid), { 
          photoURL: compressed, 
          updatedAt: timestamp 
        }, { merge: true });
      } catch (err: any) {
        console.warn('Failed to update photoURL in users collection:', err.message);
      }

      // Update profiles collection
      await setDoc(doc(db, 'profiles', uid), { 
        image: compressed, 
        photoURL: compressed, 
        updatedAt: timestamp 
      }, { merge: true });

      // 4. Update UI State & Cache
      setPhoto(compressed);
      localStorage.setItem('sda_profileImage', compressed);
      
      if (currentUser) {
        setCurrentUser({ ...currentUser, image: compressed });
      }

      // 5. Sync matches
      await syncUserMatches(uid, { photo: compressed });

      showToast('Profile photo updated successfully!', 'success');
    } catch (error: any) {
      console.error('Photo update failed:', error);
      showToast('Unable to update photo. Please try again.', 'error');
    } finally {
      setPhotoUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      // 1. Verify Authentication
      const activeUser = auth.currentUser;
      if (!activeUser) {
        throw new Error('No authenticated user session found. Please log in again.');
      }
      const uid = activeUser.uid;
      const profilePath = `profiles/${uid}`;
      const userPath = `users/${uid}`;
      
      console.log('Trace: Starting save flow');
      console.log('Trace: Authenticated UID:', uid);
      console.log('Trace: Target profile path:', profilePath);

      // 2. Verify profile photo matches selected gender
      if (photo && (gender === 'Male' || gender === 'Female')) {
        const genderCheck = await checkProfilePhotoGender(photo, gender as 'Male' | 'Female');
        if (!genderCheck.valid) {
          showToast(genderCheck.message, 'error');
          setSaving(false);
          return;
        }
      }

      const age = calculateAge(dateOfBirth);

      // 3. Prepare Payload (Strictly excluding restricted/admin fields)
      const rawPayload: Record<string, any> = {
        fullName, mobile, gender,
        dateOfBirth, age,
        denomination, division, subcaste, motherTongue, marryFrom,
        religiousValues, favoriteBibleVerse,
        maritalStatus, height, physicalStatus, familyStatus, familyType,
        vegNonVeg, drinks, smoking, hobbies, interests: interestsField,
        highestEducation, schoolName, collegeName, employedIn, occupation, annualIncome, workLocation,
        baptizedSdaMember, yearsAsSdaMember, faithLevel, hasChildren, childrenCount, bloodGroup,
        prefMinAge, prefMaxAge, prefMinHeight, prefMaxHeight,
        acceptableMaritalStatus, childrenPreference, partnerEducationPreference, partnerFaithLevel,
        weight, overallHealth, anyChronicIllness, chronicIllnessDetails,
        onLongTermMedication, medicationDetails, exerciseHabits,
        aboutMe, partnerPreference,
        image: photo,
        updatedAt: new Date().toISOString(),
      };

      // Remove undefined fields (do NOT use null as it can break Firestore rule type checks)
      const profilePayload = Object.fromEntries(
        Object.entries(rawPayload).filter(([_, v]) => v !== undefined && v !== null)
      );

      console.log('Trace: Profile update payload:', profilePayload);

      // 4. Save to profiles/{uid}
      try {
        await setDoc(doc(db, 'profiles', uid), profilePayload, { merge: true });
        console.log('Success: Profiles collection updated');
      } catch (err: any) {
        console.error('Firestore Update Failed (profiles)', err.code, err.message, profilePayload);
        throw err; // Re-throw to be caught by the outer catch
      }

      // 5. Save to users/{uid} (subset of fields)
      const userPayloadRaw = {
        fullName, mobile, gender, age,
        dateOfBirth, denomination, division,
        occupation, workLocation,
        photoURL: photo,
        updatedAt: new Date().toISOString(),
      };
      
      const userPayload = Object.fromEntries(
        Object.entries(userPayloadRaw).filter(([_, v]) => v !== undefined && v !== null)
      );

      console.log('Trace: User update payload:', userPayload);

      try {
        await updateDoc(doc(db, 'users', uid), userPayload);
        console.log('Success: Users collection updated');
      } catch (userErr: any) {
        // Log secondary failure but don't stop the flow (users doc often has stricter rules)
        console.warn('Warning: Users collection update failed (non-critical):', userErr.code, userErr.message);
      }

      // 6. Sync cached data in matches
      await syncUserMatches(uid, { fullName, photo, denomination });

      // 7. Post-save verification
      const profileSnap = await getDoc(doc(db, 'profiles', uid));
      if (profileSnap.exists()) {
        console.log('Verification: Data presence confirmed in Firestore after save');
        
        await fetchAndFillProfile(uid);
        
        updateRegistration({
          ...profilePayload,
          interests: interestsField,
        });

        if (currentUser) {
          setCurrentUser({ ...currentUser, fullName, image: photo, gender });
        }

        showToast('Profile updated successfully.', 'success');
      } else {
        throw new Error('Data verification failed. Record not found after confirm.');
      }

    } catch (err: any) {
      console.error('Final Save Trace: Profile update failed reaching conclusion', err);
      
      if (err.code === 'permission-denied') {
        console.error('CRITICAL ERROR: Permission Denied. This usually happens if the payload includes fields that are restricted by Firestore Security Rules, or if the UID mismatch.');
      }
      
      showToast('Unable to save profile changes. Please try again later.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-10 h-10 text-sda-blue animate-spin" />
          <p className="text-sm text-slate-500 font-semibold">Loading your profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-transparent min-h-screen font-sans py-10 px-4 md:px-10 max-w-5xl mx-auto relative z-10">
      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 ${toast.type === 'error' ? 'bg-rose-600' : 'bg-[#004896]'} text-white py-3 px-5 rounded-xl shadow-2xl border border-white/10 animate-in fade-in slide-in-from-bottom-2 duration-200`}>
          {toast.type === 'error' ? (
            <AlertTriangle className="w-5 h-5 text-rose-200 shrink-0" />
          ) : (
            <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />
          )}
          <span className="text-xs font-bold">{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div className="mb-10 text-center md:text-left">
        <span className="text-xs font-extrabold text-sda-purple uppercase tracking-widest bg-sda-purple/5 px-3 py-1 rounded-full">
          Member Control Panel
        </span>
        <h1 className="font-serif text-3xl md:text-4xl text-slate-900 font-extrabold mt-2">
          Edit My <span className="accent-gradient-text italic font-normal">Profile</span>
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          All changes are saved directly to the database.
        </p>
      </div>

      {/* Warning Status Banner */}
      {profileStatus === 'warned' && !warningDismissed && (
        <div className="bg-amber-50 border border-amber-200 p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 shadow-sm relative z-10">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-amber-500 shrink-0 mt-0.5 animate-bounce" />
            <div className="text-left">
              <p className="text-sm font-extrabold text-amber-900">Profile Warning Notice</p>
              <p className="text-xs text-amber-700 mt-0.5">
                An administrator has issued a warning to your profile. Please review the reason below and comply with community guidelines to prevent account suspension.
              </p>
              {warningReason && (
                <div className="mt-2 bg-amber-100/50 border border-amber-200/50 p-3 rounded-xl text-xs font-semibold text-amber-800 italic">
                  "Reason: {warningReason}"
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={handleWarningAcknowledge}
            className="shrink-0 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition shadow-sm cursor-pointer"
          >
            Acknowledge & Dismiss
          </button>
        </div>
      )}

      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left: Photo Card */}
        <div className="lg:col-span-4 glass-card rounded-[32px] p-6 text-center space-y-5 shadow-xl border border-white/40 sticky top-4">
          <div className="relative w-40 h-40 mx-auto">
            <div className="w-40 h-40 rounded-full overflow-hidden border-4 border-white shadow-lg">
              {photo
                ? <img src={photo} alt="Profile" className="w-full h-full object-cover" />
                : <div className="w-full h-full bg-slate-100 flex items-center justify-center"><User className="w-16 h-16 text-slate-300" /></div>
              }
            </div>
            <label className="absolute bottom-1 right-1 w-10 h-10 bg-gradient-to-br from-sda-blue to-sda-purple rounded-full flex items-center justify-center cursor-pointer shadow-lg hover:scale-110 transition-transform">
              {photoUploading ? <Loader2 className="w-5 h-5 text-white animate-spin" /> : <Camera className="w-5 h-5 text-white" />}
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoChange} className="hidden" disabled={photoUploading} />
            </label>
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-lg flex items-center justify-center gap-1.5">
              <span>{fullName || 'Your Name'}</span>
              <ShieldCheck className="w-5 h-5 text-sda-blue" />
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">{email}</p>
            <p className="inline-block mt-2 text-[9px] bg-sda-purple/5 text-sda-purple font-extrabold px-3 py-1 rounded-full uppercase tracking-wider">{denomination}</p>
          </div>
          <div className="border-t border-slate-100 pt-4 text-left space-y-2 text-xs text-slate-600">
            {[['Gender', gender], ['Division', division], ['Status', maritalStatus], ['Height', height], ['Occupation', occupation], ['Location', workLocation]].map(([k, v]) => v ? (
              <p key={k} className="flex justify-between gap-2">
                <span className="font-bold text-slate-400 text-[10px] uppercase shrink-0">{k}:</span>
                <span className="font-semibold text-slate-800 truncate text-right">{v}</span>
              </p>
            ) : null)}
          </div>
          <label className="bg-gradient-to-r from-sda-blue to-sda-purple text-white font-bold py-2.5 px-6 rounded-xl text-xs shadow-md inline-flex items-center gap-2 cursor-pointer w-full justify-center hover:opacity-90 transition-opacity">
            <Camera className="w-4 h-4" />
            <span>Change Photo</span>
            <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
          </label>
        </div>

        {/* Right: All Edit Fields */}
        <div className="lg:col-span-8 space-y-6">

          {/* Card 1: Basic & Contact */}
          <div className="glass-card rounded-[32px] p-8 border border-white/40 shadow-xl space-y-5">
            <h3 className="font-serif text-lg font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <User className="w-5 h-5 text-sda-purple" /><span>Basic &amp; Contact Details</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Field label="Full Name">
                <input type="text" value={fullName} onChange={e => setFullName(e.target.value)} className={inputCls} required />
              </Field>
              <Field label="Email Address">
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} className={inputCls} />
              </Field>
              <Field label="Contact Number">
                <input type="tel" value={mobile} onChange={e => setMobile(e.target.value)} className={inputCls} placeholder="e.g. +91 98765 43210" />
              </Field>
              <Field label="Date of Birth">
                <input type="date" value={dateOfBirth} onChange={e => setDateOfBirth(e.target.value)} className={inputCls} />
              </Field>
              <Field label="Gender">
                <select value={gender} onChange={e => setGender(e.target.value)} className={selectCls}>
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </Field>
              <Field label="Marital Status">
                <select value={maritalStatus} onChange={e => setMaritalStatus(e.target.value)} className={selectCls}>
                  {['Unmarried', 'Widow', 'Divorced', 'Separated'].map(s => <option key={s}>{s}</option>)}
                </select>
              </Field>
            </div>
          </div>

          {/* Card 2: Religious & Cultural */}
          <div className="glass-card rounded-[32px] p-8 border border-white/40 shadow-xl space-y-5">
            <h3 className="font-serif text-lg font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <Church className="w-5 h-5 text-sda-blue" /><span>Religious &amp; Cultural Background</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Field label="Denomination">
                <select value={denomination} onChange={e => setDenomination(e.target.value)} className={selectCls}>
                  {denominationsList.map(d => <option key={d}>{d}</option>)}
                </select>
              </Field>
              <Field label="Church Division">
                <select value={division} onChange={e => setDivision(e.target.value)} className={selectCls}>
                  {divisionsList.map(d => <option key={d}>{d}</option>)}
                </select>
              </Field>
              <Field label="Mother Tongue">
                <select value={motherTongue} onChange={e => setMotherTongue(e.target.value)} className={selectCls}>
                  {motherTonguesList.map(l => <option key={l}>{l}</option>)}
                </select>
              </Field>
              <Field label="Subcaste / Community (optional)">
                <input type="text" value={subcaste} onChange={e => setSubcaste(e.target.value)} className={inputCls} placeholder="e.g. SDA Traditional" />
              </Field>
              <Field label="Religious Values">
                <select value={religiousValues} onChange={e => setReligiousValues(e.target.value)} className={selectCls}>
                  {religiousValuesList.map(r => <option key={r}>{r}</option>)}
                </select>
              </Field>
              <Field label="Open to Marry From">
                <select value={marryFrom} onChange={e => setMarryFrom(e.target.value)} className={selectCls}>
                  <option value="Same Division">Same Division Only</option>
                  <option value="Other Divisions Also">Other Divisions Also</option>
                </select>
              </Field>
              <Field label="Favorite Bible Verse">
                <input type="text" value={favoriteBibleVerse} onChange={e => setFavoriteBibleVerse(e.target.value)} className={`${inputCls} md:col-span-2`} placeholder="e.g. Genesis 2:24" />
              </Field>
            </div>
          </div>

          {/* Card 3: Personal & Lifestyle */}
          <div className="glass-card rounded-[32px] p-8 border border-white/40 shadow-xl space-y-5">
            <h3 className="font-serif text-lg font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <Heart className="w-5 h-5 text-red-500 fill-red-500" /><span>Personal &amp; Lifestyle</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Field label="Height">
                <select value={height} onChange={e => setHeight(e.target.value)} className={selectCls}>
                  {heightsList.map(h => <option key={h}>{h}</option>)}
                </select>
              </Field>
              <Field label="Physical Status">
                <select value={physicalStatus} onChange={e => setPhysicalStatus(e.target.value)} className={selectCls}>
                  <option>Normal</option>
                  <option>Physically Challenged</option>
                </select>
              </Field>
              <Field label="Family Status">
                <select value={familyStatus} onChange={e => setFamilyStatus(e.target.value)} className={selectCls}>
                  <option>Middle</option>
                  <option>Upper Middle</option>
                  <option>Rich</option>
                </select>
              </Field>
              <Field label="Family Type">
                <select value={familyType} onChange={e => setFamilyType(e.target.value)} className={selectCls}>
                  <option>Nuclear</option>
                  <option>Joint</option>
                </select>
              </Field>
              <Field label="Dietary Preference">
                <select value={vegNonVeg} onChange={e => setVegNonVeg(e.target.value)} className={selectCls}>
                  <option value="Veg">Vegetarian / Vegan</option>
                  <option value="Non-Veg">Non-Vegetarian</option>
                </select>
              </Field>
              <Field label="Drinks Alcohol?">
                <select value={drinks} onChange={e => setDrinks(e.target.value)} className={selectCls}>
                  <option value="No">No</option>
                  <option value="Occasionally">Occasionally</option>
                  <option value="Yes">Yes</option>
                </select>
              </Field>
              <Field label="Smokes?">
                <select value={smoking} onChange={e => setSmoking(e.target.value)} className={selectCls}>
                  <option value="No">No</option>
                  <option value="Yes">Yes</option>
                </select>
              </Field>
              <Field label="Hobbies">
                <input type="text" value={hobbies} onChange={e => setHobbies(e.target.value)} className={inputCls} placeholder="e.g. Reading, Hiking, Singing" />
              </Field>
              <Field label="Personal Interests (ministry, activities)">
                <input type="text" value={interestsField} onChange={e => setInterestsField(e.target.value)} className={`${inputCls} md:col-span-2`} placeholder="e.g. Pathfinders, Missions, Lay Ministry" />
              </Field>
            </div>
          </div>

          {/* Card 4: Professional & Education */}
          <div className="glass-card rounded-[32px] p-8 border border-white/40 shadow-xl space-y-5">
            <h3 className="font-serif text-lg font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-emerald-600" /><span>Professional &amp; Education</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Field label="Highest Education">
                <select value={highestEducation} onChange={e => setHighestEducation(e.target.value)} className={selectCls}>
                  {['High School', 'Diploma', 'Bachelors Degree', 'Masters Degree', 'Doctorate', 'Professional Degree'].map(e => <option key={e}>{e}</option>)}
                </select>
              </Field>
              <Field label="Employed In">
                <select value={employedIn} onChange={e => setEmployedIn(e.target.value)} className={selectCls}>
                  {['Private', 'Government', 'Self Employed', 'Not Working', 'Retired'].map(e => <option key={e}>{e}</option>)}
                </select>
              </Field>
              <Field label="School Name">
                <input type="text" value={schoolName} onChange={e => setSchoolName(e.target.value)} className={inputCls} placeholder="e.g. Andrews Academy" />
              </Field>
              <Field label="College / University">
                <input type="text" value={collegeName} onChange={e => setCollegeName(e.target.value)} className={inputCls} placeholder="e.g. Andrews University" />
              </Field>
              <Field label="Occupation / Job Title">
                <input type="text" value={occupation} onChange={e => setOccupation(e.target.value)} className={inputCls} placeholder="e.g. Software Engineer" />
              </Field>
              <Field label="Annual Income">
                <select value={annualIncome} onChange={e => setAnnualIncome(e.target.value)} className={selectCls}>
                  {incomeLevels.map(i => <option key={i}>{i}</option>)}
                </select>
              </Field>
              <Field label="Work Location / City">
                <input type="text" value={workLocation} onChange={e => setWorkLocation(e.target.value)} className={`${inputCls} md:col-span-2`} placeholder="e.g. Chennai, India" />
              </Field>
            </div>
          </div>

          {/* Card 5: Faith & Family Details */}
          <div className="glass-card rounded-[32px] p-8 border border-white/40 shadow-xl space-y-5">
            <h3 className="font-serif text-lg font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <Baby className="w-5 h-5 text-amber-500" /><span>Faith &amp; Family Details</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Field label="Baptized SDA Member?">
                <select value={baptizedSdaMember} onChange={e => setBaptizedSdaMember(e.target.value)} className={selectCls}>
                  <option>Yes</option>
                  <option>No</option>
                  <option>In Process</option>
                </select>
              </Field>
              <Field label="Years as SDA Member">
                <input type="number" value={yearsAsSdaMember} onChange={e => setYearsAsSdaMember(e.target.value)} className={inputCls} placeholder="e.g. 10" min="0" />
              </Field>
              <Field label="Faith Level">
                <select value={faithLevel} onChange={e => setFaithLevel(e.target.value)} className={selectCls}>
                  {['Strong SDA Believer', 'Moderate SDA Believer', 'Spiritually Growing', 'Open to Grow'].map(f => <option key={f}>{f}</option>)}
                </select>
              </Field>
              <Field label="Blood Group">
                <select value={bloodGroup} onChange={e => setBloodGroup(e.target.value)} className={selectCls}>
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(b => <option key={b}>{b}</option>)}
                </select>
              </Field>
              <Field label="Have Children?">
                <select value={hasChildren} onChange={e => setHasChildren(e.target.value)} className={selectCls}>
                  <option>No</option>
                  <option>Yes</option>
                </select>
              </Field>
              {hasChildren === 'Yes' && (
                <Field label="Number of Children">
                  <input type="number" value={childrenCount} onChange={e => setChildrenCount(e.target.value)} className={inputCls} min="1" />
                </Field>
              )}
            </div>
          </div>

          {/* Card 6: Partner Preferences */}
          <div className="glass-card rounded-[32px] p-8 border border-white/40 shadow-xl space-y-5">
            <h3 className="font-serif text-lg font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <Droplets className="w-5 h-5 text-pink-500" /><span>Partner Preferences</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Field label="Partner Min Age">
                <input type="number" value={prefMinAge} onChange={e => setPrefMinAge(e.target.value)} className={inputCls} min="18" max="80" />
              </Field>
              <Field label="Partner Max Age">
                <input type="number" value={prefMaxAge} onChange={e => setPrefMaxAge(e.target.value)} className={inputCls} min="18" max="80" />
              </Field>
              <Field label="Partner Min Height">
                <select value={prefMinHeight} onChange={e => setPrefMinHeight(e.target.value)} className={selectCls}>
                  <option value="">Any</option>
                  {heightsList.map(h => <option key={h}>{h}</option>)}
                </select>
              </Field>
              <Field label="Partner Max Height">
                <select value={prefMaxHeight} onChange={e => setPrefMaxHeight(e.target.value)} className={selectCls}>
                  <option value="">Any</option>
                  {heightsList.map(h => <option key={h}>{h}</option>)}
                </select>
              </Field>
              <Field label="Partner Faith Level">
                <select value={partnerFaithLevel} onChange={e => setPartnerFaithLevel(e.target.value)} className={selectCls}>
                  <option>Must be SDA</option>
                  <option>Preferred SDA</option>
                  <option>Open</option>
                </select>
              </Field>
              <Field label="Partner Education">
                <select value={partnerEducationPreference} onChange={e => setPartnerEducationPreference(e.target.value)} className={selectCls}>
                  {['High School', 'Diploma', 'Undergraduate', 'Postgraduate', 'Doctorate', 'Professional Degree', 'Any'].map(e => <option key={e}>{e}</option>)}
                </select>
              </Field>
              <Field label="Children Preference">
                <select value={childrenPreference} onChange={e => setChildrenPreference(e.target.value)} className={selectCls}>
                  <option>Want Kids</option>
                  <option value="Don't Want">Don't Want</option>
                  <option>Open</option>
                </select>
              </Field>
              <Field label="Acceptable Partner Marital Status">
                <div className="flex flex-wrap gap-2 pt-1">
                  {['Never Married', 'Divorced', 'Widowed', 'Separated'].map(s => (
                    <label key={s} className="flex items-center gap-1.5 text-xs cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={acceptableMaritalStatus.includes(s)}
                        onChange={e => setAcceptableMaritalStatus(prev =>
                          e.target.checked ? [...prev, s] : prev.filter(x => x !== s)
                        )}
                        className="accent-sda-blue w-4 h-4"
                      />
                      <span className="text-slate-700">{s}</span>
                    </label>
                  ))}
                </div>
              </Field>
            </div>
          </div>

          {/* Card 7: Health Details */}
          <div className="glass-card rounded-[32px] p-8 border border-white/40 shadow-xl space-y-5">
            <h3 className="font-serif text-lg font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <Activity className="w-5 h-5 text-rose-500" /><span>Health &amp; Medical Details</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Field label="Weight (kg)">
                <input type="text" value={weight} onChange={e => setWeight(e.target.value)} className={inputCls} placeholder="e.g. 65 kg" />
              </Field>
              <Field label="Overall Health">
                <select value={overallHealth} onChange={e => setOverallHealth(e.target.value)} className={selectCls}>
                  {['Excellent', 'Good', 'Fair', 'Poor'].map(h => <option key={h}>{h}</option>)}
                </select>
              </Field>
              <Field label="Any Chronic Illness?">
                <select value={anyChronicIllness} onChange={e => setAnyChronicIllness(e.target.value)} className={selectCls}>
                  <option>No</option>
                  <option>Yes</option>
                </select>
              </Field>
              {anyChronicIllness === 'Yes' && (
                <Field label="Illness Details">
                  <input type="text" value={chronicIllnessDetails} onChange={e => setChronicIllnessDetails(e.target.value)} className={inputCls} placeholder="Describe briefly" />
                </Field>
              )}
              <Field label="On Long-term Medication?">
                <select value={onLongTermMedication} onChange={e => setOnLongTermMedication(e.target.value)} className={selectCls}>
                  <option>No</option>
                  <option>Yes</option>
                </select>
              </Field>
              {onLongTermMedication === 'Yes' && (
                <Field label="Medication Details">
                  <input type="text" value={medicationDetails} onChange={e => setMedicationDetails(e.target.value)} className={inputCls} placeholder="Medication name(s)" />
                </Field>
              )}
              <Field label="Exercise Habits">
                <select value={exerciseHabits} onChange={e => setExerciseHabits(e.target.value)} className={selectCls}>
                  {['Daily', 'Few times a week', 'Occasionally', 'Rarely', 'Never'].map(h => <option key={h}>{h}</option>)}
                </select>
              </Field>
            </div>
          </div>

          {/* Card 8: About Me & Partner */}
          <div className="glass-card rounded-[32px] p-8 border border-white/40 shadow-xl space-y-5">
            <h3 className="font-serif text-lg font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-indigo-500" /><span>About Me &amp; Partner Expectation</span>
            </h3>
            <div className="space-y-4">
              <Field label="About Me">
                <textarea
                  rows={5}
                  value={aboutMe}
                  onChange={e => setAboutMe(e.target.value)}
                  className={`${inputCls} resize-none`}
                  placeholder="Describe your faith path, values, and personality..."
                />
              </Field>
              <Field label="Partner Preference / Expectations">
                <textarea
                  rows={5}
                  value={partnerPreference}
                  onChange={e => setPartnerPreference(e.target.value)}
                  className={`${inputCls} resize-none`}
                  placeholder="Describe what you're looking for in a life partner..."
                />
              </Field>
            </div>
          </div>

          {/* Save Button */}
          <div className="flex justify-end pt-4 pb-8">
            <button
              type="submit"
              disabled={saving}
              className="accent-gradient-bg hover:opacity-95 text-white font-bold py-4 px-10 rounded-2xl shadow-lg hover:shadow-xl hover:scale-[1.01] active:scale-95 transition-all text-sm flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default ProfilePage;
