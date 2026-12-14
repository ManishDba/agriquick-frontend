"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Badge, Button, ErrorBanner, Icon, PageHeader, SegmentedControl, SkeletonRows, TextField, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formErrors, formatMoney } from "@/lib/format";
import { useGeneral, useModules, usePlans, useSaveGeneral, useSetModule } from "../api";
import { adminHref } from "../config/panel";

// Platform settings (sirf super admin): aam settings, modules ka runtime switch, plans (subscription, future-ready).
export default function PlatformSettingsPage() {
  const { t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const wanted = useSearchParams().get("tab");
  const tab = ["general", "modules", "plans"].includes(wanted) ? wanted : "general";
  return (
    <div className="space-y-5">
      <Link href={adminHref.panel} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
        <Icon name="arrowLeft" size={16} />
        {t("admin.title")}
      </Link>
      <PageHeader title={t("admin.platform.title")} description={t("admin.platform.description")} />
      <SegmentedControl
        label={t("admin.platform.title")}
        value={tab}
        onChange={(v) => router.replace(`${pathname}?tab=${v}`, { scroll: false })}
        options={[
          { value: "general", label: t("admin.platform.tabs.general"), icon: "settings" },
          { value: "modules", label: t("admin.platform.tabs.modules"), icon: "power" },
          { value: "plans", label: t("admin.platform.tabs.plans"), icon: "rupee" },
        ]}
      />
      {tab === "general" && <General />}
      {tab === "modules" && <Modules />}
      {tab === "plans" && <Plans />}
    </div>
  );
}

function General() {
  const { t } = useI18n();
  const settings = useGeneral();
  if (settings.error) return <ErrorBanner error={settings.error} onRetry={() => settings.refetch()} />;
  if (settings.isPending) return <SkeletonRows rows={4} />;
  return <GeneralForm key={JSON.stringify(settings.data)} initial={settings.data} t={t} />;
}

function GeneralForm({ initial, t }) {
  const notify = useNotify();
  const save = useSaveGeneral();
  const [v, setV] = useState(initial);
  const { fields, rest } = formErrors(save.error, t);
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }));
  const submit = (e) => {
    e.preventDefault();
    const { platformName, supportEmail, supportPhone, defaultLanguage, allowShopSelfSignup, maintenanceMessage } = v;
    save.mutate({ platformName, supportEmail, supportPhone, defaultLanguage, allowShopSelfSignup, maintenanceMessage }, { onSuccess: () => notify.success(t("admin.platform.saved")), onError: (err) => !err.errors && notify.error(err) });
  };
  return (
    <form onSubmit={submit} className="grid max-w-3xl gap-4 rounded-card border border-border bg-surface p-4 shadow-card sm:grid-cols-2 sm:p-5" noValidate>
      {rest && <div className="sm:col-span-2"><ErrorBanner error={rest} /></div>}
      <TextField label={t("admin.platform.f.name")} value={v.platformName} maxLength={80} error={fields.platformName} onChange={set("platformName")} />
      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        {t("admin.platform.f.language")}
        <select value={v.defaultLanguage} onChange={set("defaultLanguage")} className="rounded-theme border border-border bg-surface px-3 py-2.5 text-sm">
          <option value="hi">हिंदी</option>
          <option value="en">English</option>
        </select>
      </label>
      <TextField label={t("admin.platform.f.email")} type="email" value={v.supportEmail} error={fields.supportEmail} onChange={set("supportEmail")} />
      <TextField label={t("admin.platform.f.phone")} inputMode="tel" value={v.supportPhone} error={fields.supportPhone} onChange={set("supportPhone")} />
      <div className="sm:col-span-2">
        <TextField label={t("admin.platform.f.maintenance")} hint={t("admin.platform.f.maintenanceHint")} value={v.maintenanceMessage} maxLength={200} error={fields.maintenanceMessage} onChange={set("maintenanceMessage")} />
      </div>
      <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2">
        <input type="checkbox" checked={Boolean(v.allowShopSelfSignup)} onChange={(e) => setV((x) => ({ ...x, allowShopSelfSignup: e.target.checked }))} className="h-4 w-4 accent-[var(--aq-primary)]" />
        {t("admin.platform.f.selfSignup")}
      </label>
      <div className="sm:col-span-2">
        <Button type="submit" icon="badgeCheck" loading={save.isPending}>
          {t("admin.platform.save")}
        </Button>
      </div>
    </form>
  );
}

function Modules() {
  const { t } = useI18n();
  const notify = useNotify();
  const modules = useModules();
  const set = useSetModule();
  if (modules.error) return <ErrorBanner error={modules.error} onRetry={() => modules.refetch()} />;
  if (modules.isPending) return <SkeletonRows rows={6} />;
  const toggle = (m) => set.mutate({ name: m.name, enabled: !m.enabled }, { onSuccess: () => notify.success(t(m.enabled ? "admin.modules.turnedOff" : "admin.modules.turnedOn", { name: t(`admin.moduleName.${m.name}`) })), onError: (e) => notify.error(e) });
  return (
    <section className="space-y-3">
      <p className="flex items-start gap-2 rounded-theme bg-accent/15 px-3 py-2 text-sm">
        <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
        {t("admin.modules.hint")}
      </p>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {modules.data.map((m) => {
          const name = t(`admin.moduleName.${m.name}`);
          return (
            <li key={m.name} className="flex items-center justify-between gap-3 rounded-card border border-border bg-surface p-3 shadow-card">
              <span className="min-w-0">
                <span className="block truncate font-semibold">{name.startsWith("admin.moduleName.") ? m.name : name}</span>
                <span className="mt-0.5 flex flex-wrap gap-1">
                  {m.core && <Badge tone="info">{t("admin.modules.core")}</Badge>}
                  {!m.envEnabled && <Badge tone="neutral">{t("admin.modules.envOff")}</Badge>}
                  {m.envEnabled && !m.core && <Badge tone={m.enabled ? "success" : "danger"}>{t(m.enabled ? "admin.modules.on" : "admin.modules.off")}</Badge>}
                </span>
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={m.enabled}
                aria-label={name}
                disabled={m.core || !m.envEnabled || set.isPending}
                onClick={() => toggle(m)}
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${m.enabled ? "bg-primary" : "bg-border"}`}
              >
                <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-surface shadow transition-all ${m.enabled ? "left-5.5" : "left-0.5"}`} />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Plans() {
  const { t, locale } = useI18n();
  const plans = usePlans();
  if (plans.error) return <ErrorBanner error={plans.error} onRetry={() => plans.refetch()} />;
  if (plans.isPending) return <SkeletonRows rows={3} />;
  return (
    <section className="space-y-3">
      <p className="text-sm text-muted">{t("admin.plans.hint")}</p>
      <ul className="grid gap-3 md:grid-cols-3">
        {plans.data.map((p) => (
          <li key={p.key} className="rounded-card border border-border bg-surface p-4 shadow-card">
            <p className="font-heading text-lg font-bold">{t(`admin.plans.name.${p.key}`)}</p>
            <p className="font-mono text-2xl font-bold">{p.priceMonthly ? formatMoney(p.priceMonthly, locale) : t("admin.plans.free")}</p>
            <p className="text-xs text-muted">{t("admin.plans.perMonth")}</p>
            <ul className="mt-3 space-y-1 text-sm">
              <li>{t("admin.plans.products", { count: p.limits.products ?? t("admin.plans.unlimited") })}</li>
              <li>{t("admin.plans.staff", { count: p.limits.staff ?? t("admin.plans.unlimited") })}</li>
            </ul>
            <p className="mt-3 text-sm font-semibold">{t("admin.plans.shops", { count: p.shops })}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
