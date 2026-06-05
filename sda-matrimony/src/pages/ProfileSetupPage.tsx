import { db, auth } from "../firebase";
import { collection, addDoc, doc, updateDoc, setDoc } from "firebase/firestore";

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  Heart, Calendar, Compass, ShieldCheck,
  MapPin, Award, Check, ChevronRight, ChevronLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { profileModerationService } from "../services/profileModerationService";

export const ProfileSetupPage: React.FC = () => {
  const { registration, updateRegistration, addProfile } = useApp();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [error, setError] = useState('');

  // Step 1 - Basic State
  const [dateOfBirth, setDateOfBirth] = useState(registration.dateOfBirth || '');
  const [denomination, setDenomination] = useState(registration.denomination || 'General Conference SDA');
  const [division, setDivision] = useState(registration.division || 'North American Division');
  const [subcaste, setSubcaste] = useState(registration.subcaste || '');
  const [motherTongue, setMotherTongue] = useState(registration.motherTongue || 'English');

  // Step 2 - Religious State
  const [marryFrom, setMarryFrom] = useState(registration.marryFrom || 'Other Divisions Also');
  const [religiousValues, setReligiousValues] = useState(registration.religiousValues || 'Moderate / Balanced');
  const [favoriteBibleVerse, setFavoriteBibleVerse] = useState(registration.favoriteBibleVerse || '');
  const [aboutMe, setAboutMe] = useState(registration.aboutMe || '');
  const [partnerPreference, setPartnerPreference] = useState(registration.partnerPreference || '');

  // Step 3 - Personal & Lifestyle State
  const [maritalStatus, setMaritalStatus] = useState(registration.maritalStatus || 'Unmarried');
  const [height, setHeight] = useState(registration.height || "5' 6\" (168 cm)");
  const [physicalStatus, setPhysicalStatus] = useState(registration.physicalStatus || 'Normal');
  const [familyStatus, setFamilyStatus] = useState(registration.familyStatus || 'Upper Middle');
  const [familyType, setFamilyType] = useState(registration.familyType || 'Nuclear');
  const [vegNonVeg, setVegNonVeg] = useState(registration.vegNonVeg || 'Veg');
  const [drinks, setDrinks] = useState(registration.drinks || 'No');
  const [smoking, setSmoking] = useState(registration.smoking || 'No');
  const [hobbies, setHobbies] = useState(registration.hobbies || '');
  const [interestsField, setInterestsField] = useState(registration.interests || '');

  // Step 4 - Professional & Education State
  const [highestEducation, setHighestEducation] = useState(registration.highestEducation || 'Bachelors Degree');
  const [schoolName, setSchoolName] = useState(registration.schoolName || '');
  const [collegeName, setCollegeName] = useState(registration.collegeName || '');
  const [employedIn, setEmployedIn] = useState(registration.employedIn || 'Private');
  const [occupation, setOccupation] = useState(registration.occupation || 'Software Engineer');
  const [annualIncome, setAnnualIncome] = useState(registration.annualIncome || '7 to 15 Lakhs');
  const [workLocation, setWorkLocation] = useState(registration.workLocation || '');

  // Additional Faith, Family, Health & Partner Preferences State
  const [baptizedSdaMember, setBaptizedSdaMember] = useState(registration.baptizedSdaMember || 'Yes');
  const [yearsAsSdaMember, setYearsAsSdaMember] = useState(registration.yearsAsSdaMember || '');
  const [faithLevel, setFaithLevel] = useState(registration.faithLevel || 'Strong SDA Believer');
  const [hasChildren, setHasChildren] = useState(registration.hasChildren || 'No');
  const [childrenCount, setChildrenCount] = useState(registration.childrenCount || '');
  const [bloodGroup, setBloodGroup] = useState(registration.bloodGroup || 'O+');
  const [prefMinAge, setPrefMinAge] = useState(registration.prefMinAge || '20');
  const [prefMaxAge, setPrefMaxAge] = useState(registration.prefMaxAge || '35');
  const [prefMinHeight, setPrefMinHeight] = useState(registration.prefMinHeight || '');
  const [prefMaxHeight, setPrefMaxHeight] = useState(registration.prefMaxHeight || '');
  const [acceptableMaritalStatus, setAcceptableMaritalStatus] = useState<string[]>(() => {
    if (Array.isArray(registration.acceptableMaritalStatus)) return registration.acceptableMaritalStatus;
    if (typeof registration.acceptableMaritalStatus === 'string') return (registration.acceptableMaritalStatus as string).split(', ');
    return ['Never Married'];
  });
  const [childrenPreference, setChildrenPreference] = useState(registration.childrenPreference || 'Open');
  const [partnerEducationPreference, setPartnerEducationPreference] = useState(registration.partnerEducationPreference || 'Any');
  const [partnerFaithLevel, setPartnerFaithLevel] = useState(registration.partnerFaithLevel || 'Must be SDA');


  // Step 6 - Medical Details
  const [weight, setWeight] = useState(registration.weight || '');
  const [overallHealth, setOverallHealth] = useState(registration.overallHealth || 'Good');
  const [anyChronicIllness, setAnyChronicIllness] = useState(registration.anyChronicIllness || 'No');
  const [chronicIllnessDetails, setChronicIllnessDetails] = useState(registration.chronicIllnessDetails || '');
  const [onLongTermMedication, setOnLongTermMedication] = useState(registration.onLongTermMedication || 'No');
  const [medicationDetails, setMedicationDetails] = useState(registration.medicationDetails || '');
  const [exerciseHabits, setExerciseHabits] = useState(registration.exerciseHabits || 'Few times a week');

  const denominationsList = [
    'General Conference SDA',
    'SDA Reform Movement',
    'Seventh-day Adventist Church (Traditional)',
    'Other Adventist branches'
  ];

  const divisionsList = [
    'North American Division',
    'Southern Asia-Pacific Division',
    'Inter-American Division',
    'Euro-Asia Division',
    'Southern Africa-Indian Ocean Division',
    'Trans-European Division'
  ];

  const motherTonguesList = [
    'English', 'Spanish', 'Tamil', 'Russian', 'Tagalog', 'French', 'Hindi', 'Other'
  ];

  const religiousValuesList = [
    'Very Conservative / Orthodox',
    'Moderate / Balanced',
    'Liberal / Modern',
    'Active Church Leadership'
  ];

  const heightsList = [
    "4' 11\" (150 cm)", "5' 1\" (155 cm)", "5' 3\" (160 cm)", "5' 5\" (165 cm)", 
    "5' 7\" (170 cm)", "5' 9\" (175 cm)", "5' 11\" (180 cm)", "6' 1\" (185 cm)", "6' 3\" (190 cm)"
  ];

  const handleNext =async () => {
    setError('');

    // Field audits by Step
    if (step === 1 && (!dateOfBirth || !denomination || !division || !motherTongue)) {
      setError('Please fill in all basic registration details.');
      return;
    }
    if (step === 4 && !workLocation.trim()) {
      setError('Please specify your current Work Location / City.');
      return;
    }
    if (step === 5 && acceptableMaritalStatus.length === 0) {
      setError('Please select at least one acceptable marital status for your partner.');
      return;
    }

    if (step < 6) {
      setStep(step + 1);
    } else {
      handleFinalSubmission();
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const handleFinalSubmission = async () => {
  setError('');

  // Photo was uploaded during registration — retrieve from localStorage
  const photoURL = localStorage.getItem('sda_profileImage') || '';

  const completeMetadata = {
    dateOfBirth,
    denomination,
    division,
    subcaste,
    motherTongue,
    marryFrom,
    religiousValues,
    maritalStatus,
    height,
    physicalStatus,
    familyStatus,
    familyType,
    highestEducation,
    employedIn,
    occupation,
    annualIncome,
    workLocation,
    vegNonVeg,
    drinks,
    smoking,
    schoolName,
    collegeName,
    hobbies,
    interests: interestsField,
    favoriteBibleVerse,
    aboutMe,
    partnerPreference,
    baptizedSdaMember,
    yearsAsSdaMember,
    faithLevel,
    hasChildren,
    childrenCount,
    bloodGroup,
    prefMinAge,
    prefMaxAge,
    prefMinHeight,
    prefMaxHeight,
    acceptableMaritalStatus,
    childrenPreference,
    partnerEducationPreference,
    partnerFaithLevel,
    weight,
    overallHealth,
    anyChronicIllness,
    chronicIllnessDetails,
    onLongTermMedication,
    medicationDetails,
    exerciseHabits,
  };

  updateRegistration(completeMetadata);

  try {
    if (!auth.currentUser) {
      setError("User session not found.");
      return;
    }
    const uid = auth.currentUser.uid;

    // 1. Create proper values (VERY IMPORTANT)
    const fullName = registration.fullName || 'Anonymous User';

    const age = calculateAge(dateOfBirth);

    const gender = registration.gender || (
      registration.profileFor === 'Son' || registration.profileFor === 'Brother'
        ? 'Male'
        : 'Female'
    );

    const education = highestEducation;
    const location = workLocation;

    // 2. SAVE TO FIRESTORE
    await setDoc(doc(db, "profiles", uid), {
      fullName,
      age,
      gender,
      education,
      location,
      denomination,
      division,
      maritalStatus,
      occupation,
      status: 'pending',
      createdAt: new Date(),
      image: photoURL,
      vegNonVeg,
      drinks,
      smoking,
      schoolName,
      collegeName,
      hobbies,
      interests: interestsField,
      favoriteBibleVerse,
      aboutMe,
      partnerPreference,
      baptizedSdaMember,
      yearsAsSdaMember,
      faithLevel,
      hasChildren,
      childrenCount,
      bloodGroup,
      prefMinAge,
      prefMaxAge,
      prefMinHeight,
      prefMaxHeight,
      acceptableMaritalStatus,
      childrenPreference,
      partnerEducationPreference,
      partnerFaithLevel,
      weight,
      overallHealth,
      anyChronicIllness,
      chronicIllnessDetails,
      onLongTermMedication,
      medicationDetails,
      exerciseHabits,
    });

    // 3. ADD TO LOCAL CONTEXT
    const customId = auth.currentUser?.uid || 'sda-custom-' + Date.now();

    addProfile({
      id: customId,
      fullName,
      gender: gender as 'Male' | 'Female',
      age,
      dateOfBirth,
      denomination,
      division,
      subcaste: subcaste || 'None',
      motherTongue,
      maritalStatus: maritalStatus as any,
      height,
      physicalStatus: physicalStatus as any,
      familyStatus: familyStatus as any,
      familyType: familyType as any,
      highestEducation,
      employedIn,
      occupation,
      annualIncome,
      workLocation,
      religiousValues,
      image: photoURL || (
        gender === 'Male'
          ? 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400'
          : 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=400'
      ),
      bio: aboutMe || `Dedicated professional active in ${denomination}. Seeking a lifelong Christian covenant.`,
      verified: true,
      vegNonVeg,
      drinks,
      smoking,
      schoolName,
      collegeName,
      hobbies,
      interests: interestsField,
      favoriteBibleVerse,
      aboutMe,
      partnerPreference,
      baptizedSdaMember,
      yearsAsSdaMember,
      faithLevel,
      hasChildren,
      childrenCount,
      bloodGroup,
      prefMinAge,
      prefMaxAge,
      prefMinHeight,
      prefMaxHeight,
      acceptableMaritalStatus,
      childrenPreference,
      partnerEducationPreference,
      partnerFaithLevel,
      weight,
      overallHealth,
      anyChronicIllness,
      chronicIllnessDetails,
      onLongTermMedication,
      medicationDetails,
      exerciseHabits,
    });

    // Mark profile as completed in user document
      if (auth.currentUser) {
        await updateDoc(doc(db, 'users', auth.currentUser.uid), {
          profileCompleted: true,
          gender: gender,
          age: age,
          dob: dateOfBirth,
          location: location,
          denomination: denomination,
          status: 'pending',
        });

        // 4. Run full automated moderation check with biography and denomination
        await profileModerationService.runModeration({
          uid: auth.currentUser.uid,
          fullName: registration.fullName,
          email: registration.email,
          profileImageUrl: photoURL,
          aboutMe,
          denomination,
          division,
          partnerPreference,
          interests: interestsField,
          hobbies,
          workLocation,
          highestEducation,
          maritalStatus,
          dateOfBirth
        });
      }

    localStorage.setItem("isLoggedIn", "true");
    navigate('/dashboard');

  } catch (err) {
    console.error(err);
    setError("Failed to save profile. Try again.");
  }
};
  const calculateAge = (dobString: string) => {
    if (!dobString) return 25;
    const today = new Date();
    const birthDate = new Date(dobString);
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age || 25;
  };

  const stepsHeader = [
    { num: 1, label: 'Basic' },
    { num: 2, label: 'Religious' },
    { num: 3, label: 'Personal' },
    { num: 4, label: 'Professional' },
    { num: 5, label: 'Partner' },
    { num: 6, label: 'Medical' },
  ];

  return (
    <div className="min-h-[calc(100vh-80px)] bg-transparent py-12 px-6 flex items-center justify-center font-sans relative z-10">
      <div className="w-full max-w-3xl glass-card rounded-[36px] overflow-hidden shadow-2xl relative">
        

        {/* Wizard Progression Progress Track */}
        <div className="bg-slate-50/70 border-b border-slate-100 px-6 md:px-12 py-6">
          <div className="flex justify-between items-center">
            {stepsHeader.map((s, idx) => (
              <React.Fragment key={s.num}>
                <div className="flex items-center gap-2 group">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                    step === s.num
                      ? 'bg-sda-blue text-white shadow-md ring-4 ring-sda-blue/15'
                      : step > s.num
                      ? 'bg-emerald-500 text-white'
                      : 'bg-slate-200 text-slate-500'
                  }`}>
                    {step > s.num ? <Check className="w-4 h-4 stroke-[3]" /> : s.num}
                  </div>
                  <span className={`text-xs font-bold font-sans ${step === s.num ? 'text-slate-800' : 'text-slate-400'}`}>
                    {s.label}
                  </span>
                </div>
                {idx < stepsHeader.length - 1 && (
                  <div className={`flex-1 h-0.5 mx-2 transition-colors ${step > s.num ? 'bg-emerald-400' : 'bg-slate-200'}`} />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Wizard Form Space */}
        <div className="p-6 md:p-12">
          
          <div className="mb-8">
            <h1 className="font-serif text-2xl font-bold text-slate-900 leading-tight">
              {step === 1 && "Confirm Basic Faith & Origin Info"}
              {step === 2 && "Let's Define Religious Values"}
              {step === 3 && "Complete Personal/Family Profile"}
              {step === 4 && "Tell us about Higher Education & Work"}
              {step === 5 && "Your Partner Preferences"}
              {step === 6 && "Health & Medical Details"}
            </h1>
            <p className="text-xs md:text-sm text-slate-500 mt-1 font-sans">
              *All information will be utilized strictly for Seventh-day Adventist matrimonial profiling.
            </p>
          </div>

          {error && (
            <div className="bg-red-50 text-red-600 border border-red-100 text-xs py-3 px-4 rounded-xl mb-6 font-semibold">
              ⚠ {error}
            </div>
          )}

          <div className="min-h-[280px]">
            {/* Step 1 Content: Basic Details */}
            {step === 1 && (
              <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Date of Birth
                    </label>
                    <div className="relative flex items-center">
                      <span className="absolute left-4 text-slate-400">
                        <Calendar className="w-4.5 h-4.5" />
                      </span>
                      <input
                        type="date"
                        value={dateOfBirth}
                        onChange={(e) => setDateOfBirth(e.target.value)}
                        required
                        className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 pl-11 pr-5 text-sm transition-all focus:outline-none placeholder-slate-400"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Denomination / Association
                    </label>
                    <select
                      value={denomination}
                      onChange={(e) => setDenomination(e.target.value)}
                      className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 px-4 text-sm transition-all focus:outline-none"
                    >
                      {denominationsList.map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Church Division Representing
                    </label>
                    <select
                      value={division}
                      onChange={(e) => setDivision(e.target.value)}
                      className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 px-4 text-sm transition-all focus:outline-none"
                    >
                      {divisionsList.map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Mother Tongue (Native Language)
                    </label>
                    <select
                      value={motherTongue}
                      onChange={(e) => setMotherTongue(e.target.value)}
                      className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 px-4 text-sm transition-all focus:outline-none"
                    >
                      {motherTonguesList.map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2 col-span-1 md:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Sub-denomination / Regional Focus (Optional)
                    </label>
                    <input
                      type="text"
                      value={subcaste}
                      onChange={(e) => setSubcaste(e.target.value)}
                      placeholder="e.g. Traditional, Layman, or write None"
                      className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 px-5 text-sm transition-all focus:outline-none placeholder-slate-400"
                    />
                  </div>

                </div>
              </motion.div>
            )}

            {/* Step 2 Content: Religious Values */}
            {step === 2 && (
              <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="space-y-8">
                
                <div className="space-y-3">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Willingness to Match and Marry from
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <button
                      type="button"
                      onClick={() => setMarryFrom('Same Division')}
                      className={`p-5 rounded-2xl border text-left flex items-start gap-4 transition-all ${
                        marryFrom === 'Same Division'
                          ? 'border-sda-blue bg-sda-blue/[0.03] ring-2 ring-sda-blue/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                        marryFrom === 'Same Division' ? 'border-sda-blue bg-sda-blue text-white' : 'border-slate-300'
                      }`}>
                        {marryFrom === 'Same Division' && <span className="w-1.5 h-1.5 bg-white rounded-full"></span>}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-800">Same Church Division Only</p>
                        <p className="text-[11px] text-slate-500 mt-1 font-sans">Strictly search for matches in your localized geographic sector</p>
                      </div>
                    </button>
                    
                    <button
                      type="button"
                      onClick={() => setMarryFrom('Other Divisions Also')}
                      className={`p-5 rounded-2xl border text-left flex items-start gap-4 transition-all ${
                        marryFrom === 'Other Divisions Also'
                          ? 'border-sda-blue bg-sda-blue/[0.03] ring-2 ring-sda-blue/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                        marryFrom === 'Other Divisions Also' ? 'border-sda-blue bg-sda-blue text-white' : 'border-slate-300'
                      }`}>
                        {marryFrom === 'Other Divisions Also' && <span className="w-1.5 h-1.5 bg-white rounded-full"></span>}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-800">Any Country / Division Globally</p>
                        <p className="text-[11px] text-slate-500 mt-1 font-sans">Open to relocation or communicating with global Seventh-day Adventists</p>
                      </div>
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    How do you classify your Religious Values?
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {religiousValuesList.map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setReligiousValues(val)}
                        className={`p-4 rounded-xl text-xs font-semibold border text-left transition-all ${
                          religiousValues === val
                            ? 'bg-sda-purple/5 border-sda-purple text-sda-purple'
                            : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                        }`}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Baptized SDA Member */}
                <div className="space-y-3">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Baptized SDA Member?
                  </label>
                  <div className="flex gap-3">
                    {['Yes', 'No', 'In Process'].map(opt => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setBaptizedSdaMember(opt)}
                        className={`flex-1 py-3 rounded-xl text-xs font-extrabold border transition-all ${
                          baptizedSdaMember === opt
                            ? 'bg-sda-blue border-sda-blue text-white shadow'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Years as SDA Member */}
                {(baptizedSdaMember === 'Yes' || baptizedSdaMember === 'In Process') && (
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Years as SDA Member
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={yearsAsSdaMember}
                      onChange={(e) => setYearsAsSdaMember(e.target.value)}
                      placeholder="e.g. 5"
                      className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 px-5 text-sm transition-all focus:outline-none placeholder-slate-400"
                    />
                  </div>
                )}

                {/* Faith Level */}
                <div className="space-y-3">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Your Faith Level
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {['Strong SDA Believer', 'Moderate Believer', 'Growing in Faith', 'Cultural / Family SDA'].map(opt => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setFaithLevel(opt)}
                        className={`p-3 rounded-xl text-xs font-semibold border text-left transition-all ${
                          faithLevel === opt
                            ? 'bg-sda-purple/5 border-sda-purple text-sda-purple'
                            : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Favorite Bible Verse
                  </label>
                  <input
                    type="text"
                    value={favoriteBibleVerse}
                    onChange={(e) => setFavoriteBibleVerse(e.target.value)}
                    placeholder="e.g. Philippians 4:13"
                    className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 px-5 text-sm transition-all focus:outline-none placeholder-slate-400"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    About Me
                  </label>
                  <textarea
                    rows={3}
                    value={aboutMe}
                    onChange={(e) => setAboutMe(e.target.value)}
                    placeholder="Describe your spiritual journey, personality, hobbies, and values..."
                    className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3 px-4 text-sm transition-all focus:outline-none placeholder-slate-400 resize-none"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Partner Preference
                  </label>
                  <textarea
                    rows={3}
                    value={partnerPreference}
                    onChange={(e) => setPartnerPreference(e.target.value)}
                    placeholder="Describe your ideal partner's character, faith dedication, and traits..."
                    className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3 px-4 text-sm transition-all focus:outline-none placeholder-slate-400 resize-none"
                  />
                </div>

              </motion.div>
            )}

            {/* Step 3 Content: Personal Details */}
            {step === 3 && (
              <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Marital Status
                    </label>
                    <select
                      value={maritalStatus}
                      onChange={(e) => setMaritalStatus(e.target.value)}
                      className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 px-4 text-sm focus:outline-none"
                    >
                      <option value="Unmarried">Unmarried / Single</option>
                      <option value="Widow">Widowed</option>
                      <option value="Divorced">Divorced</option>
                      <option value="Separated">Separated</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Exact Height
                    </label>
                    <select
                      value={height}
                      onChange={(e) => setHeight(e.target.value)}
                      className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 px-4 text-sm focus:outline-none"
                    >
                      {heightsList.map(h => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Physical Status
                    </label>
                    <select
                      value={physicalStatus}
                      onChange={(e) => setPhysicalStatus(e.target.value)}
                      className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 px-4 text-sm focus:outline-none"
                    >
                      <option value="Normal">Normal</option>
                      <option value="Physically Challenged">Physically Challenged</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Family Economic Status
                    </label>
                    <select
                      value={familyStatus}
                      onChange={(e) => setFamilyStatus(e.target.value)}
                      className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 px-4 text-sm focus:outline-none"
                    >
                      <option value="Middle">Middle Class</option>
                      <option value="Upper Middle">Upper Middle Class</option>
                      <option value="Rich">Wealthy / Affluent</option>
                    </select>
                  </div>

                  <div className="space-y-2 col-span-1 md:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Family Values/Type
                    </label>
                    <div className="flex gap-4">
                      <button
                        type="button"
                        onClick={() => setFamilyType('Nuclear')}
                        className={`flex-1 p-3 rounded-xl text-center text-xs font-extrabold border transition-all ${
                          familyType === 'Nuclear'
                            ? 'bg-sda-blue border-sda-blue text-white shadow'
                            : 'bg-white border-slate-200 text-slate-700'
                        }`}
                      >
                        Nuclear Family Setup
                      </button>
                      <button
                        type="button"
                        onClick={() => setFamilyType('Joint')}
                        className={`flex-1 p-3 rounded-xl text-center text-xs font-extrabold border transition-all ${
                          familyType === 'Joint'
                            ? 'bg-sda-blue border-sda-blue text-white shadow'
                            : 'bg-white border-slate-200 text-slate-700'
                        }`}
                      >
                        Joint Family Setup
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Diet Preference
                    </label>
                    <select
                      value={vegNonVeg}
                      onChange={(e) => setVegNonVeg(e.target.value)}
                      className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 px-4 text-sm focus:outline-none"
                    >
                      <option value="Veg">Vegetarian / Vegan</option>
                      <option value="Non-Veg">Non-Vegetarian</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Drinks Status
                    </label>
                    <select
                      value={drinks}
                      onChange={(e) => setDrinks(e.target.value)}
                      className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 px-4 text-sm focus:outline-none"
                    >
                      <option value="No">No</option>
                      <option value="Occasionally">Occasionally</option>
                      <option value="Yes">Yes</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Smoking Status
                    </label>
                    <select
                      value={smoking}
                      onChange={(e) => setSmoking(e.target.value)}
                      className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 px-4 text-sm focus:outline-none"
                    >
                      <option value="No">No</option>
                      <option value="Yes">Yes</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Hobbies
                    </label>
                    <input
                      type="text"
                      value={hobbies}
                      onChange={(e) => setHobbies(e.target.value)}
                      placeholder="e.g. Hiking, Reading, Music"
                      className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 px-5 text-sm transition-all focus:outline-none placeholder-slate-400"
                    />
                  </div>

                  <div className="space-y-2 col-span-1 md:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Personal Interests
                    </label>
                    <input
                      type="text"
                      value={interestsField}
                      onChange={(e) => setInterestsField(e.target.value)}
                      placeholder="e.g. Pathfinders, Plant-based Cooking, Mission Trips"
                      className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 px-5 text-sm transition-all focus:outline-none placeholder-slate-400"
                    />
                  </div>

                </div>
              </motion.div>
            )}

            {/* Step 5 Content: Partner Preferences */}
            {step === 5 && (
              <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                  {/* Preferred Age Range */}
                  <div className="space-y-2 col-span-1 md:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Preferred Age Range
                    </label>
                    <div className="flex items-center gap-3">
                      <input
                        type="number"
                        min="18" max="80"
                        value={prefMinAge}
                        onChange={(e) => setPrefMinAge(e.target.value)}
                        placeholder="Min age"
                        className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 px-4 text-sm focus:outline-none placeholder-slate-400"
                      />
                      <span className="text-slate-400 font-bold shrink-0">to</span>
                      <input
                        type="number"
                        min="18" max="80"
                        value={prefMaxAge}
                        onChange={(e) => setPrefMaxAge(e.target.value)}
                        placeholder="Max age"
                        className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 px-4 text-sm focus:outline-none placeholder-slate-400"
                      />
                    </div>
                  </div>

                  {/* Preferred Height Range */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Preferred Min Height
                    </label>
                    <select
                      value={prefMinHeight}
                      onChange={(e) => setPrefMinHeight(e.target.value)}
                      className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 px-4 text-sm focus:outline-none"
                    >
                      <option value="">Any</option>
                      {heightsList.map(h => <option key={h} value={h}>{h}</option>)}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Preferred Max Height
                    </label>
                    <select
                      value={prefMaxHeight}
                      onChange={(e) => setPrefMaxHeight(e.target.value)}
                      className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 px-4 text-sm focus:outline-none"
                    >
                      <option value="">Any</option>
                      {heightsList.map(h => <option key={h} value={h}>{h}</option>)}
                    </select>
                  </div>

                  {/* Acceptable Marital Status */}
                  <div className="space-y-3 col-span-1 md:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Acceptable Marital Status (select all that apply)
                    </label>
                    <div className="flex gap-3 flex-wrap">
                      {['Never Married', 'Divorced', 'Widowed'].map(opt => {
                        const selected = acceptableMaritalStatus.includes(opt);
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              setAcceptableMaritalStatus(prev =>
                                selected ? prev.filter(v => v !== opt) : [...prev, opt]
                              )
                            }
                            className={`px-4 py-2.5 rounded-xl text-xs font-semibold border transition-all ${
                              selected
                                ? 'bg-sda-blue border-sda-blue text-white shadow'
                                : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Children Preference */}
                  <div className="space-y-3 col-span-1 md:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Children Preference
                    </label>
                    <div className="flex gap-3">
                      {['Want kids', "Don't want", 'Open'].map(opt => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setChildrenPreference(opt)}
                          className={`flex-1 py-3 rounded-xl text-xs font-extrabold border transition-all ${
                            childrenPreference === opt
                              ? 'bg-sda-blue border-sda-blue text-white shadow'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Do you have children? */}
                  <div className="space-y-3 col-span-1 md:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Do You Have Children Currently?
                    </label>
                    <div className="flex gap-3">
                      {['Yes', 'No'].map(opt => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setHasChildren(opt)}
                          className={`flex-1 py-3 rounded-xl text-xs font-extrabold border transition-all ${
                            hasChildren === opt
                              ? 'bg-sda-blue border-sda-blue text-white shadow'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Partner's Education Preference */}
                  <div className="space-y-2 col-span-1 md:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Partner's Education Preference
                    </label>
                    <select
                      value={partnerEducationPreference}
                      onChange={(e) => setPartnerEducationPreference(e.target.value)}
                      className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 px-4 text-sm focus:outline-none"
                    >
                      <option value="Any">Any Education Level</option>
                      <option value="Doctorate in Theology">Doctorate / PhD</option>
                      <option value="Masters Degree">Masters Degree</option>
                      <option value="Bachelors Degree">Bachelors Degree</option>
                      <option value="Associate / Diploma">Associate Degree / Diploma</option>
                    </select>
                  </div>

                  {/* Partner's Faith Level */}
                  <div className="space-y-3 col-span-1 md:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Partner's Faith Level Requirement
                    </label>
                    <div className="flex gap-3 flex-wrap">
                      {['Must be SDA', 'Preferred SDA', 'Open'].map(opt => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setPartnerFaithLevel(opt)}
                          className={`flex-1 py-3 rounded-xl text-xs font-extrabold border transition-all ${
                            partnerFaithLevel === opt
                              ? 'bg-sda-purple border-sda-purple text-white shadow'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>

                </div>
              </motion.div>
            )}

            {/* Step 6 Content: Medical Details */}
            {step === 6 && (
              <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                  {/* Blood Group */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Blood Group
                    </label>
                    <select
                      value={bloodGroup}
                      onChange={e => setBloodGroup(e.target.value)}
                      className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 px-4 text-sm focus:outline-none"
                    >
                      {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-', 'Unknown'].map(g => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>

                  {/* Weight */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Weight (kg)
                    </label>
                    <input
                      type="number"
                      min="30" max="200"
                      value={weight}
                      onChange={e => setWeight(e.target.value)}
                      placeholder="e.g. 65"
                      className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 px-5 text-sm transition-all focus:outline-none placeholder-slate-400"
                    />
                  </div>

                  {/* Overall Health */}
                  <div className="space-y-3 col-span-1 md:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Overall Health Status
                    </label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {['Excellent', 'Good', 'Fair', 'Prefer not to say'].map(opt => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setOverallHealth(opt)}
                          className={`py-3 px-3 rounded-xl text-xs font-semibold border text-center transition-all ${
                            overallHealth === opt
                              ? 'bg-sda-blue border-sda-blue text-white shadow'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Exercise Habits */}
                  <div className="space-y-3 col-span-1 md:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Exercise / Fitness Habits
                    </label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {['Daily', 'Few times a week', 'Occasionally', 'Rarely'].map(opt => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setExerciseHabits(opt)}
                          className={`py-3 px-3 rounded-xl text-xs font-semibold border text-center transition-all ${
                            exerciseHabits === opt
                              ? 'bg-sda-blue border-sda-blue text-white shadow'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Any Chronic Illness */}
                  <div className="space-y-3 col-span-1 md:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Do you have any chronic illness or long-term health condition?
                    </label>
                    <div className="flex gap-3">
                      {['Yes', 'No', 'Prefer not to say'].map(opt => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setAnyChronicIllness(opt)}
                          className={`flex-1 py-3 rounded-xl text-xs font-extrabold border transition-all ${
                            anyChronicIllness === opt
                              ? 'bg-sda-blue border-sda-blue text-white shadow'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    {anyChronicIllness === 'Yes' && (
                      <input
                        type="text"
                        value={chronicIllnessDetails}
                        onChange={e => setChronicIllnessDetails(e.target.value)}
                        placeholder="e.g. Diabetes, Hypertension, Thyroid..."
                        className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 px-5 text-sm transition-all focus:outline-none placeholder-slate-400"
                      />
                    )}
                  </div>

                  {/* On Long-term Medication */}
                  <div className="space-y-3 col-span-1 md:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Are you currently on any long-term medication?
                    </label>
                    <div className="flex gap-3">
                      {['Yes', 'No', 'Prefer not to say'].map(opt => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setOnLongTermMedication(opt)}
                          className={`flex-1 py-3 rounded-xl text-xs font-extrabold border transition-all ${
                            onLongTermMedication === opt
                              ? 'bg-sda-blue border-sda-blue text-white shadow'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    {onLongTermMedication === 'Yes' && (
                      <input
                        type="text"
                        value={medicationDetails}
                        onChange={e => setMedicationDetails(e.target.value)}
                        placeholder="e.g. Blood pressure medicine, Insulin..."
                        className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 px-5 text-sm transition-all focus:outline-none placeholder-slate-400"
                      />
                    )}
                  </div>

                  {/* Privacy note */}
                  <div className="col-span-1 md:col-span-2 bg-sda-blue/[0.04] border border-sda-blue/10 rounded-2xl px-4 py-3.5 flex items-start gap-3">
                    <ShieldCheck className="w-4 h-4 text-sda-blue shrink-0 mt-0.5" />
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Your medical information is strictly private and only shared with your consent. It helps potential partners make informed, respectful decisions.
                    </p>
                  </div>

                </div>
              </motion.div>
            )}

            {/* Step 4 Content: Professional Details */}
            {step === 4 && (
              <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Highest Education Tier
                    </label>
                    <select
                      value={highestEducation}
                      onChange={(e) => setHighestEducation(e.target.value)}
                      className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 px-4 text-sm focus:outline-none"
                    >
                      <option value="Doctorate in Theology">Doctorate / PhD</option>
                      <option value="Masters Degree">Masters Degree</option>
                      <option value="Bachelors Degree">Bachelors Degree</option>
                      <option value="Associate / Diploma">Associate Degree / Diploma</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      School Name
                    </label>
                    <input
                      type="text"
                      value={schoolName}
                      onChange={(e) => setSchoolName(e.target.value)}
                      placeholder="e.g. Andrews Academy"
                      className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 px-5 text-sm transition-all focus:outline-none placeholder-slate-400"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      College Name
                    </label>
                    <input
                      type="text"
                      value={collegeName}
                      onChange={(e) => setCollegeName(e.target.value)}
                      placeholder="e.g. Loma Linda University"
                      className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 px-5 text-sm transition-all focus:outline-none placeholder-slate-400"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Employment Division
                    </label>
                    <select
                      value={employedIn}
                      onChange={(e) => setEmployedIn(e.target.value)}
                      className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 px-4 text-sm focus:outline-none"
                    >
                      <option value="Private">Private Corporate Sector</option>
                      <option value="Government">Government / Public Enterprise</option>
                      <option value="SDA Institution">SDA Church Organization</option>
                      <option value="Self Employed">Self Employed / Private Business</option>
                      <option value="Student">Intern / Student</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Designation / Occupation
                    </label>
                    <input
                      type="text"
                      value={occupation}
                      onChange={(e) => setOccupation(e.target.value)}
                      placeholder="e.g. Dietitian, Pastor, Web Dev"
                      className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 px-5 text-sm focus:outline-none"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Annual Salary Income
                    </label>
                    <select
                      value={annualIncome}
                      onChange={(e) => setAnnualIncome(e.target.value)}
                      className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 px-4 text-sm focus:outline-none"
                    >
                      <option value="Under 3 Lakhs">Under 3 Lakhs</option>
                      <option value="3 to 7 Lakhs">3 to 7 Lakhs</option>
                      <option value="7 to 15 Lakhs">7 to 15 Lakhs</option>
                      <option value="15 to 30 Lakhs">15 to 30 Lakhs</option>
                      <option value="30 Lakhs +">30 Lakhs +</option>
                    </select>
                  </div>

                  <div className="space-y-2 col-span-1 md:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-sda-purple" /> Active Work Location (City, Country)
                    </label>
                    <input
                      type="text"
                      value={workLocation}
                      onChange={(e) => setWorkLocation(e.target.value)}
                      placeholder="e.g. Berrien Springs, Michigan"
                      required
                      className="w-full bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 px-5 text-sm transition-all focus:outline-none placeholder-slate-400"
                    />
                  </div>

                </div>
              </motion.div>
            )}
          </div>

          {/* Lower Action Buttons */}
          <div className="flex gap-4 items-center justify-between mt-12 pt-6 border-t border-white/25">
            <button
              onClick={handleBack}
              disabled={step === 1}
              className={`flex items-center gap-1 py-3 px-6 rounded-xl font-bold text-sm border transition-all ${
                step === 1
                  ? 'border-white/10 text-slate-400 bg-white/10 cursor-not-allowed'
                  : 'border-white/20 text-slate-700 hover:bg-white/45 bg-white/30 backdrop-blur-sm shadow-sm'
              }`}
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back</span>
            </button>

            <button
              onClick={handleNext}
              className="flex items-center gap-1.5 accent-gradient-bg hover:opacity-95 text-white font-bold py-3 px-8 rounded-xl shadow-lg hover:shadow-xl transition-all"
            >
              <span>{step === 6 ? 'Complete & Match' : 'Next Step'}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

        </div>
      </div>
    </div>
  );
};
