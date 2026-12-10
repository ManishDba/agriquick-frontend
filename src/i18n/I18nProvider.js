"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import { messages } from "./messages";
import { localeStore } from "./localeStore";
import { DEFAULT_LOCALE } from "./config";

const I18nContext = createContext(null);

const lookup = (dict, key) => key.split(".").reduce((node, part) => (node == null ? node : node[part]), dict);

const interpolate = (text, params) =>
  params ? text.replace(/\{(\w+)\}/g, (m, name) => (params[name] ?? m)) : text;

/**
 * t("auth.login.title")                 -> chuni hui bhasha mein text
 * t("auth.otp.attemptsLeft", { n: 3 })  -> {n} ki jagah 3
 * tError(err)                           -> backend error code ka anuvaad (na mile to err.message)
 * Key na mile to English, phir key khud dikhti hai (galti turant pakad mein aaye).
 */
export default function I18nProvider({ children }) {
  const locale = useSyncExternalStore(localeStore.subscribe, localeStore.getSnapshot, localeStore.getServerSnapshot);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const t = useCallback(
    (key, params) => {
      const text = lookup(messages[locale], key) ?? lookup(messages[DEFAULT_LOCALE], key) ?? lookup(messages.en, key);
      return typeof text === "string" ? interpolate(text, params) : key;
    },
    [locale]
  );

  const tError = useCallback(
    (err) => {
      if (!err) return "";
      const code = err.code;
      const text = code && (lookup(messages[locale], `errors.${code}`) ?? lookup(messages.en, `errors.${code}`));
      if (typeof text === "string") return interpolate(text, err.params);
      return err.message || t("errors.SERVER_ERROR");
    },
    [locale, t]
  );

  const setLocale = useCallback((next) => localeStore.set(next), []);

  const value = useMemo(() => ({ locale, setLocale, t, tError }), [locale, setLocale, t, tError]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export const useI18n = () => {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n ko I18nProvider ke andar use karein");
  return ctx;
};
