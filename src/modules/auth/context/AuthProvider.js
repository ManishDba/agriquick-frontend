"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import * as authService from "../services/auth.service";
import { useTheme } from "@/theme/ThemeProvider";
import { useI18n } from "@/i18n";

const AuthContext = createContext(null);

/**
 * Login user ki jaankari poore app mein.
 *   status: "loading" | "authenticated" | "unauthenticated"
 *   can("product.create") -> permission backend se aayi list mein hai ya nahi
 * Login hote hi user ki saved theme aur bhasha lag jaati hai.
 * Note: ye sirf UI ke liye hai. Asli suraksha backend har API par karta hai.
 */
export default function AuthProvider({ children }) {
  const [state, setState] = useState({ status: "loading", user: null });
  const { setMode } = useTheme();
  const { setLocale } = useI18n();
  const queryClient = useQueryClient();

  const applyUserPreferences = useCallback(
    (user) => {
      if (user.themePreference) setMode(user.themePreference);
      if (user.language) setLocale(user.language);
    },
    [setMode, setLocale]
  );

  useEffect(() => {
    let cancelled = false;
    authService
      .getMe()
      .then(({ user }) => {
        if (cancelled) return;
        setState({ status: "authenticated", user });
        applyUserPreferences(user);
      })
      .catch(() => !cancelled && setState({ status: "unauthenticated", user: null }));
    return () => {
      cancelled = true;
    };
  }, [applyUserPreferences]);

  // OTP verify hone ke baad
  const signIn = useCallback(
    (user) => {
      queryClient.clear(); // pichhle user ka cached data kabhi na dikhe
      setState({ status: "authenticated", user });
      applyUserPreferences(user);
    },
    [applyUserPreferences, queryClient]
  );

  const signOut = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setState({ status: "unauthenticated", user: null });
      queryClient.clear();
    }
  }, [queryClient]);

  // Theme ya bhasha badli -> login ho to backend mein save
  const savePreferences = useCallback(
    async (preferences) => {
      if (state.status !== "authenticated") return;
      try {
        const { user } = await authService.updatePreferences(preferences);
        setState((s) => ({ ...s, user }));
      } catch {
        /* save na ho to bhi local pasand chalti rahe */
      }
    },
    [state.status]
  );

  // Naam / mobile: galti (jaise PHONE_TAKEN) bulane wale tak jaati hai (form mein dikhe)
  const saveProfile = useCallback(async (profile) => {
    const { user } = await authService.updateProfile(profile);
    setState((s) => ({ ...s, user }));
    return user;
  }, []);

  const value = useMemo(() => {
    const permissions = state.user?.permissions || [];
    return {
      ...state,
      isAuthenticated: state.status === "authenticated",
      can: (permission) => permissions.includes(permission),
      canAny: (...list) => list.some((p) => permissions.includes(p)),
      hasRole: (...roleKeys) => roleKeys.includes(state.user?.role?.key),
      signIn,
      signOut,
      saveThemePreference: (themePreference) => savePreferences({ themePreference }),
      saveLanguage: (language) => savePreferences({ language }),
      saveProfile,
    };
  }, [state, signIn, signOut, savePreferences, saveProfile]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth ko AuthProvider ke andar use karein");
  return ctx;
};
