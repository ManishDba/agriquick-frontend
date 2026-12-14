"use client";

import Link from "next/link";
import { ErrorBanner, Icon, PageHeader } from "@/components/ui";
import { isFeatureEnabled } from "@/config/features";
import { StatTile } from "@/modules/reports";
import { useI18n } from "@/i18n";
import { useOverview } from "../api";
import { PANEL_GROUPS, adminHref } from "../config/panel";

// Super Admin panel: upar platform ki ginti (shops, users, shikayat, offers, fail sandesh, activity, band modules),
// neeche saare admin kaam groups mein (maujooda pages + naye). Analytics / charts: Admin dashboard + Reports.
export default function AdminPanelPage() {
  const { t } = useI18n();
  const overview = useOverview();
  const o = overview.data;
  const badge = (key) => {
    if (!o) return null;
    if (key === "shops") return o.shops.suspended ? t("admin.badge.suspended", { count: o.shops.suspended }) : null;
    if (key === "complaints" && o.complaints) return (o.complaints.OPEN || 0) + (o.complaints.IN_PROGRESS || 0) ? t("admin.badge.open", { count: (o.complaints.OPEN || 0) + (o.complaints.IN_PROGRESS || 0) }) : null;
    if (key === "outbox") return o.failedMessages ? t("admin.badge.failed", { count: o.failedMessages }) : null;
    if (key === "modules") return o.modules.off ? t("admin.badge.off", { count: o.modules.off }) : null;
    return null;
  };

  return (
    <div className="space-y-6">
      <PageHeader title={t("admin.title")} description={t("admin.description")} />
      {overview.error && <ErrorBanner error={overview.error} onRetry={() => overview.refetch()} />}
      {o && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatTile icon="store" label={t("admin.kpi.shops")} value={o.shops.active} sub={t("admin.kpi.shopsSub", { total: o.shops.total, suspended: o.shops.suspended, inactive: o.shops.inactive })} warn={o.shops.suspended > 0} />
          <StatTile icon="users" label={t("admin.kpi.users")} value={Object.values(o.users).reduce((a, b) => a + b, 0)} sub={t("admin.kpi.usersSub", { admins: o.users.SHOP_ADMIN || 0, customers: o.users.CUSTOMER || 0 })} />
          {o.complaints && <StatTile icon="alert" label={t("admin.kpi.complaints")} value={(o.complaints.OPEN || 0) + (o.complaints.IN_PROGRESS || 0)} sub={t("admin.kpi.complaintsSub", { resolved: o.complaints.RESOLVED || 0 })} warn={(o.complaints.OPEN || 0) > 0} />}
          {o.activity24h !== null && <StatTile icon="history" label={t("admin.kpi.activity")} value={o.activity24h} sub={t("admin.kpi.activitySub")} />}
        </div>
      )}
      {PANEL_GROUPS.map((g) => {
        const items = g.items.filter((i) => !i.feature || isFeatureEnabled(i.feature));
        if (!items.length) return null;
        return (
          <section key={g.key} aria-labelledby={`panel-${g.key}`} className="space-y-3">
            <h2 id={`panel-${g.key}`} className="font-heading text-lg font-semibold">
              {t(`admin.group.${g.key}`)}
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {items.map((i) => (
                <li key={i.key}>
                  <Link href={i.href} className="flex h-full items-start gap-3 rounded-card border border-border bg-surface p-4 shadow-card transition-colors hover:border-primary">
                    <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-tint text-primary">
                      <Icon name={i.icon} size={20} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{t(`admin.item.${i.key}.title`)}</span>
                      <span className="block text-sm text-muted">{t(`admin.item.${i.key}.desc`)}</span>
                      {badge(i.key) && <span className="mt-1 inline-block rounded-full bg-danger-container px-2 py-0.5 text-xs font-semibold text-danger">{badge(i.key)}</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <p className="text-xs text-muted">
        {t("admin.analyticsHint")}{" "}
        <Link href="/dashboard/admin" className="font-semibold text-primary hover:underline">
          {t("admin.toDashboard")}
        </Link>
        {" · "}
        <Link href={adminHref.platform} className="font-semibold text-primary hover:underline">
          {t("admin.item.platform.title")}
        </Link>
      </p>
    </div>
  );
}
