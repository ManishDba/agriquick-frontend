"use client";

import { DetailCard, ErrorBanner, SelectField, Switch, useNotify } from "@/components/ui";
import { isFeatureEnabled } from "@/config/features";
import { useAuth } from "@/modules/auth";
import { usePaymentConfig } from "@/modules/payments";
import { useCustomerApp, useSetCustomerFeature } from "@/modules/shops";
import { useI18n } from "@/i18n";
import { useReturnSettings, useSaveReturnSettings, useSetCod } from "../hooks/useReturnQueries";

const ADVANCE = [25, 50, 75, 0];

/** Shop ke chalu / band switch: dukaan se lena, cash on delivery, grahak se wapsi, supplier ko wapsi. Shop admin apni, super admin koi bhi shop. */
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
  const pickupOn = can("shop.update");
  const app = useCustomerApp(shopId, { enabled: pickupOn });
  const setApp = useSetCustomerFeature(shopId);
  const pickup = app.data?.items.find((i) => i.key === "shop_pickup" && i.available); // online dukaan band / purana server: row nahi
  if (!returnsOn && !codOn && !pickup) return null;

  const done = { onSuccess: () => notify.success(t("returns.rules.saved")), onError: notify.error };
  const pay = config.data;
  const setCod = (enabled, advancePercent) => cod.mutate({ shopId, enabled, advancePercent }, done);
  // COD chalu karte hi kam se kam 25% advance (online chalu ho to); neeche se badal sakte hain
  const advanceWhenOn = pay?.online.enabled ? pay.codAdvance?.min || 25 : 0;
  const rows = [
    pickup && { key: "pickup", checked: pickup.visible, busy: setApp.isPending, onChange: (visible) => setApp.mutate({ key: "shop_pickup", visible }, done) },
    codOn && {
      key: "cod",
      checked: pay?.cod,
      busy: cod.isPending || config.isPending,
      onChange: (enabled) => setCod(enabled, enabled ? advanceWhenOn : undefined),
      extra: pay?.cod && pay.codAdvance !== undefined && (
        <SelectField
          label={t("returns.rules.advance")}
          hint={t(pay.online.enabled ? "returns.rules.advanceHint" : "returns.rules.advanceOffline")}
          disabled={cod.isPending || !pay.online.enabled}
          value={pay.codAdvance?.min || 0}
          onChange={(e) => setCod(true, Number(e.target.value))}
          options={ADVANCE.map((p) => ({ value: p, label: p ? t("returns.rules.advanceOption", { percent: p }) : t("returns.rules.advanceNone") }))}
        />
      ),
    },
    returnsOn && { key: "sales", checked: settings.data?.salesEnabled, busy: save.isPending || settings.isPending, onChange: (salesEnabled) => save.mutate({ shopId, salesEnabled }, done) },
    returnsOn && { key: "purchases", checked: settings.data?.purchaseEnabled, busy: save.isPending || settings.isPending, onChange: (purchaseEnabled) => save.mutate({ shopId, purchaseEnabled }, done) },
  ].filter(Boolean);
  const error = settings.error || (codOn && config.error);

  return (
    <DetailCard title={t("returns.rules.title")} icon="settings">
      {error && <ErrorBanner error={error} onRetry={() => (settings.error ? settings.refetch() : config.refetch())} />}
      <ul className="divide-y divide-border">
        {rows.map((r) => (
          <li key={r.key} className="space-y-4 py-3 first:pt-0 last:pb-0">
            <div className="flex items-center justify-between gap-4">
            <span className="min-w-0">
              <span id={`rule-${r.key}`} className="block text-sm font-semibold">{t(`returns.rules.${r.key}`)}</span>
              <span className="block text-xs text-muted">{t(`returns.rules.${r.key}Hint`)}</span>
            </span>
            <Switch checked={r.checked} labelledBy={`rule-${r.key}`} disabled={r.busy || r.checked === undefined} onChange={r.onChange} />
            </div>
            {r.extra}
          </li>
        ))}
      </ul>
    </DetailCard>
  );
}
