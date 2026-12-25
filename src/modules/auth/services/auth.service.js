import { api } from "@/lib/apiClient";

// Auth module ki saari API calls yahin. Components/pages seedha fetch nahi karte.

// Backend par kaunse OTP channels chalu hain (email; baad mein sms/whatsapp)
export const getOptions = () => api.get("/auth/options");

// language: OTP email kis bhasha mein aaye (naye user ke account ki bhasha bhi)
export const requestOtp = ({ channel = "email", identifier, language }) =>
  api.post("/auth/otp/request", { channel, identifier, language });

export const verifyOtp = ({ channel = "email", identifier, code, language }) =>
  api.post("/auth/otp/verify", { channel, identifier, code, language });

// "Sign in with Google": Google ke button ka ID token (sirf customers)
export const googleLogin = ({ credential, language }) => api.post("/auth/google", { credential, language });

export const getMe = () => api.get("/auth/me");

export const logout = () => api.post("/auth/logout");

// SIRF development: demo accounts (backend mein DEV_LOGIN band ho to 404)
export const getDevAccounts = () => api.get("/auth/dev/accounts");
export const devLogin = (userId) => api.post("/auth/dev/login", { userId });

// { themePreference } aur/ya { language }
export const updatePreferences = (preferences) => api.patch("/auth/me/preferences", preferences);
// { name?, phone? }
export const updateProfile = (profile) => api.patch("/auth/me/profile", profile);
