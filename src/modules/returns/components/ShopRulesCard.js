"use client";

import { DetailCard, ErrorBanner, Switch, useNotify } from "@/components/ui";
import { isFeatureEnabled } from "@/config/features";
import { useAuth } from "@/modules/auth";
import { usePaymentConfig } from "@/modules/payments";
import { useI18n } from "@/i18n";
import { useReturnSettings, useSaveReturnSettings, useSetCod } from "../hooks/useReturnQueries";

/** Shop ke chalu / band switch: cash on delivery, grahak se wapsi, supplier ko wapsi. Shop admin apni, super admin koi bhi shop. */
export default function ShopRulesCard({ shopId }) {
  const { t } = useI18n();
  const notify = useNotify();
  const { can } = useAuth();
  const returnsOn = isFeatureEnabled("returns") && can("return.manage");
  const codOn = isFeatureEnabled("payments") && can("payment.manage");
  const settings = useReturnSettings(shopId, { enabled: returnsOn });
  const config = usePaymentConfig(shopId);
  const save = useSaveReturnSettings();
  const cod = useSetCod();
  if (!returnsOn && !codOn) return null;

  const done = { onSuccess: () => notify.success(t("returns.rules.saved")), onError: notify.error };
  const rows = [
    codOn && { key: "cod", checked: config.data?.cod, busy: cod.isPending || config.isPending, onChange: (enabled) => cod.mutate({ shopId, enabled }, done) },
    returnsOn && { key: "sales", checked: settings.data?.salesEnabled, busy: save.isPending || settings.isPending, onChange: (salesEnabled) => save.mutate({ shopId, salesEnabled }, done) },
    returnsOn && { key: "purchases", checked: settings.data?.purchaseEnabled, busy: save.isPending || settings.isPending, onChange: (purchaseEnabled) => save.mutate({ shopId, purchaseEnabled }, done) },
  ].filter(Boolean);
  const error = settings.error || (codOn && config.error);

  return (
    <DetailCard title={t("returns.rules.title")} icon="settings">
      {error && <ErrorBanner error={error} onRetry={() => (settings.error ? settings.refetch() : config.refetch())} />}
      <ul className="divide-y divide-border">
        {rows.map((r) => (
          <li key={r.key} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
            <span className="min-w-0">
              <span id={`rule-${r.key}`} className="block text-sm font-semibold">{t(`returns.rules.${r.key}`)}</span>
              <span className="block text-xs text-muted">{t(`returns.rules.${r.key}Hint`)}</span>
            </span>
            <Switch checked={r.checked} labelledBy={`rule-${r.key}`} disabled={r.busy || r.checked === undefined} onChange={r.onChange} />
          </li>
        ))}
      </ul>
    </DetailCard>
  );
}
