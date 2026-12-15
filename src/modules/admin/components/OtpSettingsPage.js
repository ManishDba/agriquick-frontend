"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Badge, Button, ConfirmDialog, ErrorBanner, Icon, PageHeader, SelectField, SkeletonRows, TextField, controlClass, useNotify } from "@/components/ui";
import { useShops } from "@/modules/shops";
import { useI18n } from "@/i18n";
import { formErrors } from "@/lib/format";
import { useOtpSettings, useResetShopOtp, useSaveOtpSettings, useSendTestOtp, useTestOtpConnection } from "../api";
import { adminHref } from "../config/panel";

// Login OTP settings (sirf super admin): global default + shop-wise.
// Channels (email / SMS / WhatsApp), pehla + fallback channel, har channel ka provider + credentials.
// Secret kabhi browser mein wapas nahi aata: sirf "saved ••••1234"; khaali chhoda = purana hi rahega.
const CHANNEL_ICON = { email: "mail", sms: "smartphone", whatsapp: "whatsapp" };
const INHERIT = "inherit";

export default function OtpSettingsPage() {
  const { t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const shopId = useSearchParams().get("shop") || "";
  const shops = useShops({ status: "active", limit: 100 });
  const settings = useOtpSettings(shopId);
  const setShop = (id) => router.replace(id ? `${pathname}?shop=${id}` : pathname, { scroll: false });

  return (
    <div className="space-y-5">
      <Link href={adminHref.panel} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
        <Icon name="arrowLeft" size={16} />
        {t("admin.title")}
      </Link>
      <PageHeader title={t("admin.otp.title")} description={t("admin.otp.description")} />

      <section className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4 shadow-card sm:flex-row sm:items-end sm:justify-between sm:p-5">
        <label className="flex flex-col gap-1.5 text-sm font-semibold sm:w-80">
          {t("admin.otp.scope")}
          <select value={shopId} onChange={(e) => setShop(e.target.value)} className={`${controlClass} border-border`}>
            <option value="">{t("admin.otp.global")}</option>
            {(shops.data?.shops || []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        {settings.data?.overrides?.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted">{t("admin.otp.customShops")}</span>
            {settings.data.overrides.map((o) => (
              <button key={o.shopId} type="button" onClick={() => setShop(String(o.shopId))} className="rounded-full bg-surface-muted px-3 py-1 font-semibold hover:text-primary">
                {o.name || `#${o.shopId}`}
                {o.inheritGlobal ? ` · ${t("admin.otp.usesGlobal")}` : ""}
              </button>
            ))}
          </div>
        )}
      </section>

      {settings.error && <ErrorBanner error={settings.error} onRetry={() => settings.refetch()} />}
      {settings.isPending && <SkeletonRows rows={6} />}
      {settings.data && <OtpSettingsForm key={`${shopId}:${settings.data.settings.updatedAt}`} data={settings.data} shopId={shopId} />}
    </div>
  );
}

/** Saved settings -> form ki shakal (secrets hamesha khaali: sirf naya likha hua jaata hai) */
const toForm = (s) => ({
  inheritGlobal: s.inheritGlobal,
  enabledChannels: s.enabledChannels?.length ? s.enabledChannels : ["email"],
  preferredChannel: s.preferredChannel || "email",
  fallbackChannel: s.fallbackChannel || "",
  providers: Object.fromEntries(Object.entries(s.providers).map(([ch, p]) => [ch, { provider: p.provider, config: { ...p.config }, secrets: {} }])),
});

/** Ek channel ka provider body (test / save) - sirf us provider ke fields */
const providerBody = (catalog, channel, p) => {
  if (p.provider === INHERIT) return { provider: INHERIT };
  const def = catalog[channel].find((d) => d.name === p.provider);
  const config = {};
  const secrets = {};
  for (const f of def?.fields || []) {
    if (f.secret) secrets[f.key] = p.secrets[f.key] || "";
    else config[f.key] = p.config[f.key] ?? f.default ?? "";
  }
  return { provider: p.provider, config, secrets };
};

function OtpSettingsForm({ data, shopId }) {
  const { t } = useI18n();
  const notify = useNotify();
  const save = useSaveOtpSettings();
  const reset = useResetShopOtp();
  const [form, setForm] = useState(() => toForm(data.settings));
  const [confirmReset, setConfirmReset] = useState(false);
  const { fields, rest } = formErrors(save.error, t);
  const isShop = Boolean(shopId);
  const channelLabel = (c) => t(`admin.otp.channel.${c}`);

  const toggleChannel = (c) =>
    setForm((f) => {
      const enabled = f.enabledChannels.includes(c) ? f.enabledChannels.filter((x) => x !== c) : [...f.enabledChannels, c];
      const preferredChannel = enabled.includes(f.preferredChannel) ? f.preferredChannel : enabled[0] || "";
      const fallbackChannel = enabled.includes(f.fallbackChannel) && f.fallbackChannel !== preferredChannel ? f.fallbackChannel : "";
      return { ...f, enabledChannels: enabled, preferredChannel, fallbackChannel };
    });
  const setProvider = (channel, patch) => setForm((f) => ({ ...f, providers: { ...f.providers, [channel]: { ...f.providers[channel], ...patch } } }));

  const submit = (e) => {
    e.preventDefault();
    const body = form.inheritGlobal
      ? { shopId: shopId || undefined, inheritGlobal: true }
      : {
          shopId: shopId || undefined,
          inheritGlobal: false,
          enabledChannels: form.enabledChannels,
          preferredChannel: form.preferredChannel,
          fallbackChannel: form.fallbackChannel || null,
          providers: Object.fromEntries(data.channels.map((c) => [c, providerBody(data.catalog, c, form.providers[c])])),
        };
    save.mutate(body, { onSuccess: () => notify.success(t("admin.otp.saved")), onError: (err) => !err.errors && notify.error(err) });
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      {!data.encryptionReady && (
        <p role="alert" className="flex items-start gap-2 rounded-theme bg-danger-container px-4 py-3 text-sm text-danger">
          <Icon name="alert" size={18} className="mt-0.5 shrink-0" />
          {t("admin.otp.noKey")}
        </p>
      )}
      {rest && <ErrorBanner error={rest} />}

      <EffectiveSummary effective={data.effective} channelLabel={channelLabel} />

      {isShop && (
        <section className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4 shadow-card sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" checked={form.inheritGlobal} onChange={(e) => setForm((f) => ({ ...f, inheritGlobal: e.target.checked }))} className="mt-0.5 h-4 w-4 accent-[var(--aq-primary)]" />
            <span>
              <span className="block font-semibold">{t("admin.otp.inheritGlobal")}</span>
              <span className="block text-muted">{t("admin.otp.inheritHint", { shop: data.shop?.name || "" })}</span>
            </span>
          </label>
          {data.settings.saved && (
            <Button type="button" variant="ghost" icon="refresh" onClick={() => setConfirmReset(true)}>
              {t("admin.otp.reset")}
            </Button>
          )}
        </section>
      )}

      {!form.inheritGlobal && (
        <>
          <section className="space-y-4 rounded-card border border-border bg-surface p-4 shadow-card sm:p-5">
            <h2 className="font-heading text-lg font-semibold">{t("admin.otp.channels")}</h2>
            <fieldset>
              <legend className="mb-2 text-sm font-semibold">{t("admin.otp.enabled")}</legend>
              <div className="flex flex-wrap gap-2">
                {data.channels.map((c) => {
                  const on = form.enabledChannels.includes(c);
                  return (
                    <label key={c} className={`flex cursor-pointer items-center gap-2 rounded-theme border px-3 py-2 text-sm font-semibold ${on ? "border-primary bg-surface-tint text-primary" : "border-border text-muted"}`}>
                      <input type="checkbox" checked={on} onChange={() => toggleChannel(c)} className="h-4 w-4 accent-[var(--aq-primary)]" />
                      <Icon name={CHANNEL_ICON[c]} size={16} />
                      {channelLabel(c)}
                    </label>
                  );
                })}
              </div>
              {fields.enabledChannels && <p className="mt-1 text-sm text-danger">{fields.enabledChannels}</p>}
            </fieldset>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                label={t("admin.otp.preferred")}
                hint={t("admin.otp.preferredHint")}
                value={form.preferredChannel}
                error={fields.preferredChannel}
                onChange={(e) => setForm((f) => ({ ...f, preferredChannel: e.target.value, fallbackChannel: f.fallbackChannel === e.target.value ? "" : f.fallbackChannel }))}
                options={form.enabledChannels.map((c) => ({ value: c, label: channelLabel(c) }))}
              />
              <SelectField
                label={t("admin.otp.fallback")}
                hint={t("admin.otp.fallbackHint")}
                value={form.fallbackChannel}
                error={fields.fallbackChannel}
                onChange={(e) => setForm((f) => ({ ...f, fallbackChannel: e.target.value }))}
                options={[{ value: "", label: t("admin.otp.noFallback") }, ...form.enabledChannels.filter((c) => c !== form.preferredChannel).map((c) => ({ value: c, label: channelLabel(c) }))]}
              />
            </div>
          </section>

          <div className="grid gap-5 xl:grid-cols-3">
            {data.channels.map((c) => (
              <ProviderCard
                key={c}
                channel={c}
                enabled={form.enabledChannels.includes(c)}
                value={form.providers[c]}
                saved={data.settings.providers[c]}
                catalog={data.catalog[c]}
                effective={data.effective.providers[c]}
                isShop={isShop}
                shopId={shopId}
                errors={fields}
                onChange={(patch) => setProvider(c, patch)}
                body={() => providerBody(data.catalog, c, form.providers[c])}
              />
            ))}
          </div>
        </>
      )}

      <div className="flex justify-end">
        <Button type="submit" icon="badgeCheck" loading={save.isPending}>
          {t("admin.otp.save")}
        </Button>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title={t("admin.otp.resetTitle")}
        message={t("admin.otp.resetMessage", { shop: data.shop?.name || "" })}
        confirmLabel={t("admin.otp.reset")}
        onClose={() => setConfirmReset(false)}
        onConfirm={async () => {
          await reset.mutateAsync(shopId);
          notify.success(t("admin.otp.resetDone"));
        }}
      />
    </form>
  );
}

function EffectiveSummary({ effective, channelLabel }) {
  const { t } = useI18n();
  const sourceLabel = (s) => (s === "env" ? t("admin.otp.source.env") : s === "global" ? t("admin.otp.source.global") : s === "draft" ? t("admin.otp.source.draft") : t("admin.otp.source.shop"));
  return (
    <section aria-labelledby="otp-effective" className="rounded-card border border-border bg-surface-muted p-4 sm:p-5">
      <h2 id="otp-effective" className="text-sm font-semibold">
        {t("admin.otp.effective")} <span className="font-normal text-muted">· {sourceLabel(effective.source)}</span>
      </h2>
      <ul className="mt-3 flex flex-wrap gap-2 text-sm">
        {effective.enabledChannels.map((c) => {
          const p = effective.providers[c];
          return (
            <li key={c} className="flex items-center gap-2 rounded-theme bg-surface px-3 py-2 shadow-card">
              <Icon name={CHANNEL_ICON[c]} size={16} />
              <span className="font-semibold">{channelLabel(c)}</span>
              {c === effective.preferredChannel && <Badge tone="success">{t("admin.otp.first")}</Badge>}
              {c === effective.fallbackChannel && <Badge>{t("admin.otp.backup")}</Badge>}
              <span className="text-muted">
                {p.provider || "—"} · {sourceLabel(p.source)}
              </span>
              <span className={p.ready ? "text-success" : "text-danger"}>{p.ready ? t("admin.otp.ready") : t("admin.otp.notReady")}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function ProviderCard({ channel, enabled, value, saved, catalog, effective, isShop, shopId, errors, onChange, body }) {
  const { t } = useI18n();
  const notify = useNotify();
  const testConnection = useTestOtpConnection();
  const sendTest = useSendTestOtp();
  const [to, setTo] = useState("");
  const [result, setResult] = useState(null); // { ok, error } | { sent, to }
  const def = catalog.find((d) => d.name === value.provider);
  const prefix = `providers.${channel}`;
  const savedHere = saved.provider === value.provider;
  const isPhone = channel !== "email";

  const runTest = () => {
    setResult(null);
    testConnection.mutate({ shopId: shopId || undefined, channel, ...body() }, { onSuccess: setResult, onError: notify.error });
  };
  const runSend = () => {
    setResult(null);
    sendTest.mutate({ shopId: shopId || undefined, channel, to, ...body() }, { onSuccess: setResult, onError: (err) => setResult({ ok: false, error: err.params?.error || err.message, code: err.code }) });
  };
  const sendErrors = formErrors(sendTest.error, t).fields;

  return (
    <section aria-labelledby={`otp-${channel}`} className={`flex flex-col gap-4 rounded-card border bg-surface p-4 shadow-card sm:p-5 ${enabled ? "border-border" : "border-dashed border-border opacity-80"}`}>
      <header className="flex items-center justify-between gap-2">
        <h2 id={`otp-${channel}`} className="flex items-center gap-2 font-heading text-lg font-semibold">
          <Icon name={CHANNEL_ICON[channel]} size={20} />
          {t(`admin.otp.channel.${channel}`)}
        </h2>
        {!enabled && <Badge>{t("admin.otp.off")}</Badge>}
      </header>

      <SelectField
        label={t("admin.otp.provider")}
        value={value.provider}
        error={errors[`${prefix}.provider`]}
        onChange={(e) => onChange({ provider: e.target.value, secrets: {} })}
        options={[{ value: INHERIT, label: isShop ? t("admin.otp.inheritShop") : t("admin.otp.inheritEnv") }, ...catalog.map((d) => ({ value: d.name, label: d.devOnly ? `${d.label} · ${t("admin.otp.devOnly")}` : d.label }))]}
      />

      {def?.fields.map((f) => {
        const error = errors[`${prefix}.${f.secret ? "secrets" : "config"}.${f.key}`];
        const label = t(`admin.otp.field.${f.key}`);
        if (f.type === "boolean") {
          return (
            <label key={f.key} className="flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={Boolean(value.config[f.key] ?? f.default)} onChange={(e) => onChange({ config: { ...value.config, [f.key]: e.target.checked } })} className="h-4 w-4 accent-[var(--aq-primary)]" />
              {label}
            </label>
          );
        }
        if (f.secret) {
          const state = savedHere ? saved.secrets[f.key] : null;
          return (
            <TextField
              key={f.key}
              label={label}
              type="password"
              autoComplete="new-password"
              required={f.required && !state?.saved}
              value={value.secrets[f.key] || ""}
              placeholder={state?.saved ? t("admin.otp.secretSaved", { hint: state.hint }) : ""}
              hint={state?.saved ? t("admin.otp.secretKeep") : t("admin.otp.secretHint")}
              error={error}
              onChange={(e) => onChange({ secrets: { ...value.secrets, [f.key]: e.target.value } })}
            />
          );
        }
        return (
          <TextField
            key={f.key}
            label={label}
            required={f.required}
            type={f.type === "number" ? "number" : f.type === "email" ? "email" : "text"}
            inputMode={f.type === "phone" ? "tel" : f.type === "number" ? "numeric" : undefined}
            value={value.config[f.key] ?? f.default ?? ""}
            maxLength={f.type === "number" ? undefined : f.max}
            hint={t(`admin.otp.fieldHint.${f.key}`) === `admin.otp.fieldHint.${f.key}` ? undefined : t(`admin.otp.fieldHint.${f.key}`)}
            error={error}
            onChange={(e) => onChange({ config: { ...value.config, [f.key]: e.target.value } })}
          />
        );
      })}

      {value.provider === INHERIT && (
        <p className="text-sm text-muted">
          {t("admin.otp.inheritNow", { provider: effective.provider || "—" })}{" "}
          <span className={effective.ready ? "text-success" : "text-danger"}>{effective.ready ? t("admin.otp.ready") : t("admin.otp.notReady")}</span>
        </p>
      )}

      <div className="mt-auto space-y-3 border-t border-border pt-4">
        <Button type="button" variant="secondary" size="sm" icon="refresh" loading={testConnection.isPending} onClick={runTest}>
          {t("admin.otp.testConnection")}
        </Button>
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <TextField label={t("admin.otp.testTo")} type={isPhone ? "tel" : "email"} inputMode={isPhone ? "tel" : "email"} value={to} placeholder={isPhone ? "98XXXXXXXX" : "name@example.com"} error={sendErrors.to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <Button type="button" variant="secondary" size="sm" icon="send" loading={sendTest.isPending} disabled={!to.trim()} onClick={runSend}>
            {t("admin.otp.sendTest")}
          </Button>
        </div>
        <div aria-live="polite" className="empty:hidden">
          {result && (
            <p className={`flex items-start gap-2 rounded-theme px-3 py-2 text-sm ${result.ok || result.sent ? "bg-success-container text-success" : "bg-danger-container text-danger"}`}>
              <Icon name={result.ok || result.sent ? "badgeCheck" : "alert"} size={16} className="mt-0.5 shrink-0" />
              {result.sent ? t("admin.otp.testSent", { to: result.to, provider: result.provider }) : result.ok ? t("admin.otp.connected", { provider: result.provider || "" }) : t("admin.otp.failed", { error: result.error || "" })}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
