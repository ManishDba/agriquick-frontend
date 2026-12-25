"use client";

import { useTheme } from "../ThemeProvider";
import { useI18n } from "@/i18n";
import Icon from "@/components/ui/Icon";

const OPTIONS = [
  { value: "light", labelKey: "common.themeLight", icon: "sun" },
  { value: "dark", labelKey: "common.themeDark", icon: "moon" },
  { value: "system", labelKey: "common.themeSystem", icon: "monitor" },
];

// onChange: optional (jaise logged-in user ki preference backend mein save karna)
// compact: sirf icons; alwaysLabel: naam har screen par (jaise profile menu mein)
export default function ThemeToggle({ onChange, compact = false, alwaysLabel = false, className = "" }) {
  const { mode, setMode } = useTheme();
  const { t } = useI18n();

  return (
    <div
      role="radiogroup"
      aria-label={t("common.theme")}
      className={`inline-flex rounded-theme bg-surface-muted p-1 text-sm ${className}`}
    >
      {OPTIONS.map(({ value, labelKey, icon }) => {
        const active = mode === value;
        const label = t(labelKey);
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={label}
            title={label}
            onClick={() => {
              setMode(value);
              onChange?.(value);
            }}
            className={`flex items-center gap-1.5 rounded-theme px-2 py-1 max-sm:py-1.5 font-semibold transition-colors duration-150 ${
              active ? "bg-surface text-text shadow-card" : "text-muted hover:text-text"
            }`}
          >
            <Icon name={icon} size={16} />
            {!compact && <span className={alwaysLabel ? "" : "hidden md:inline"}>{label}</span>}
          </button>
        );
      })}
    </div>
  );
}
