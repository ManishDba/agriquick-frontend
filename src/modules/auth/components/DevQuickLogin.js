"use client";

import { useEffect, useState } from "react";
import * as authService from "../services/auth.service";
import { useI18n } from "@/i18n";
import Spinner from "./Spinner";

/**
 * SIRF development: kisi bhi user par ek click se login (bina OTP). Is computer (localhost) par saare users,
 * baaki jagah se sirf demo accounts - backend tay karta hai.
 * Backend mein DEV_LOGIN band ho (ya production ho) to route 404 deta hai
 * aur ye box dikhta hi nahi.
 */
export default function DevQuickLogin({ onSignedIn }) {
  const { t, tError } = useI18n();
  const [accounts, setAccounts] = useState(null);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let ignore = false;
    authService
      .getDevAccounts()
      .then(({ accounts: list }) => !ignore && setAccounts(list))
      .catch(() => !ignore && setAccounts(null));
    return () => {
      ignore = true;
    };
  }, []);

  if (!accounts) return null;

  const login = async (id) => {
    setBusy(id);
    setError(null);
    try {
      const { user } = await authService.devLogin(id);
      onSignedIn(user);
    } catch (err) {
      setError(err);
      setBusy(null);
    }
  };

  return (
    <section className="w-full max-w-md rounded-card border-2 border-dashed border-accent bg-surface p-4">
      <div className="flex items-center gap-2">
        <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-accent-foreground">Dev</span>
        <h2 className="text-sm font-semibold">{t("auth.devLogin.title")}</h2>
      </div>
      <p className="mt-1 text-xs text-muted">{t("auth.devLogin.hint")}</p>

      {error && (
        <p role="alert" className="mt-3 rounded-theme bg-danger-container px-3 py-2 text-xs text-danger">
          {tError(error)}
        </p>
      )}

      {accounts.length === 0 ? (
        <p className="mt-3 text-xs text-muted">
          {t("auth.devLogin.empty")} <code className="font-mono">npm run db:seed-demo</code>
        </p>
      ) : (
        <ul className="mt-3 grid max-h-80 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
          {accounts.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                onClick={() => login(a.id)}
                disabled={Boolean(busy) || a.status !== "active"}
                className="flex w-full flex-col items-start rounded-theme border border-border px-3 py-2 text-left transition-colors hover:border-primary hover:bg-surface-tint disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="flex w-full items-center justify-between gap-2 text-sm font-semibold">
                  {a.role.name}
                  {busy === a.id && <Spinner />}
                </span>
                <span className="w-full truncate text-xs font-medium">{a.name || a.email || a.phone}</span>
                <span className="w-full truncate text-xs text-muted">{[a.name ? a.email || a.phone : null, a.shop].filter(Boolean).join(" · ")}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
