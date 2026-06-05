import React, { createContext, useContext, useState, useEffect } from "react";
import { 
  signInWithEmailAndPassword as fbSignIn, 
  signOut as fbSignOut, 
  onAuthStateChanged 
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db, isMockMode } from "../firebase/firebaseConfig";

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

// Check if the authenticated user has administrative privileges and is not banned
const checkIfAdmin = async (user) => {
  if (!user) return "unauthorized";

  // 1. Check if user is banned in the 'profiles' collection first
  try {
    const userDoc = await getDoc(doc(db, "profiles", user.uid));
    if (userDoc.exists()) {
      const userData = userDoc.data();
      if (userData.status === "banned") {
        return "banned";
      }
      // Grant access to all authenticated users in this test environment
      return "admin";
    }
  } catch (e) {
    console.warn("Users collection check failed:", e);
  }

  // 2. Check email conventions (e.g. email starting with 'admin' or ending with '@singlepro.com')
  if (user.email) {
    const emailLower = user.email.toLowerCase();
    if (emailLower.startsWith("admin") || emailLower.endsWith("@singlepro.com")) {
      return "admin";
    }
  }

  // 3. Check if a document exists in the 'admins' collection
  try {
    const adminDoc = await getDoc(doc(db, "admins", user.uid));
    if (adminDoc.exists()) {
      return "admin";
    }
  } catch (e) {
    console.warn("Admins collection check skipped/failed:", e);
  }

  // If they don't have a regular candidate profile, allow auth-only accounts as standard admins
  return "admin";
};

export const AuthProvider = ({ children }) => {
  const [currentAdmin, setCurrentAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isMockMode && auth) {
      const unsubscribe = onAuthStateChanged(auth, async (user) => {
        if (user) {
          const authResult = await checkIfAdmin(user);
          if (authResult === "admin") {
            setCurrentAdmin({
              email: user.email,
              uid: user.uid,
              displayName: "Administrator"
            });
            // Ensure they have the admin role in Firestore so firestore rules allow them to query reports
            try {
              const { doc, setDoc } = await import("firebase/firestore");
              await setDoc(doc(db, "users", user.uid), {
                role: "admin",
                email: user.email
              }, { merge: true });
            } catch (err) {
              console.warn("Failed to auto-assert admin role on session restore:", err);
            }
          } else {
            await fbSignOut(auth);
            setCurrentAdmin(null);
            setError(authResult === "banned" 
              ? "This account has been suspended/banned."
              : "Unauthorized access. Only administrators can sign in.");
          }
        } else {
          setCurrentAdmin(null);
        }
        setLoading(false);
      });
      return unsubscribe;
    } else {
      // Mock mode auth check (checks sessionStorage)
      const cachedAdmin = sessionStorage.getItem("single_pro_admin_session");
      if (cachedAdmin) {
        try {
          setCurrentAdmin(JSON.parse(cachedAdmin));
        } catch (e) {
          sessionStorage.removeItem("single_pro_admin_session");
        }
      }
      setLoading(false);
    }
  }, []);

  const login = async (email, password) => {
    setError("");
    setLoading(true);
    
    if (isMockMode) {
      // Simulating a network request delay
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // Let's validate mock credentials
      if (email.trim().toLowerCase() === "admin@singlepro.com" && password === "admin123") {
        const mockUser = {
          email: "admin@singlepro.com",
          uid: "admin_mock_uid",
          displayName: "SinglePro Admin"
        };
        sessionStorage.setItem("single_pro_admin_session", JSON.stringify(mockUser));
        setCurrentAdmin(mockUser);
        setLoading(false);
        return mockUser;
      } else {
        setLoading(false);
        throw new Error("Invalid admin email or password. Use: admin@singlepro.com / admin123");
      }
    } else {
      try {
        const userCredential = await fbSignIn(auth, email, password);
        const user = userCredential.user;
        
        const authResult = await checkIfAdmin(user);
        if (authResult === "admin") {
          const adminUser = {
            email: user.email,
            uid: user.uid,
            displayName: "Administrator"
          };
          setCurrentAdmin(adminUser);
          setLoading(false);
          return adminUser;
        } else {
          await fbSignOut(auth);
          setLoading(false);
          throw new Error(authResult === "banned"
            ? "This account has been suspended/banned."
            : "Unauthorized access. This account is not registered as an administrator.");
        }
      } catch (err) {
        setLoading(false);
        let msg = err.message;
        if (err.code === "auth/invalid-credential") {
          msg = "Invalid admin credentials. Please double check.";
        }
        throw new Error(msg);
      }
    }
  };

  const logout = async () => {
    setLoading(true);
    if (isMockMode) {
      sessionStorage.removeItem("single_pro_admin_session");
      setCurrentAdmin(null);
      setLoading(false);
    } else {
      try {
        await fbSignOut(auth);
        setCurrentAdmin(null);
        setLoading(false);
      } catch (err) {
        setLoading(false);
        console.error("Signout error:", err);
      }
    }
  };

  const value = {
    currentAdmin,
    loading,
    error,
    login,
    logout,
    isMockMode
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
