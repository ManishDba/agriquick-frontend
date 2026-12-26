"use client";

import { Icon } from "@/components/ui";
import { useI18n } from "@/i18n";
import { THEME_PRESETS, presetOf } from "@/theme/theme.presets";

/** Taiyar themes: ek tap se rang draft mein (preview turant); sabko "Save" ke baad. fallback = "original" ke rang dikhane ke liye */
export default function ThemePresets({ colors, fallback, onPick }) {
  const { t } = useI18n();
  const active = presetOf(colors);
  return (
    <div role="radiogroup" aria-label={t("themeSettings.presets.title")} className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {THEME_PRESETS.map((p) => {
        const on = p.key === active;
        const c = p.colors.light.primary ? p.colors.light : fallback;
        return (
          <button
            key={p.key}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onPick(p.colors)}
            className={`relative overflow-hidden rounded-theme border-2 bg-surface text-left transition-colors ${on ? "border-primary" : "border-border hover:border-primary/50"}`}
          >
            <span aria-hidden className="flex h-12">
              <span className="flex-[3]" style={{ background: c.primary }} />
              <span className="flex-[2]" style={{ background: c.secondary }} />
              <span className="flex-1" style={{ background: c.accent }} />
            </span>
            {on && (
              <span aria-hidden className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-surface text-primary shadow-card">
                <Icon name="badgeCheck" size={16} />
              </span>
            )}
            <span className="block px-2.5 pt-2 text-sm font-semibold leading-tight">{t(`themeSettings.presets.items.${p.key}`)}</span>
            <span className="block px-2.5 pb-2 pt-0.5 text-xs text-muted">{t(`themeSettings.presets.about.${p.key}`)}</span>
          </button>
        );
      })}
    </div>
  );
}
