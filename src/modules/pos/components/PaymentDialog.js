"use client";

import { useEffect, useState } from "react";
import { Button, Dialog, ErrorBanner, Icon, SearchSelect, SelectField, TextField } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formErrors, formatMoney } from "@/lib/format";
import { useKhataAccounts } from "@/modules/khata";
import { METHOD_ICON, REFERENCE_REQUIRED } from "@/modules/payments";

const ACCOUNT_TYPE = { UPI: "UPI", CARD: "BANK", BANK_TRANSFER: "BANK", CASH: "CASH" };
const toNumber = (v) => Number(String(v || "").replace(/,/g, "")) || 0;
const round = (v) => Math.round(v * 100) / 100;
const cleanAmount = (v) => v.replace(/[^\d.]/g, "");

/**
 * Paisa lena. Tareeke = shop ki payment settings (backend). onSubmit(body, { change }) - body = POST /pos/sales ka hissa.
 *   CASH: kitna mila -> kitna wapas (sirf dikhane ke liye; darj hamesha bill ki rakam)
 *   UDHAAR: kuch abhi + baaki khata mein (khata chuno ya naam + mobile se naya)
 *   ONLINE: Razorpay (bill pehle banta hai, phir payment)
 */
export default function PaymentDialog({ total, config, shopId, busy, error, onSubmit, onClose }) {
  const { t, locale } = useI18n();
  const money = (v) => formatMoney(v, locale);
  const methods = [...config.methods, ...(config.online ? ["ONLINE"] : [])];
  const [method, setMethod] = useState(methods[0]);
  const [form, setForm] = useState({ received: "", transactionId: "", accountId: "", paidNow: "", paidMethod: config.methods.find((m) => m !== "UDHAAR") || "", name: "", phone: "", village: "" });
  const [khata, setKhata] = useState(null);
  const { fields, rest } = formErrors(error, t);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const free = total === 0; // poori chhoot: paisa nahi lena
  const udhaar = method === "UDHAAR";
  const paidNow = udhaar ? round(toNumber(form.paidNow)) : 0;
  const payingBy = udhaar ? form.paidMethod : method; // abhi ka paisa kis tareeke se
  const takesMoney = !free && method !== "ONLINE" && (!udhaar || paidNow > 0);
  const change = !udhaar && method === "CASH" ? round(toNumber(form.received) - total) : 0;
  const tooLittle = method === "CASH" && !udhaar && form.received !== "" && change < 0;
  const tooMuchNow = udhaar && paidNow >= total;
  const accounts = config.accounts.filter((a) => a.type === ACCOUNT_TYPE[payingBy]);
  const payIndexError = (key) => fields[`payments.0.${key}`];
  const known = ["customer.name", "customer.phone", "customer.khataAccountId", "payments.0.transactionId", "payments.0.accountId", "payments.0.amount"];
  const other = rest || (Object.keys(fields).some((k) => !known.includes(k)) ? error : null);

  const submit = (e) => {
    e.preventDefault();
    if (busy || (!free && (tooLittle || tooMuchNow || !method))) return;
    const entry = (m, amount) => ({ method: m, amount, transactionId: form.transactionId.trim() || undefined, accountId: form.accountId ? Number(form.accountId) : undefined });
    let payments = [];
    if (!free && udhaar) payments = [...(paidNow > 0 ? [entry(form.paidMethod, paidNow)] : []), { method: "UDHAAR", amount: round(total - paidNow) }];
    else if (!free && method !== "ONLINE") payments = [entry(method, total)];
    onSubmit(
      { online: !free && method === "ONLINE", payments, customer: khata && udhaar ? { khataAccountId: khata.value } : { name: form.name, phone: form.phone, village: form.village } },
      { change: Math.max(0, change) },
    );
  };

  return (
    <Dialog
      open
      onClose={busy ? () => {} : onClose}
      title={t("pos.pay.title")}
      footer={
        <Button type="submit" form="pos-payment-form" icon={method === "ONLINE" && !free ? "globe" : "badgeCheck"} loading={busy} disabled={!free && (tooLittle || tooMuchNow || !method)} className="w-full sm:min-h-12 sm:text-base">
          {free ? t("pos.pay.saveBill") : t(method === "ONLINE" ? "pos.pay.startOnline" : udhaar ? "pos.pay.saveUdhaar" : "pos.pay.confirm", { amount: money(udhaar ? total - paidNow : total) })}
        </Button>
      }
    >
      <form id="pos-payment-form" noValidate onSubmit={submit} className="space-y-5">
        <div className="rounded-card bg-surface-tint px-4 py-3 text-center">
          <p className="text-xs font-semibold text-muted">{t("pos.pay.total")}</p>
          <p className="font-heading text-3xl font-bold tabular-nums">{money(total)}</p>
        </div>
        <ErrorBanner error={other} />

        {!free && (
          <div role="radiogroup" aria-label={t("pos.pay.method")} className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {methods.map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={method === m}
                onClick={() => {
                  setMethod(m);
                  setForm((f) => ({ ...f, accountId: "" }));
                }}
                className={`flex min-h-14 touch-manipulation items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm font-semibold transition-colors ${method === m ? "border-primary bg-surface-tint text-primary ring-2 ring-primary/20" : "border-border bg-surface hover:border-primary"}`}
              >
                <Icon name={METHOD_ICON[m]} size={20} />
                {t(m === "ONLINE" ? "pos.pay.online" : `payments.method.${m}`)}
              </button>
            ))}
          </div>
        )}
        {!free && !methods.length && <p className="text-sm text-danger">{t("pos.pay.noMethods")}</p>}

        {!free && method === "CASH" && (
          <div className="space-y-2">
            <TextField label={t("pos.pay.received")} inputMode="decimal" autoComplete="off" placeholder={String(total)} value={form.received} onChange={(e) => setForm((f) => ({ ...f, received: cleanAmount(e.target.value) }))} error={tooLittle ? t("pos.pay.lessThanTotal") : undefined} className="font-mono text-lg" />
            {change > 0 && (
              <p role="status" className="flex items-center justify-between rounded-theme bg-accent/25 px-4 py-2.5 font-semibold">
                {t("pos.pay.change")} <span className="font-mono text-lg tabular-nums">{money(change)}</span>
              </p>
            )}
          </div>
        )}
        {method === "ONLINE" && !free && <p className="rounded-theme bg-surface-muted px-3 py-2 text-sm">{t("pos.pay.onlineHint")}</p>}

        {udhaar && !free && (
          <div className="space-y-4">
            <KhataPicker shopId={shopId} selected={khata} onSelect={setKhata} error={fields["customer.khataAccountId"]} />
            {!khata && <CustomerFields form={form} set={set} fields={fields} required />}
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label={t("pos.pay.paidNow")}
                inputMode="decimal"
                autoComplete="off"
                placeholder="0"
                value={form.paidNow}
                onChange={(e) => setForm((f) => ({ ...f, paidNow: cleanAmount(e.target.value) }))}
                error={tooMuchNow ? t("pos.pay.paidNowTooMuch") : payIndexError("amount")}
                className="font-mono"
              />
              {paidNow > 0 && (
                <SelectField label={t("pos.pay.paidBy")} value={form.paidMethod} onChange={set("paidMethod")} options={config.methods.filter((m) => m !== "UDHAAR").map((m) => ({ value: m, label: t(`payments.method.${m}`) }))} />
              )}
            </div>
          </div>
        )}

        {takesMoney && payingBy !== "CASH" && (
          <TextField label={t("payments.fields.transactionId")} required={REFERENCE_REQUIRED.includes(payingBy)} maxLength={100} autoComplete="off" value={form.transactionId} onChange={set("transactionId")} hint={t(`payments.record.refHint.${payingBy}`)} error={payIndexError("transactionId")} />
        )}
        {takesMoney && accounts.length > 1 && (
          <SelectField
            label={t("payments.fields.account")}
            value={form.accountId}
            onChange={set("accountId")}
            error={payIndexError("accountId")}
            options={[{ value: "", label: t("payments.record.defaultAccount") }, ...accounts.map((a) => ({ value: String(a.id), label: [a.label, a.upiId || a.accountNumber].filter(Boolean).join(" · ") }))]}
          />
        )}

        {(free || !udhaar) && (
          <details className="rounded-theme border border-border" open={Boolean(fields["customer.name"] || fields["customer.phone"]) || undefined}>
            <summary className="flex min-h-12 cursor-pointer items-center px-3 text-sm font-semibold">{t("pos.pay.customerOptional")}</summary>
            <div className="border-t border-border p-3">
              <CustomerFields form={form} set={set} fields={fields} />
            </div>
          </details>
        )}
      </form>
    </Dialog>
  );
}

function CustomerFields({ form, set, fields, required = false }) {
  const { t } = useI18n();
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <TextField label={t("pos.pay.name")} required={required} maxLength={150} autoComplete="off" value={form.name} onChange={set("name")} error={fields["customer.name"]} />
      <TextField rule="phone" label={t("pos.pay.phone")} required={required} type="tel" inputMode="tel" maxLength={16} autoComplete="off" value={form.phone} onChange={set("phone")} error={fields["customer.phone"]} className="font-mono" />
      {required && <TextField label={t("pos.pay.village")} maxLength={100} autoComplete="off" value={form.village} onChange={set("village")} />}
    </div>
  );
}

/** Purana khata: naam / mobile / gaon se khoj, kitna baaki hai wo bhi */
function KhataPicker({ shopId, selected, onSelect, error }) {
  const { t, locale } = useI18n();
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const id = setTimeout(() => setSearch(query.trim()), 300);
    return () => clearTimeout(id);
  }, [query]);
  const accounts = useKhataAccounts({ shopId, search, status: "active", limit: 10 });
  return (
    <SearchSelect
      label={t("pos.pay.khata")}
      hint={t("pos.pay.khataHint")}
      error={error}
      query={query}
      onQueryChange={setQuery}
      options={(accounts.data?.accounts || []).map((a) => ({
        value: a.id,
        label: a.name,
        description: [a.phone, a.village].filter(Boolean).join(" · "),
        badge: a.balance.outstanding > 0 ? t("pos.pay.due", { amount: formatMoney(a.balance.outstanding, locale) }) : undefined,
      }))}
      loading={accounts.isFetching}
      selected={selected}
      onSelect={onSelect}
      onClear={() => onSelect(null)}
      placeholder={t("pos.pay.khataPlaceholder")}
      emptyText={t("pos.pay.khataEmpty")}
    />
  );
}
