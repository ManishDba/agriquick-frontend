"use client";

import Button from "./Button";
import Dialog from "./Dialog";
import Icon from "./Icon";
import { useI18n } from "@/i18n";
import useVoiceSearch, { useVoiceSupported } from "./useVoiceSearch";

// "98220 45190." -> "9822045190"; aakhri viraam hatao
const clean = (text) => {
  const s = text.replace(/[.।?]+$/, "").trim();
  return /^[+\d\s]+$/.test(s) ? s.replace(/\s+/g, "") : s;
};

/**
 * Khoj box ke andar ka mic (box ka parent `relative` ho): dabao, bolo, khoj apne aap. Browser mein suvidha na ho to kuch nahi.
 * lang: admin ke data mein naam English akshar mein hain, isliye default en-IN ("यूरिया" bolo -> "urea" likhta hai).
 * Dukaan (storefront) app ki bhasha deti hai: wahan backend Hindi shabd samajhta hai.
 */
export default function VoiceSearchButton({ onResult, lang = "en-IN", hint, className = "" }) {
  const { t } = useI18n();
  const supported = useVoiceSupported();
  const voice = useVoiceSearch({ lang, onResult: (text) => onResult(clean(text)) });
  if (!supported) return null;
  const { state } = voice;

  return (
    <>
      <button
        type="button"
        onClick={voice.start}
        aria-label={t("common.voice.button")}
        title={t("common.voice.button")}
        className={`absolute inset-y-0 right-1 flex w-10 touch-manipulation items-center justify-center rounded-full text-primary transition-colors hover:bg-surface-tint active:scale-95 ${className}`}
      >
        <Icon name="mic" size={18} />
      </button>
      <Dialog open={Boolean(state)} onClose={voice.stop} size="sm" title={state?.error ? t("common.voice.errorTitle") : t("common.voice.listening")}>
        {state && (
          <div className="flex flex-col items-center gap-4 py-4 text-center">
            <span className="relative flex h-16 w-16 items-center justify-center">
              {state.listening && <span aria-hidden className="absolute inset-0 rounded-full bg-primary/25 motion-safe:animate-ping" />}
              <span className={`relative flex h-16 w-16 items-center justify-center rounded-full ${state.error ? "bg-danger-container text-danger" : "bg-primary text-primary-foreground"}`}>
                <Icon name={state.error ? "micOff" : "mic"} size={28} />
              </span>
            </span>
            <p aria-live="polite" className={`min-h-7 max-w-full break-words ${state.text ? "text-lg font-semibold" : "text-sm text-muted"}`}>
              {state.error ? t(`common.voice.errors.${state.error}`) : state.text || (hint || t("common.voice.hint"))}
            </p>
            {state.error && (
              <Button icon="mic" onClick={voice.start}>
                {t("common.voice.retry")}
              </Button>
            )}
          </div>
        )}
      </Dialog>
    </>
  );
}
