"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { buildTheme, cssVarsFor } from "./buildTheme";
import { cacheThemeCss, modeStore, systemDarkStore } from "./modeStore";

const ThemeContext = createContext(null);

/**
 * Centralized theme:
 *   default (design system) <- platform (SUPER_ADMIN) <- shop (SHOP_ADMIN) <- user ka mode (light/dark/system)
 * Backend wali theme ThemeSync (theme module) setThemeOverrides() se deta hai.
 * Sab kuch <html> par CSS variables ke roop mein lagta hai; components sirf tokens use karte hain.
 */
export default function ThemeProvider({ children }) {
  const [overrides, setThemeOverrides] = useState(null);
  const mode = useSyncExternalStore(modeStore.subscribe, modeStore.getSnapshot, modeStore.getServerSnapshot);
  const systemDark = useSyncExternalStore(
    systemDarkStore.subscribe,
    systemDarkStore.getSnapshot,
    systemDarkStore.getServerSnapshot
  );

  const theme = useMemo(() => buildTheme(overrides || {}), [overrides]);
  const resolvedMode = mode === "system" ? (systemDark ? "dark" : "light") : mode;

  // Admin ka default mode (user ne khud na chuna ho tab chalta hai)
  useEffect(() => {
    if (overrides) modeStore.setDefault(theme.defaultMode);
  }, [overrides, theme.defaultMode]);

  // CSS variables + layout attributes lagao (DOM update, state nahi)
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolvedMode;
    root.dataset.density = theme.layout.density;
    root.dataset.sidebar = theme.layout.sidebar;
    root.style.colorScheme = resolvedMode;
    for (const [name, value] of Object.entries(cssVarsFor(theme, resolvedMode))) root.style.setProperty(name, value);
    // Font chuna na ho to globals.css wala default (next/font) chalta hai
    if (!theme.typography.heading) root.style.removeProperty("--aq-font-heading");
    if (!theme.typography.body) root.style.removeProperty("--aq-font-body");

    // Backend se theme aa gayi ho tabhi agli baar ke liye yaad rakho
    if (overrides) {
      cacheThemeCss({ light: cssVarsFor(theme, "light"), dark: cssVarsFor(theme, "dark"), density: theme.layout.density });
    }
  }, [theme, resolvedMode, overrides]);

  // Favicon (theme mein na ho to app ka default)
  useEffect(() => {
    if (!overrides) return;
    let link = document.querySelector("link[data-aq-favicon]");
    if (!theme.brand.faviconUrl) {
      link?.remove();
      return;
    }
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      link.dataset.aqFavicon = "";
      document.head.appendChild(link);
    }
    link.href = theme.brand.faviconUrl;
  }, [overrides, theme.brand.faviconUrl]);

  const setMode = useCallback((next) => modeStore.set(next), []);

  const value = useMemo(
    () => ({ theme, mode, resolvedMode, setMode, setThemeOverrides }),
    [theme, mode, resolvedMode, setMode]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme ko ThemeProvider ke andar use karein");
  return ctx;
};
