"use client";

import { useAuth } from "../context/AuthProvider";
import { useI18n } from "@/i18n";

// Dashboard par login user ki jaankari (role, shop, permissions - sab backend se)
export default function AccountSummary({ titleKey, descriptionKey }) {
  const { user } = useAuth();
  const { t } = useI18n();
  if (!user) return null;

  const shopText = user.shopId
    ? `#${user.shopId}`
    : user.role.scope === "platform"
      ? t("auth.dashboard.allShops")
      : "-";

  return (
    <section className="space-y-6">
      <div>
        <p className="text-sm font-semibold text-secondary">{user.role.name}</p>
        <h1 className="mt-1 font-heading text-3xl font-bold tracking-tight">{t(titleKey)}</h1>
        {descriptionKey && <p className="mt-2 text-muted">{t(descriptionKey)}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label={t("auth.dashboard.email")} value={user.email} />
        <Stat label={t("auth.dashboard.role")} value={`${user.role.name} (${user.role.scope})`} />
        <Stat label={t("auth.dashboard.shop")} value={shopText} />
      </div>

      <div className="rounded-card border border-border bg-surface p-5 shadow-card">
        <h2 className="font-heading text-lg font-semibold">{t("auth.dashboard.permissions")}</h2>
        <p className="mt-1 text-sm text-muted">{t("auth.dashboard.permissionsHint")}</p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {user.permissions.map((p) => (
            <li key={p} className="rounded-full bg-surface-tint px-3 py-1 font-mono text-xs text-primary">
              {p}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-card border border-border bg-surface p-4 shadow-card">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1 truncate font-semibold" title={value}>
        {value}
      </p>
    </div>
  );
}
