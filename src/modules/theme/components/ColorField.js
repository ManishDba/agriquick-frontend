"use client";

import { useId } from "react";
import { controlClass } from "@/components/ui";
import { useI18n } from "@/i18n";
import { contrast, isHex, readableOn } from "@/theme/color";

/**
 * Ek rang: browser ka color picker + hex likhne ka box + "default rakho".
 *   value "" = default (fallback rang dikhta hai, halka)
 */
export default function ColorField({ label, hint, value, fallback, onChange, error }) {
  const { t } = useI18n();
  const id = useId();
  const shown = isHex(value) ? value : fallback;
  // Is rang par sabse achha text bhi 4.5 se kam contrast de to chetawani
  const weak = isHex(value) && contrast(value, readableOn(value)) < 4.5;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="color"
          aria-label={label}
          value={shown}
          onChange={(e) => onChange(e.target.value)}
          className="h-10 w-12 shrink-0 cursor-pointer rounded-theme border border-border bg-surface p-1"
        />
        <div className="aq-field min-w-28 flex-1">
          <label htmlFor={id} className="aq-field-label">
            {label}
          </label>
          <input
            id={id}
            type="text"
            spellCheck={false}
            maxLength={7}
            placeholder={fallback}
            value={value}
            onChange={(e) => {
              const v = e.target.value.trim();
              onChange(v && !v.startsWith("#") ? `#${v}` : v);
            }}
            aria-invalid={Boolean(error)}
            className={`${controlClass} ${error ? "border-danger" : "border-border"} font-mono uppercase`}
          />
        </div>
        {value && (
          <button type="button" onClick={() => onChange("")} className="shrink-0 text-xs font-semibold text-primary hover:underline">
            {t("themeSettings.useDefault")}
          </button>
        )}
      </div>
      {error ? (
        <p className="text-xs text-danger">{error}</p>
      ) : weak ? (
        <p className="text-xs text-danger">{t("themeSettings.colors.lowContrast")}</p>
      ) : (
        hint && <p className="text-xs text-muted">{hint}</p>
      )}
    </div>
  );
}
