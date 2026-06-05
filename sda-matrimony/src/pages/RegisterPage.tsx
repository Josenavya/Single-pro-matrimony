import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth } from "../firebase";
import { db } from "../firebase";
import { doc, setDoc } from "firebase/firestore";
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { Heart, User, Mail, Lock, ShieldCheck, ArrowRight, Camera, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import { profileModerationService } from "../services/profileModerationService";
import { checkProfilePhotoGender } from "../utils/genderDetector";
import { isValidPassword } from "../utils/passwordValidator";
import { PasswordValidator } from "../components/PasswordValidator";

const compressImage = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const MAX = 300;
      let { width, height } = img;
      if (width > height) { if (width  > MAX) { height = Math.round(height * MAX / width);  width  = MAX; } }
      else                 { if (height > MAX) { width  = Math.round(width  * MAX / height); height = MAX; } }
      const canvas = document.createElement('canvas');
      canvas.width = width; canvas.height = height;
      canvas.getContext('2d')!.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.75));
    };
    img.onerror = reject;
    img.src = url;
  });

export const RegisterPage: React.FC = () => {
  const { registration, updateRegistration } = useApp();
  const navigate = useNavigate();

  const [profileFor,      setProfileFor]      = useState(registration.profileFor || 'Self');
  const [gender,          setGender]          = useState<'Male' | 'Female' | ''>(() => {
    if (registration.profileFor === 'Son' || registration.profileFor === 'Brother') return 'Male';
    if (registration.profileFor === 'Daughter' || registration.profileFor === 'Sister') return 'Female';
    return '';
  });
  const [fullName,        setFullName]        = useState(registration.fullName || '');
  const [email,           setEmail]           = useState(registration.email || '');
  const [mobile,          setMobile]          = useState(registration.mobile || '');
  const [password,        setPassword]        = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error,           setError]           = useState('');
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);

  // Profile photo
  const [photoFile,     setPhotoFile]     = useState<File | null>(null);
  const [photoPreview,  setPhotoPreview]  = useState('');
  const [photoLoading,  setPhotoLoading]  = useState(false);

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoPreview(URL.createObjectURL(file));
    setPhotoFile(file);
  };

  const handleNext = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!photoFile) {
      setError('Please add your profile photo before continuing.');
      return;
    }

    if (['Self', 'Friend', 'Relative'].includes(profileFor) && !gender) {
      setError('Please specify your gender.');
      return;
    }

    if (!fullName || !email || !mobile || !password || !confirmPassword) {
      setError('Please complete all fields to establish your account.');
      return;
    }

    if (!email.includes('@')) {
      setError('Please provide a valid email address.');
      return;
    }

    if (!isValidPassword(password)) {
      setError('Password does not meet the security requirements.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please verify again.');
      return;
    }

    setPhotoLoading(true);

    try {
      // Compress photo → Base64
      const photoURL = await compressImage(photoFile);

      const finalGender = gender || (profileFor === 'Son' || profileFor === 'Brother' ? 'Male' : 'Female');

      // Verify profile photo matches selected gender
      const genderCheck = await checkProfilePhotoGender(photoURL, finalGender as 'Male' | 'Female');
      if (!genderCheck.valid) {
        setError(genderCheck.message);
        setPhotoLoading(false);
        return;
      }

      // Save state in global AppContext
      updateRegistration({ profileFor, fullName, email, mobile, gender: finalGender });

      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const uid = userCredential.user.uid;

      // Save user to Firestore with photo + pending status
      await setDoc(doc(db, 'users', uid), {
        profileFor,
        fullName,
        email,
        mobile,
        photoURL,
        gender: finalGender,
        status: 'incomplete',
        role: 'user',
        profileCompleted: false,
        createdAt: new Date(),
      });

      // Cache photo locally so it's available right after login
      localStorage.setItem('sda_profileImage', photoURL);

      // 4. Run automated moderation check on the new profile
      await profileModerationService.runModeration({
        uid,
        fullName,
        email,
        mobile,
        profileImageUrl: photoURL,
        profileFor,
        createdAt: new Date().toISOString()
      });

      navigate('/login?registered=1');
    } catch (err: any) {
      if (err?.code === 'auth/email-already-in-use') {
        setError('This email is already registered. Please log in.');
      } else {
        setError('Registration failed. Please try again.');
      }
    } finally {
      setPhotoLoading(false);
    }
  };

  const profileOptions = [
    { value: 'Self', label: 'Myself' },
    { value: 'Son', label: 'Son' },
    { value: 'Daughter', label: 'Daughter' },
    { value: 'Brother', label: 'Brother' },
    { value: 'Sister', label: 'Sister' },
    { value: 'Friend', label: 'Friend' },
    { value: 'Relative', label: 'Relative' },
  ];

  return (
    <div className="min-h-[calc(100vh-80px)] bg-transparent py-12 px-6 flex items-center justify-center font-sans relative z-10">
      <motion.div 
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-2xl glass-card rounded-[36px] p-6 md:p-12 shadow-2xl"
      >
        {/* Progress header */}
        <div className="flex items-center justify-between text-xs text-slate-400 uppercase tracking-widest font-extrabold mb-8 pb-4 border-b border-white/25">
          <span>SDA Matrimony Wizard</span>
          <span className="text-sda-purple font-bold">Step 0 of 4 Completed</span>
        </div>

        {/* Branding header */}
        <div className="text-center md:text-left mb-10">
          <h1 className="font-serif text-3xl font-extrabold text-slate-900 leading-tight">
            Begin Your <span className="accent-gradient-text italic font-normal">Faith Walk</span>
          </h1>
          <p className="text-sm text-slate-500 mt-2">
            Create a free profile to discover and communicate with verified Seventh-day Adventist members globally.
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-100 text-red-600 text-xs px-4 py-3 rounded-xl mb-6 font-semibold">
            ⚠ {error}
          </div>
        )}

        <form onSubmit={handleNext} className="space-y-6">

          {/* ── Profile Photo Upload ── */}
          <div className="flex flex-col items-center gap-3 py-2">
            <label className="cursor-pointer group" htmlFor="reg-photo-input">
              <div className="relative w-28 h-28">
                <div className={`w-28 h-28 rounded-full overflow-hidden border-4 shadow-lg transition-all duration-200 ${
                  photoPreview ? 'border-sda-blue/50' : 'border-slate-200 border-dashed'
                } bg-slate-100`}>
                  {photoPreview ? (
                    <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-sda-blue/5 to-sda-purple/5">
                      <User className="w-9 h-9 text-slate-300" />
                    </div>
                  )}
                </div>
                {/* Camera button */}
                <div className="absolute bottom-0 right-0 w-9 h-9 bg-gradient-to-br from-sda-blue to-sda-purple rounded-full flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
                  {photoLoading
                    ? <Loader2 className="w-4 h-4 text-white animate-spin" />
                    : <Camera className="w-4 h-4 text-white" />
                  }
                </div>
              </div>
            </label>
            <input
              id="reg-photo-input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handlePhotoSelect}
            />
            <div className="text-center">
              <p className={`text-sm font-semibold ${photoPreview ? 'text-sda-blue' : 'text-slate-700'}`}>
                {photoPreview ? 'Photo added ✓ — click to change' : 'Add Your Profile Photo *'}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">JPG, PNG or WebP · Max 5MB · Required</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            {/* Profile Created For dropdown */}
            <div className="space-y-2 col-span-1 md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                This Profile is Created For
              </label>
              <div className="flex flex-wrap gap-2.5">
                {profileOptions.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setProfileFor(opt.value);
                      if (opt.value === 'Son' || opt.value === 'Brother') {
                        setGender('Male');
                      } else if (opt.value === 'Daughter' || opt.value === 'Sister') {
                        setGender('Female');
                      } else {
                        setGender('');
                      }
                    }}
                    className={`px-4 py-2.5 rounded-xl text-xs font-semibold border transition-all ${
                      profileFor === opt.value
                        ? 'bg-sda-blue border-sda-blue text-white shadow-md shadow-sda-blue/20'
                        : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Conditional Gender Selector */}
            {['Self', 'Friend', 'Relative'].includes(profileFor) && (
              <div className="space-y-2 col-span-1 md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Gender
                </label>
                <div className="flex gap-4">
                  <button
                    type="button"
                    onClick={() => setGender('Male')}
                    className={`flex-1 py-3 rounded-xl text-xs font-bold border transition-all ${
                      gender === 'Male'
                        ? 'bg-sda-blue border-sda-blue text-white shadow-md'
                        : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700 font-medium'
                    }`}
                  >
                    Male
                  </button>
                  <button
                    type="button"
                    onClick={() => setGender('Female')}
                    className={`flex-1 py-3 rounded-xl text-xs font-bold border transition-all ${
                      gender === 'Female'
                        ? 'bg-sda-blue border-sda-blue text-white shadow-md'
                        : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700 font-medium'
                    }`}
                  >
                    Female
                  </button>
                </div>
              </div>
            )}

            {/* Full Name field */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Full Name
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-4 text-slate-400">
                  <User className="w-4.5 h-4.5" />
                </span>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Sarah Andrews"
                  required
                  className="w-full bg-slate-50/50 border border-slate-200 hover:border-slate-300 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 pl-11 pr-5 text-sm transition-all focus:outline-none placeholder-slate-400"
                />
              </div>
            </div>

            {/* Email field */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Email Address
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-4 text-slate-400">
                  <Mail className="w-4.5 h-4.5" />
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. sarah@example.com"
                  required
                  className="w-full bg-slate-50/50 border border-slate-200 hover:border-slate-300 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 pl-11 pr-5 text-sm transition-all focus:outline-none placeholder-slate-400"
                />
              </div>
            </div>

            {/* Mobile number field */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Contact Number
              </label>
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="e.g. +1 (555) 123-4567"
                required
                className="w-full bg-slate-50/50 border border-slate-200 hover:border-slate-300 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 px-5 text-sm transition-all focus:outline-none placeholder-slate-400"
              />
            </div>

            {/* Password field */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Choose Password
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-4 text-slate-400">
                  <Lock className="w-4.5 h-4.5" />
                </span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onFocus={() => setIsPasswordFocused(true)}
                  onBlur={() => setIsPasswordFocused(false)}
                  placeholder="At least 8 characters"
                  required
                  className="w-full bg-slate-50/50 border border-slate-200 hover:border-slate-300 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 pl-11 pr-5 text-sm transition-all focus:outline-none placeholder-slate-400"
                />
              </div>
              {(isPasswordFocused || (password.length > 0 && !isValidPassword(password))) && (
                <PasswordValidator password={password} />
              )}
            </div>

            {/* Confirm Password field */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Confirm Password
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-4 text-slate-400">
                  <Lock className="w-4.5 h-4.5" />
                </span>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  required
                  className="w-full bg-slate-50/50 border border-slate-200 hover:border-slate-300 focus:bg-white focus:ring-2 focus:ring-sda-blue/15 focus:border-sda-blue rounded-xl py-3.5 pl-11 pr-5 text-sm transition-all focus:outline-none placeholder-slate-400"
                />
              </div>
            </div>
          </div>

          <div className="bg-white/30 border border-white/20 p-4.5 rounded-2xl flex items-start gap-3 mt-4 text-[11px] text-slate-500 font-sans leading-relaxed backdrop-blur-sm">
            <ShieldCheck className="w-4 h-4 text-sda-blue shrink-0 mt-0.5" />
            <span>
              By continuing, your profile metadata will be protected by standard security. Information related to denomination division values will be stored to align matches.
            </span>
          </div>

          <button
            type="submit"
            disabled={photoLoading || !isValidPassword(password) || password !== confirmPassword}
            className={`w-full font-bold py-4 px-6 rounded-xl shadow-lg transition-all text-center flex items-center justify-center gap-2 ${
              photoLoading || !isValidPassword(password) || password !== confirmPassword
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                : 'accent-gradient-bg hover:opacity-95 text-white hover:shadow-xl hover:scale-[1.01] active:scale-95'
            }`}
          >
            {photoLoading ? (
               <><Loader2 className="w-4 h-4 animate-spin" /> <span>Creating Account...</span></>
            ) : (
              <>
                <span>Continue to Profile Setup</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="text-center mt-8 pt-6 border-t border-white/25">
          <p className="text-xs text-slate-500">
            Already have an account?{' '}
            <Link to="/login" className="text-sda-blue font-bold hover:underline">
              Log In
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
};
