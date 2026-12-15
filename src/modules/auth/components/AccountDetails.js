"use client";

import { useAuth } from "../context/AuthProvider";
import { useI18n } from "@/i18n";
import Icon from "@/components/ui/Icon";

// Login user ki jaankari (email, role, shop, permissions - sab backend se). Settings page par.
export default function AccountDetails() {
  const { user } = useAuth();
  const { t } = useI18n();
  if (!user) return null;

  const shopText = user.shop?.name || (user.shopId ? `#${user.shopId}` : user.role.scope === "platform" ? t("auth.dashboard.allShops") : "-");

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label={t("auth.dashboard.email")} value={user.email} />
        <Stat label={t("auth.dashboard.role")} value={`${user.role.name} (${user.role.scope})`} />
        <Stat label={t("auth.dashboard.shopLabel")} value={shopText} />
      </div>
      <details className="group rounded-card border border-border bg-surface p-4 shadow-card">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-semibold">
          <span>
            {t("auth.dashboard.permissions")} <span className="text-sm font-normal text-muted">({user.permissions.length})</span>
          </span>
          <Icon name="chevronDown" size={16} className="text-muted transition-transform group-open:rotate-180" />
        </summary>
        <p className="mt-1 text-sm text-muted">{t("auth.dashboard.permissionsHint")}</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {user.permissions.map((p) => (
            <li key={p} className="rounded-full bg-surface-tint px-3 py-1 font-mono text-xs text-primary">
              {p}
            </li>
          ))}
        </ul>
      </details>
    </div>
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
