"use client";

import { DetailCard, ErrorBanner, SkeletonRows, Switch, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { useSetShopModule, useShopModules } from "../api";
import { moduleAbout, moduleName } from "../moduleName";

/** Super admin: is shop ko kaunse modules mile (toggle dabate hi save). Band = menu + API dono; data nahi mitta. */
export default function ShopModulesCard({ shopId }) {
  const { t } = useI18n();
  const notify = useNotify();
  const query = useShopModules(shopId);
  const set = useSetShopModule(shopId);
  const nameOf = (m) => moduleName(t, m);
  const note = (m) => {
    if (!m.platformOn) return t("admin.shopModules.offEverywhere");
    if (m.on && m.needs.length) return t("admin.shopModules.needs", { names: m.needs.map(nameOf).join(", ") });
    return moduleAbout(t, m.name);
  };
  const toggle = (m, enabled) =>
    set.mutate(
      { name: m.name, enabled },
      { onSuccess: () => notify.success(t(enabled ? "admin.modules.turnedOn" : "admin.modules.turnedOff", { name: nameOf(m.name) })), onError: notify.error }
    );

  return (
    <DetailCard title={t("admin.shopModules.title")} icon="power">
      <p className="-mt-2 mb-3 text-sm text-muted">{t("admin.shopModules.hint")}</p>
      {query.error ? (
        <ErrorBanner error={query.error} onRetry={() => query.refetch()} />
      ) : query.isPending ? (
        <SkeletonRows rows={6} />
      ) : (
        <ul className="grid gap-x-8 sm:grid-cols-2">
          {query.data.modules.map((m) => (
            <li key={m.name} className="flex items-center justify-between gap-3 border-b border-border py-2">
              <span className="min-w-0">
                <span id={`shop-module-${m.name}`} className="block text-sm font-semibold">{nameOf(m.name)}</span>
                <span className="block text-xs text-muted">{note(m)}</span>
              </span>
              {/* Zaroori module band ho to band dikhe; chalu karne par wo bhi saath chalu */}
              <Switch checked={m.enabled} labelledBy={`shop-module-${m.name}`} disabled={!m.platformOn || set.isPending} onChange={(enabled) => toggle(m, enabled)} />
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-muted">{t("admin.shopModules.always")}</p>
    </DetailCard>
  );
}
