"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ErrorBanner, Icon, PageHeader, SkeletonRows, useNotify } from "@/components/ui";
import { useAuth, dashboardFor } from "@/modules/auth";
import { LanguageToggle, useI18n } from "@/i18n";
import { usePreferences, useSavePreferences } from "../hooks/useNotifications";
import { CATEGORY_ICON, CHANNEL_ICON } from "../config/notificationOptions";
import { notificationsHref, NOTIFICATION_SETTINGS_HIDDEN_ROLES } from "../config/navigation";

// Suchna ki pasand: har shreni (orders, payments...) ke liye raaste (app, email, SMS, WhatsApp) chalu / band.
// Zaroori shreni (login OTP, suraksha) band nahi hoti. Bhasha wahi jo app ki (sandesh isi mein aate hain).
export default function NotificationSettings() {
  const { t } = useI18n();
  const { saveLanguage, hasRole, user } = useAuth();
  const router = useRouter();
  const hidden = hasRole(...NOTIFICATION_SETTINGS_HIDDEN_ROLES);
  // Delivery partner: ye page unke liye nahi (seedha URL se aaye to dashboard)
  useEffect(() => {
    if (hidden) router.replace(dashboardFor(user));
  }, [hidden, user, router]);
  const notify = useNotify();
  const prefs = usePreferences();
  const save = useSavePreferences();
  const data = prefs.data;
  const channelInfo = Object.fromEntries((data?.channels || []).map((c) => [c.channel, c]));

  const change = (category, channel, on) =>
    save.mutate({ categories: { [category]: { [channel]: on } } }, { onSuccess: () => notify.success(t("notifications.settings.saved")), onError: (err) => notify.error(err) });

  if (hidden) return null;
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader title={t("notifications.settings.title")} description={t("notifications.settings.description")} />
      <Link href={notificationsHref.center} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
        <Icon name="arrowLeft" size={16} />
        {t("notifications.settings.back")}
      </Link>

      <section className="rounded-card border border-border bg-surface p-4 shadow-card sm:p-5">
        <h2 className="font-heading text-base font-bold">{t("notifications.settings.languageTitle")}</h2>
        <p className="mt-1 text-sm text-muted">{t("notifications.settings.languageHint")}</p>
        <LanguageToggle onChange={saveLanguage} className="mt-3" />
      </section>

      {prefs.error && <ErrorBanner error={prefs.error} onRetry={() => prefs.refetch()} />}
      {prefs.isPending ? (
        <SkeletonRows rows={4} />
      ) : (
        data && (
          <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
            <div className="border-b border-border p-4 sm:p-5">
              <h2 className="font-heading text-base font-bold">{t("notifications.settings.channelsTitle")}</h2>
              <p className="mt-1 text-sm text-muted">{t("notifications.settings.channelsHint")}</p>
              <ChannelNotes channels={data.channels} contact={data.contact} />
            </div>
            <ul className="divide-y divide-border">
              {data.categories.map((cat) => (
                <li key={cat.key} className="flex flex-col gap-3 p-4 sm:p-5 md:flex-row md:items-start md:gap-6">
                  <div className="flex min-w-0 gap-3 md:w-56 md:shrink-0">
                    <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-tint text-primary">
                      <Icon name={CATEGORY_ICON[cat.key]} size={18} />
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold">{t(`notifications.category.${cat.key}`)}</p>
                      <p className="text-xs text-muted">{t(`notifications.settings.categoryHint.${cat.key}`)}</p>
                      {cat.mandatory && (
                        <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-muted">
                          <Icon name="lock" size={12} />
                          {t("notifications.settings.mandatory")}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-4">
                    {Object.entries(cat.channels).map(([channel, on]) => {
                      const info = channelInfo[channel];
                      const off = !info?.available;
                      return (
                        <Switch
                          key={channel}
                          icon={CHANNEL_ICON[channel]}
                          label={t(`notifications.channel.${channel}`)}
                          checked={on && !off}
                          disabled={cat.mandatory || off || save.isPending}
                          note={off ? t("notifications.settings.notAvailable") : null}
                          onChange={(next) => change(cat.key, channel, next)}
                        />
                      );
                    })}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )
      )}
    </div>
  );
}

/** Raasta kaam ka nahi to kyun: platform par band / email ya mobile nahi */
function ChannelNotes({ channels, contact }) {
  const { t } = useI18n();
  const missing = channels.filter((c) => c.available && !c.hasContact).map((c) => c.channel);
  if (!missing.length) return null;
  return (
    <p className="mt-3 flex items-start gap-2 rounded-theme bg-accent/15 px-3 py-2 text-xs">
      <Icon name="alert" size={14} className="mt-0.5 shrink-0" />
      {missing.includes("EMAIL") && !contact.email ? t("notifications.settings.noEmail") : t("notifications.settings.noPhone")}
    </p>
  );
}

/** Chalu / band button (role=switch): label + icon, mobile par bada touch area */
function Switch({ icon, label, checked, disabled, note, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`flex min-h-11 items-center justify-between gap-2 rounded-theme border px-3 py-2 text-left text-sm transition-colors disabled:cursor-not-allowed ${
        checked ? "border-primary bg-surface-tint" : "border-border bg-surface"
      } ${disabled ? "opacity-70" : "hover:border-primary"}`}
    >
      <span className="flex min-w-0 items-center gap-2">
        <Icon name={icon} size={16} className={checked ? "text-primary" : "text-muted"} />
        <span className="min-w-0">
          <span className="block truncate font-semibold">{label}</span>
          {note && <span className="block truncate text-[11px] text-muted">{note}</span>}
        </span>
      </span>
      <span aria-hidden className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${checked ? "bg-primary" : "bg-border"}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-surface shadow transition-all ${checked ? "left-4.5" : "left-0.5"}`} />
      </span>
    </button>
  );
}
