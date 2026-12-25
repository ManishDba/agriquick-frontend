"use client";

import { useI18n } from "./I18nProvider";
import { LOCALES } from "./config";

// EN | हिं switch. onChange: optional (jaise logged-in user ki bhasha backend mein save karna)
export default function LanguageToggle({ onChange, className = "" }) {
  const { locale, setLocale, t } = useI18n();

  return (
    <div
      role="radiogroup"
      aria-label={t("common.language")}
      className={`inline-flex rounded-theme bg-surface-muted p-1 text-sm ${className}`}
    >
      {LOCALES.map((l) => {
        const active = locale === l.code;
        return (
          <button
            key={l.code}
            type="button"
            role="radio"
            aria-checked={active}
            lang={l.code}
            title={l.label}
            onClick={() => {
              setLocale(l.code);
              onChange?.(l.code);
            }}
            className={`rounded-theme px-2.5 py-1 max-sm:py-1.5 font-semibold transition-colors duration-150 ${
              active ? "bg-surface text-text shadow-card" : "text-muted hover:text-text"
            }`}
          >
            {l.short}
          </button>
        );
      })}
    </div>
  );
}
