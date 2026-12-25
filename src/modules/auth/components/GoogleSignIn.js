"use client";

import { useEffect, useRef, useState } from "react";
import * as authService from "../services/auth.service";
import { useI18n } from "@/i18n";
import { useTheme } from "@/theme/ThemeProvider";
import Spinner from "./Spinner";

const SCRIPT = "https://accounts.google.com/gsi/client";
let loading = null;

// Google ki script ek hi baar, aur sirf tab jab Google login chalu ho
const loadGoogle = () => {
  if (window.google?.accounts?.id) return Promise.resolve();
  loading ||= new Promise((resolve, reject) => {
    const el = document.createElement("script");
    el.src = SCRIPT;
    el.async = true;
    el.onload = resolve;
    el.onerror = () => {
      loading = null; // agli baar dobara koshish ho sake
      el.remove();
      reject(new Error("google script"));
    };
    document.head.appendChild(el);
  });
  return loading;
};

/**
 * "Sign in with Google" (sirf customers). Button Google khud banata hai (unka niyam).
 * Script na khule (net / ad-blocker) to kuch nahi dikhta: OTP login upar maujood hai.
 */
export default function GoogleSignIn({ clientId, onVerified, onError }) {
  const { t, locale } = useI18n();
  const { resolvedMode } = useTheme();
  const boxRef = useRef(null);
  const handlerRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);

  // Google ka callback ek baar set hota hai; hamesha taaza props wala function chale
  useEffect(() => {
    handlerRef.current = async ({ credential }) => {
      onError(null);
      setBusy(true);
      try {
        const { user } = await authService.googleLogin({ credential, language: locale });
        onVerified(user);
      } catch (err) {
        onError(err);
        setBusy(false);
      }
    };
  });

  useEffect(() => {
    let cancelled = false;
    loadGoogle()
      .then(() => {
        if (cancelled) return;
        window.google.accounts.id.initialize({ client_id: clientId, callback: (res) => handlerRef.current?.(res) });
        setReady(true);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [clientId]);

  // Bhasha / theme badle to button dobara banao
  useEffect(() => {
    const box = boxRef.current;
    if (!ready || !box) return;
    box.replaceChildren();
    window.google.accounts.id.renderButton(box, {
      type: "standard",
      theme: resolvedMode === "dark" ? "filled_black" : "outline",
      size: "large",
      text: "continue_with",
      logo_alignment: "center",
      width: Math.min(400, Math.max(200, Math.floor(box.clientWidth))),
      locale,
    });
  }, [ready, locale, resolvedMode]);

  if (!ready) return null;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-border" />
        {t("auth.login.or")}
        <span className="h-px flex-1 bg-border" />
      </div>
      {/* color-scheme light: dark theme mein Google ke iframe ke peeche safed dabba na dikhe */}
      <div ref={boxRef} className={`flex min-h-10 justify-center [color-scheme:light] ${busy ? "hidden" : ""}`} />
      {busy && (
        <div className="flex min-h-10 items-center justify-center">
          <Spinner label={t("auth.login.googleVerifying")} />
        </div>
      )}
      <p className="text-center text-xs text-muted">{t("auth.login.googleHint")}</p>
    </div>
  );
}
