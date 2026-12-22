"use client";

import { useState } from "react";
import Link from "next/link";
import { Badge, Button, ErrorBanner, Icon, SelectField, SkeletonRows, TextField, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formErrors } from "@/lib/format";
import { MANUAL_METHODS } from "../config/paymentOptions";
import { paymentHref } from "../config/navigation";
import { useSaveShopPaymentSettings, useShopPaymentSettings, useTestShopGateway } from "../hooks/usePaymentQueries";

// Super Admin: is shop ke bhugtan ke tareeke - grahak checkout (COD / online), dukaan par darj hone wale,
// UPI, aur online gateway (.env wala / shop ka apna Razorpay / band). Secret kabhi wapas nahi aata ("saved ••••1234").
export default function ShopPaymentSettingsCard({ shopId }) {
  const query = useShopPaymentSettings(shopId);
  const { t } = useI18n();
  return (
    <section aria-labelledby="shop-payments" className="rounded-card border border-border bg-surface p-4 shadow-card sm:p-5">
      <h2 id="shop-payments" className="flex items-center gap-2 font-heading text-lg font-semibold sm:text-base">
        <Icon name="wallet" size={18} className="text-primary" />
        {t("payments.shop.title")}
      </h2>
      <p className="mt-1 text-sm text-muted">{t("payments.shop.description")}</p>
      <div className="mt-4">
        {query.isPending ? (
          <SkeletonRows rows={4} />
        ) : query.error ? (
          <ErrorBanner error={query.error} onRetry={() => query.refetch()} />
        ) : (
          <SettingsForm key={query.data.settings.updatedAt || "new"} data={query.data} shopId={shopId} />
        )}
      </div>
    </section>
  );
}

const toForm = (s) => ({
  checkoutCod: s.checkoutCod,
  checkoutOnline: s.checkoutOnline,
  counterMethods: s.counterMethods,
  upiId: s.upiId || "",
  upiName: s.upiName || "",
  provider: s.gateway.provider,
  keyId: s.gateway.keyId || "",
  keySecret: "",
  webhookSecret: "",
});

function SettingsForm({ data, shopId }) {
  const { t } = useI18n();
  const notify = useNotify();
  const save = useSaveShopPaymentSettings();
  const test = useTestShopGateway();
  const s = data.settings;
  const [form, setForm] = useState(() => toForm(s));
  const [result, setResult] = useState(null);
  const { fields, rest } = formErrors(save.error || test.error, t);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const toggleMethod = (m) => setForm((f) => ({ ...f, counterMethods: f.counterMethods.includes(m) ? f.counterMethods.filter((x) => x !== m) : [...f.counterMethods, m] }));
  const gatewayBody = () => ({ provider: form.provider, keyId: form.keyId.trim(), keySecret: form.keySecret.trim(), webhookSecret: form.webhookSecret.trim() });

  const submit = (e) => {
    e.preventDefault();
    save.mutate(
      {
        shopId,
        checkoutCod: form.checkoutCod,
        checkoutOnline: form.checkoutOnline,
        counterMethods: MANUAL_METHODS.filter((m) => form.counterMethods.includes(m)),
        upiId: form.upiId.trim(),
        upiName: form.upiName.trim(),
        gateway: gatewayBody(),
      },
      { onSuccess: () => notify.success(t("payments.shop.saved")), onError: (err) => !err.errors && notify.error(err) },
    );
  };
  const runTest = () => {
    setResult(null);
    test.mutate({ shopId, ...gatewayBody() }, { onSuccess: setResult, onError: notify.error });
  };
  const secretField = (key) => {
    const state = s.gateway.provider === "razorpay" ? s.gateway.secrets[key] : null;
    return (
      <TextField
        label={t(`payments.shop.${key}`)}
        type="password"
        autoComplete="new-password"
        value={form[key]}
        placeholder={state?.saved ? t("payments.shop.secretSaved", { hint: state.hint }) : ""}
        hint={state?.saved ? t("payments.shop.secretKeep") : t("payments.shop.secretHint")}
        error={fields[`gateway.${key}`]}
        onChange={set(key)}
      />
    );
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      {rest && <ErrorBanner error={rest} />}

      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-semibold">{t("payments.shop.checkout")}</legend>
        {["checkoutCod", "checkoutOnline"].map((k) => (
          <label key={k} className="flex items-start gap-2 text-sm">
            <input type="checkbox" checked={form[k]} onChange={set(k)} className="mt-0.5 h-4 w-4 accent-[var(--aq-primary)]" />
            <span>
              <span className="block font-semibold">{t(`payments.shop.${k}`)}</span>
              <span className="block text-xs text-muted">{t(`payments.shop.${k}Hint`)}</span>
            </span>
          </label>
        ))}
        {fields.checkoutCod && <p className="text-xs text-danger">{fields.checkoutCod}</p>}
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold">{t("payments.shop.counter")}</legend>
        <div className="flex flex-wrap gap-2">
          {MANUAL_METHODS.map((m) => {
            const on = form.counterMethods.includes(m);
            return (
              <button
                key={m}
                type="button"
                role="checkbox"
                aria-checked={on}
                onClick={() => toggleMethod(m)}
                className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface text-muted hover:border-primary"}`}
              >
                {t(`payments.method.${m}`)}
              </button>
            );
          })}
        </div>
        {fields.counterMethods && <p className="mt-1 text-xs text-danger">{fields.counterMethods}</p>}
      </fieldset>

      <p className="flex flex-wrap items-center gap-2 rounded-theme bg-surface-tint px-3 py-2 text-sm">
        <Icon name="book" size={16} className="text-primary" />
        {t("payments.shop.accountsHint")}
        <Link href={paymentHref.accounts} className="font-semibold text-primary hover:underline">
          {t("payments.accounts.nav")}
        </Link>
      </p>

      <fieldset className="space-y-3 rounded-theme border border-border p-3">
        <legend className="px-1 text-sm font-semibold">{t("payments.shop.gateway")}</legend>
        <SelectField
          label={t("payments.shop.provider")}
          value={form.provider}
          onChange={(e) => {
            setResult(null);
            setForm((f) => ({ ...f, provider: e.target.value, keySecret: "", webhookSecret: "" }));
          }}
          options={[
            { value: "inherit", label: t("payments.shop.providerInherit", { name: s.gateway.envGateway || t("payments.shop.none") }) },
            { value: "razorpay", label: t("payments.shop.providerRazorpay") },
            { value: "off", label: t("payments.shop.providerOff") },
          ]}
        />
        {form.provider === "razorpay" && (
          <>
            <TextField label={t("payments.shop.keyId")} placeholder="rzp_live_xxxxxxxx" value={form.keyId} onChange={set("keyId")} error={fields["gateway.keyId"]} />
            {secretField("keySecret")}
            {secretField("webhookSecret")}
            {s.webhookUrl && (
              <p className="break-all text-xs text-muted">
                {t("payments.shop.webhookUrl")} <code className="font-mono">{s.webhookUrl}</code>
              </p>
            )}
          </>
        )}
        {!s.encryptionReady && form.provider === "razorpay" && <p className="rounded-theme bg-danger-container px-3 py-2 text-xs text-danger">{t("payments.shop.noKey")}</p>}
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" variant="secondary" icon="refresh" loading={test.isPending} onClick={runTest} disabled={form.provider === "off"}>
            {t("payments.shop.test")}
          </Button>
          {result && (
            <Badge tone={result.ok ? "success" : "danger"}>{result.ok ? t("payments.shop.testOk", { gateway: result.gateway }) : t("payments.shop.testFail", { error: result.error || "" })}</Badge>
          )}
        </div>
      </fieldset>

      <p className="text-xs text-muted">
        {t("payments.shop.effective")}{" "}
        <strong>
          {[data.effective.cod && t("payments.shop.checkoutCod"), data.effective.online.enabled && t("payments.shop.onlineVia", { gateway: data.effective.online.gateway })]
            .filter(Boolean)
            .join(" · ") || "-"}
        </strong>
      </p>
      <div className="flex justify-end">
        <Button type="submit" icon="badgeCheck" loading={save.isPending}>
          {t("payments.shop.save")}
        </Button>
      </div>
    </form>
  );
}
