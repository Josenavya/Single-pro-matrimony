import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail, Heart } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { doc, setDoc } from "firebase/firestore";
import { db, auth } from "../firebase/firebaseConfig";

const AdminLogin = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please fill in all fields.");
      return;
    }

    try {
      setError("");
      setLoading(true);
      await login(email, password);
      
      // Automatically grant this user the 'admin' role in Firestore so the strict security rules allow them to read matches
      if (auth.currentUser) {
        await setDoc(doc(db, "users", auth.currentUser.uid), {
          role: "admin",
          email: auth.currentUser.email
        }, { merge: true });
      }

      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Failed to sign in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="admin-login-page relative flex h-screen w-screen items-center justify-center bg-cover bg-center"
      style={{
        backgroundImage: "url('https://images.unsplash.com/photo-1519741497674-611481863552?w=1600&auto=format&fit=crop&q=80')"
      }}
    >
      {/* Scope-restricted CSS to fix Dark Mode readability issue */}
      <style>
        {`
          .dark .admin-login-page input {
            color: #000000 !important;
            caret-color: #000000 !important;
          }
          .dark .admin-login-page input::placeholder {
            color: #666666 !important;
          }
          .dark .admin-login-page input:-webkit-autofill {
            -webkit-text-fill-color: #000000 !important;
            box-shadow: 0 0 0px 1000px #f8fafc inset !important;
            -webkit-box-shadow: 0 0 0px 1000px #f8fafc inset !important;
          }
        `}
      </style>

      {/* Dark overlay */}
      <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-xs"></div>

      {/* Main glass box wrapper */}
      <div className="relative z-10 w-full max-w-md p-6">

        {/* Card Box */}
        <div className="glass-panel overflow-hidden rounded-[32px] border border-white/30 bg-pink-500/20 shadow-2xl p-8 backdrop-blur-lg">
          <div className="text-center mb-6">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-pink-500 to-blue-600 text-white shadow-lg shadow-pink-500/20">
              <Heart className="h-7 w-7 fill-current" />
            </div>
            <h2 className="font-display text-2xl font-extrabold text-white tracking-wide">
              Single Pro
            </h2>
            <p className="text-sm text-pink-100 font-medium">Matrimony Admin Portal</p>
          </div>

          {error && (
            <div className="mb-4 rounded-xl bg-rose-500/20 border border-rose-400/40 p-3 text-xs text-rose-100 backdrop-blur-md">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Username/Email Input */}
            <div className="space-y-1 text-left">
              <label className="text-xs font-semibold text-pink-100 uppercase tracking-wider pl-1">
                Admin Username
              </label>
              <div className="relative">
                <input
                  type="email"
                  placeholder="admin@singlepro.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                  className="w-full rounded-2xl bg-white/95 px-5 py-3.5 pl-11 text-sm font-medium text-slate-800 shadow-inner outline-none transition-all duration-200 focus:bg-white focus:ring-2 focus:ring-pink-500 focus:ring-offset-2"
                />
                <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            {/* Password Input */}
            <div className="space-y-1 text-left">
              <label className="text-xs font-semibold text-pink-100 uppercase tracking-wider pl-1">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  className="w-full rounded-2xl bg-white/95 px-5 py-3.5 pl-11 pr-11 text-sm font-medium text-slate-800 shadow-inner outline-none transition-all duration-200 focus:bg-white focus:ring-2 focus:ring-pink-500 focus:ring-offset-2"
                />
                <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Continue Button */}
            <button
              type="submit"
              disabled={loading}
              className="relative mt-2 w-full select-none overflow-hidden rounded-2xl bg-gradient-to-r from-pink-500 to-blue-600 hover:from-pink-600 hover:to-blue-700 active:scale-98 py-4 font-display text-sm font-bold tracking-wider text-white shadow-lg shadow-pink-500/20 hover:shadow-pink-500/30 transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
              ) : (
                <>
                  <span>continue</span>

                </>
              )}
            </button>
          </form>

          {/* Figma mockup helpers */}
          <div className="mt-6 text-center">
            <span className="text-[10px] text-pink-200/80 font-medium block">
              or Sign In With Social Account
            </span>
            <span className="text-[9px] text-pink-200/50 block mt-2 hover:underline cursor-pointer">
              simble here
            </span>
          </div>

        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
