"use client";

import { useState } from "react";
import { Badge, Icon, SegmentedControl } from "@/components/ui";
import { useI18n } from "@/i18n";
import { cssVarsFor } from "@/theme/buildTheme";
import { useTheme } from "@/theme/ThemeProvider";

/**
 * Save se pehle live jhalak. Draft theme ke CSS variables sirf is box par lagte hain
 * (baaki app par asar nahi). Wahi Tailwind tokens jo poori app use karti hai.
 */
export default function ThemePreview({ theme }) {
  const { t } = useI18n();
  const { resolvedMode } = useTheme();
  const [mode, setMode] = useState(resolvedMode);
  const banner = theme.banners.find((b) => b.active && b.imageUrl);

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-heading text-base font-semibold">{t("themeSettings.preview.title")}</h2>
        <SegmentedControl
          label={t("themeSettings.preview.title")}
          value={mode}
          onChange={setMode}
          options={[
            { value: "light", label: t("themeSettings.preview.light"), icon: "sun" },
            { value: "dark", label: t("themeSettings.preview.dark"), icon: "moon" },
          ]}
        />
      </div>

      <div
        style={{ ...cssVarsFor(theme, mode), colorScheme: mode }}
        className="flex overflow-hidden rounded-card border border-border bg-background font-sans text-text shadow-raised"
      >
        {/* Mini sidebar */}
        <div className="hidden w-28 shrink-0 flex-col gap-2 bg-sidebar p-3 text-sidebar-foreground sm:flex">
          <MiniLogo theme={theme} />
          <span className="flex items-center gap-1.5 rounded-theme bg-sidebar-active px-2 py-1.5 text-[11px] font-semibold text-sidebar-active-foreground">
            <Icon name="home" size={12} /> {t("common.home")}
          </span>
          <span className="flex items-center gap-1.5 px-2 py-1.5 text-[11px] font-semibold text-sidebar-muted">
            <Icon name="store" size={12} /> {t("shops.nav.shops")}
          </span>
        </div>

        <div className="min-w-0 flex-1 space-y-3 p-4">
          {banner ? (
            <div className="relative overflow-hidden rounded-card">
              {/* eslint-disable-next-line @next/next/no-img-element -- upload kiya hua banner */}
              <img src={banner.imageUrl} alt="" className="aspect-[3/1] w-full object-cover" />
              {banner.title && (
                <p className="absolute inset-x-0 bottom-0 bg-black/45 px-3 py-1.5 text-xs font-semibold text-white">{banner.title}</p>
              )}
            </div>
          ) : (
            <div className="rounded-card bg-primary px-4 py-3 text-primary-foreground">
              <p className="font-heading text-sm font-bold">{t("themeSettings.preview.sample")}</p>
              <p className="text-xs opacity-90">{theme.brand.tagline}</p>
            </div>
          )}

          <div className="rounded-card border border-border bg-surface p-3 shadow-card">
            <div className="flex items-start justify-between gap-2">
              <p className="font-heading text-sm font-semibold">{t("themeSettings.preview.card")}</p>
              <Badge tone="success">{t("themeSettings.preview.badge")}</Badge>
            </div>
            <p className="mt-1 font-mono text-sm font-semibold">{t("themeSettings.preview.price")}</p>
            <p className="mt-1 text-xs text-muted">{t("themeSettings.typography.sample")}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="rounded-theme bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">
                {t("themeSettings.preview.button")}
              </span>
              <span className="rounded-theme bg-secondary px-3 py-1.5 text-xs font-semibold text-secondary-foreground">
                {t("themeSettings.preview.secondary")}
              </span>
              <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground">-10%</span>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-theme border border-border bg-surface px-3 py-2 text-xs text-muted">
            <Icon name="search" size={14} />
            {t("themeSettings.preview.input")}
          </div>
        </div>
      </div>
    </section>
  );
}

function MiniLogo({ theme }) {
  const inverse = theme.layout.sidebar === "brand";
  return (
    <span className="mb-2 flex items-center gap-1.5">
      {theme.brand.logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- upload kiya hua logo
        <img src={theme.brand.logoUrl} alt="" className="h-6 w-6 rounded-theme object-contain" />
      ) : (
        <span
          className={`flex h-6 w-6 items-center justify-center rounded-theme ${
            inverse ? "bg-accent text-accent-foreground" : "bg-primary text-primary-foreground"
          }`}
        >
          <Icon name="tractor" size={14} />
        </span>
      )}
      <span className="truncate font-heading text-xs font-bold">{theme.brand.name}</span>
    </span>
  );
}
