"use client";

import { SegmentedControl, SelectField } from "@/components/ui";
import { useI18n } from "@/i18n";
import { REFUND_METHODS } from "../config/returnOptions";

// Grahak ka paisa kaise lautega: refund (tareeka + kis khate se) ya khate mein jama. Nayi wapsi aur dobara refund dono mein.
const ACCOUNT_TYPE = { UPI: "UPI", CARD: "BANK", BANK_TRANSFER: "BANK", CASH: "CASH" };

export const emptySettlement = { settlement: "refund", method: "CASH", accountId: "" };
/** Form -> API */
export const settlementBody = (v) => (v.settlement === "khata" ? { settlement: "khata" } : { settlement: "refund", method: v.method, accountId: v.accountId ? Number(v.accountId) : undefined });

export default function SettlementFields({ value, onChange, canUseKhata, online = true, accounts = [], fields = {} }) {
  const { t } = useI18n();
  const set = (changes) => onChange({ ...value, ...changes });
  const options = accounts.filter((a) => a.type === ACCOUNT_TYPE[value.method]);
  return (
    <div className="space-y-3">
      <SegmentedControl
        label={t("returns.settle.label")}
        value={value.settlement}
        onChange={(settlement) => set({ settlement })}
        className="flex w-full [&>button]:flex-1"
        options={[
          { value: "refund", label: t("returns.settle.refund"), icon: "wallet" },
          ...(canUseKhata ? [{ value: "khata", label: t("returns.settle.khata"), icon: "book" }] : []),
        ]}
      />
      {fields.settlement && <p data-field-error className="text-xs text-danger">{fields.settlement}</p>}
      {value.settlement === "refund" ? (
        <>
          <SelectField
            label={t("returns.settle.method")}
            value={value.method}
            onChange={(e) => set({ method: e.target.value, accountId: "" })}
            options={REFUND_METHODS.filter((m) => m !== "ONLINE" || online).map((m) => ({ value: m, label: t(m === "ONLINE" ? "returns.settle.online" : `payments.method.${m}`) }))}
            hint={t(value.method === "ONLINE" ? "returns.settle.onlineHint" : "returns.settle.manualHint")}
            error={fields.method}
          />
          {options.length > 0 && (
            <SelectField
              label={t("returns.settle.account")}
              value={value.accountId}
              onChange={(e) => set({ accountId: e.target.value })}
              placeholder={t("payments.record.defaultAccount")}
              options={options.map((a) => ({ value: a.id, label: a.label }))}
              error={fields.accountId}
            />
          )}
        </>
      ) : (
        <p className="text-xs text-muted">{t("returns.settle.khataHint")}</p>
      )}
      {!canUseKhata && value.settlement === "refund" && <p className="text-xs text-muted">{t("returns.settle.noKhata")}</p>}
    </div>
  );
}
