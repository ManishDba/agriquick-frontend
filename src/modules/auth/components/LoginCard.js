"use client";

import { useEffect, useRef, useState } from "react";
import * as authService from "../services/auth.service";
import useCountdown from "../hooks/useCountdown";
import { useI18n } from "@/i18n";
import BrandLogo from "@/theme/components/BrandLogo";
import GoogleSignIn from "./GoogleSignIn";
import Spinner from "./Spinner";

// Reference: ui/agriquick_otp_login_sign_up
// Ek card: email -> "Send OTP" -> usi card mein OTP field -> "Verify OTP & Sign In"

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Mobile: 10 ank ya +desh code ke saath (backend pakka roop banata hai)
const PHONE_RE = /^\+?[0-9][0-9\s-]{6,18}[0-9]$/;

// Channel -> field ki jaankari. Backend naya channel (sms/whatsapp) chalu kare
// to bas yahan ek entry; tabs apne aap dikh jayenge.
const CHANNEL_FIELDS = {
  email: {
    tabKey: "auth.login.channelEmail",
    labelKey: "auth.login.emailLabel",
    placeholderKey: "auth.login.emailPlaceholder",
    type: "email",
    inputMode: "email",
    autoComplete: "email",
  },
  sms: {
    tabKey: "auth.login.channelSms",
    labelKey: "auth.login.mobileLabel",
    placeholderKey: "auth.login.mobilePlaceholder",
    type: "tel",
    inputMode: "tel",
    autoComplete: "tel",
  },
  whatsapp: {
    tabKey: "auth.login.channelWhatsapp",
    labelKey: "auth.login.mobileLabel",
    placeholderKey: "auth.login.mobilePlaceholder",
    type: "tel",
    inputMode: "tel",
    autoComplete: "tel",
  },
};

const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

const inputClass =
  "w-full rounded-theme border bg-surface px-3.5 py-2.5 text-sm text-text outline-none transition-colors duration-150 focus:border-primary focus:ring-2 focus:ring-primary/20 read-only:bg-surface-muted";

export default function LoginCard({ onVerified }) {
  const { t, tError, locale } = useI18n();
  const [channels, setChannels] = useState(["email"]);
  const [channel, setChannel] = useState("email");
  const [phase, setPhase] = useState("identifier"); // identifier | otp
  const [identifier, setIdentifier] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState(null); // { code, params } ya ApiError
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(null); // "send" | "verify" | "resend"
  const [locked, setLocked] = useState(false);
  const [googleClientId, setGoogleClientId] = useState(null); // khaali = Google login band
  const [countdown, startCountdown] = useCountdown(0);
  const otpRef = useRef(null);

  // Backend se is shop ke chalu channels + pehla (Super Admin > Login OTP)
  useEffect(() => {
    authService
      .getOptions()
      .then(({ channels: list, preferredChannel, googleClientId: clientId }) => {
        setGoogleClientId(clientId || null);
        const supported = (list || []).filter((c) => CHANNEL_FIELDS[c]);
        if (!supported.length) return;
        const first = supported.includes(preferredChannel) ? preferredChannel : supported[0];
        setChannels([first, ...supported.filter((c) => c !== first)]);
        setChannel(first);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (phase === "otp") otpRef.current?.focus();
  }, [phase]);

  const field = CHANNEL_FIELDS[channel];
  const value = identifier.trim().toLowerCase();

  const sendOtp = async (mode = "send") => {
    if (channel === "email" && !EMAIL_RE.test(value)) {
      setError({ code: value ? "EMAIL_INVALID" : "EMAIL_REQUIRED" });
      return;
    }
    if (channel !== "email" && !PHONE_RE.test(value)) {
      setError({ code: value ? "PHONE_INVALID" : "PHONE_REQUIRED" });
      return;
    }
    setError(null);
    setInfo("");
    setBusy(mode);
    try {
      const res = await authService.requestOtp({ channel, identifier: value, language: locale });
      setPhase("otp");
      setCode("");
      setLocked(false);
      startCountdown(res.resendAfterSeconds);
      // Pehla raasta fail -> backup channel se gaya (pata masked)
      if (res.deliveredVia && res.deliveredVia !== channel) {
        setInfo(t("auth.login.sentVia", { channel: t(`auth.login.via.${channel}`), via: t(`auth.login.via.${res.deliveredVia}`), to: res.destination || "" }));
      } else if (mode === "resend") setInfo(t("auth.login.resent"));
    } catch (err) {
      if (err.code === "OTP_COOLDOWN") {
        // OTP pehle hi gaya hua hai: OTP field dikhao, countdown chalao
        setPhase("otp");
        startCountdown(err.params?.seconds || err.retryAfter);
      }
      setError(err);
    } finally {
      setBusy(null);
    }
  };

  const verify = async (otp = code) => {
    if (busy) return;
    if (!/^\d{6}$/.test(otp)) {
      setError({ code: "OTP_FORMAT" });
      return;
    }
    setError(null);
    setInfo("");
    setBusy("verify");
    try {
      const { user } = await authService.verifyOtp({ channel, identifier: value, code: otp, language: locale });
      onVerified(user);
    } catch (err) {
      setError(err);
      setCode("");
      if (err.code === "OTP_TOO_MANY_ATTEMPTS" || err.code === "OTP_INVALID") setLocked(true);
      otpRef.current?.focus();
    } finally {
      setBusy(null);
    }
  };

  const changeIdentifier = () => {
    setPhase("identifier");
    setCode("");
    setError(null);
    setInfo("");
  };

  const errorText = error ? tError(error) : "";

  return (
    <div className="flex w-full max-w-md flex-col gap-6 rounded-card border border-border bg-surface p-6 shadow-card sm:p-8">
      <div className="flex flex-col items-center gap-2 text-center">
        <BrandLogo size={48} showName={false} />
        <h1 className="font-heading text-2xl font-semibold leading-8 tracking-tight">{t("auth.login.title")}</h1>
        <p className="text-sm text-muted">{channels.length > 1 ? t("auth.login.subtitleMulti") : t("auth.login.subtitle")}</p>
      </div>

      {channels.length > 1 && (
        <div role="tablist" className="grid gap-1 rounded-theme bg-surface-muted p-1" style={{ gridTemplateColumns: `repeat(${channels.length}, 1fr)` }}>
          {channels.map((c) => (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={channel === c}
              disabled={phase === "otp"}
              onClick={() => {
                setChannel(c);
                setIdentifier("");
                setError(null);
              }}
              className={`rounded-theme py-2 text-sm font-semibold transition-colors duration-150 disabled:cursor-not-allowed ${
                channel === c ? "bg-surface text-text shadow-card" : "text-muted hover:text-text"
              }`}
            >
              {t(CHANNEL_FIELDS[c].tabKey)}
            </button>
          ))}
        </div>
      )}

      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (phase === "identifier") sendOtp();
          else verify();
        }}
      >
        <div className={`aq-field ${phase === "otp" ? "[--aq-field-bg:var(--aq-surface-muted)]" : ""}`}>
          <label htmlFor="login-identifier" className="aq-field-label">
            {t(field.labelKey)}
          </label>
          <input
            id="login-identifier"
            type={field.type}
            inputMode={field.inputMode}
            autoComplete={field.autoComplete}
            autoFocus
            readOnly={phase === "otp"}
            placeholder={t(field.placeholderKey)}
            value={identifier}
            onChange={(e) => {
              setIdentifier(e.target.value);
              if (error) setError(null);
            }}
            aria-invalid={phase === "identifier" && Boolean(error)}
            className={`${inputClass} ${phase === "otp" ? "pr-20" : ""} ${phase === "identifier" && error ? "border-danger" : "border-border"}`}
          />
          {phase === "otp" && (
            <button type="button" onClick={changeIdentifier} className="absolute inset-y-0 right-0 px-3.5 text-xs font-semibold text-primary hover:underline">
              {t("auth.login.change")}
            </button>
          )}
        </div>

        {phase === "otp" && (
          <label className="aq-field">
            <span className="aq-field-label">{t("auth.login.otpLabel")}</span>
            <input
              ref={otpRef}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="• • • • • •"
              disabled={locked || busy === "verify"}
              value={code}
              onChange={(e) => {
                const next = e.target.value.replace(/\D/g, "").slice(0, 6);
                setCode(next);
                if (error) setError(null);
                if (next.length === 6) verify(next);
              }}
              aria-invalid={Boolean(error)}
              className={`${inputClass} text-center font-mono text-base font-semibold tracking-[0.5em] disabled:opacity-60 ${error ? "border-danger" : "border-border"}`}
            />
            <span className="text-xs text-muted">{t("auth.login.otpSentTo", { email: value })}</span>
          </label>
        )}

        <div aria-live="polite" className="empty:hidden">
          {errorText && (
            <p role="alert" className="rounded-theme bg-danger-container px-3 py-2 text-sm text-danger">
              {errorText}
            </p>
          )}
          {!errorText && info && <p className="rounded-theme bg-success-container px-3 py-2 text-sm text-success">{info}</p>}
        </div>

        <button
          type="submit"
          disabled={Boolean(busy) || (phase === "otp" && (locked || code.length !== 6))}
          className="flex w-full items-center justify-center gap-2 rounded-theme bg-primary py-3 text-sm font-semibold text-primary-foreground transition-colors duration-150 hover:bg-secondary hover:text-secondary-foreground disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-primary disabled:hover:text-primary-foreground"
        >
          {busy === "send" ? (
            <Spinner label={t("auth.login.sending")} className="text-primary-foreground" />
          ) : busy === "verify" ? (
            <Spinner label={t("auth.login.verifying")} className="text-primary-foreground" />
          ) : phase === "identifier" ? (
            t("auth.login.sendOtp")
          ) : (
            t("auth.login.verify")
          )}
        </button>

        {phase === "otp" && (
          <div className="text-center text-sm">
            {countdown > 0 ? (
              <span className="font-medium tabular-nums text-muted">{t("auth.login.resendIn", { time: formatTime(countdown) })}</span>
            ) : (
              <button
                type="button"
                onClick={() => sendOtp("resend")}
                disabled={busy === "resend"}
                className="inline-flex items-center gap-2 font-semibold text-primary hover:underline disabled:opacity-60"
              >
                {busy === "resend" ? <Spinner label={t("auth.login.resending")} /> : t("auth.login.resend")}
              </button>
            )}
          </div>
        )}
      </form>

      {googleClientId && phase === "identifier" && <GoogleSignIn clientId={googleClientId} onVerified={onVerified} onError={setError} />}

      <p className="text-center text-sm text-muted">{phase === "identifier" ? t("auth.login.newUser") : t("auth.login.note")}</p>
    </div>
  );
}
