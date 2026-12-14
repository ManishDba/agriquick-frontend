"use client";

import { useState } from "react";
import Link from "next/link";
import { Badge, Button, EmptyState, ErrorBanner, Icon, PageHeader, Pagination, SkeletonRows, TextAreaField, TextField, useNotify } from "@/components/ui";
import { ShopFilterSelect } from "@/modules/shops";
import { useI18n } from "@/i18n";
import { formatDate, formErrors } from "@/lib/format";
import { useAnnouncements, useAnnounce } from "../api";
import { adminHref } from "../config/panel";

const ROLES = ["CUSTOMER", "SHOP_ADMIN", "DELIVERY_PARTNER"];
const CHANNELS = ["IN_APP", "EMAIL", "SMS", "WHATSAPP"];

// Ghoshna (announcement): chune logon ko (role + shop) app / email / SMS / WhatsApp se - har user ki apni pasand laagu.
export default function AnnouncementsPage() {
  const { t, locale } = useI18n();
  const notify = useNotify();
  const [page, setPage] = useState(1);
  const list = useAnnouncements(page);
  const send = useAnnounce();
  const [v, setV] = useState({ title: "", message: "", roles: ["CUSTOMER"], channels: ["IN_APP"], shopId: "" });
  const { fields, rest } = formErrors(send.error, t);
  const toggle = (k, x) => setV((s) => ({ ...s, [k]: s[k].includes(x) ? s[k].filter((y) => y !== x) : [...s[k], x] }));
  const submit = (e) => {
    e.preventDefault();
    send.mutate({ ...v, shopId: v.shopId || null }, {
      onSuccess: (d) => {
        notify.success(t("admin.announce.sent", { count: d.announcement.recipients }));
        setV((s) => ({ ...s, title: "", message: "" }));
      },
      onError: (err) => !err.errors && notify.error(err),
    });
  };

  return (
    <div className="space-y-5">
      <Link href={adminHref.panel} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
        <Icon name="arrowLeft" size={16} />
        {t("admin.title")}
      </Link>
      <PageHeader title={t("admin.announce.title")} description={t("admin.announce.description")} />
      <form onSubmit={submit} className="grid gap-4 rounded-card border border-border bg-surface p-4 shadow-card sm:p-5 lg:grid-cols-2" noValidate>
        {rest && <div className="lg:col-span-2"><ErrorBanner error={rest} /></div>}
        <div className="space-y-4">
          <TextField label={t("admin.announce.f.title")} required value={v.title} maxLength={120} error={fields.title} onChange={(e) => setV((s) => ({ ...s, title: e.target.value }))} />
          <TextAreaField label={t("admin.announce.f.message")} required rows={5} value={v.message} maxLength={1000} error={fields.message} onChange={(e) => setV((s) => ({ ...s, message: e.target.value }))} />
        </div>
        <div className="space-y-4">
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">{t("admin.announce.f.roles")}</legend>
            <div className="flex flex-wrap gap-2">{ROLES.map((r) => <Chip key={r} checked={v.roles.includes(r)} onToggle={() => toggle("roles", r)} label={t(`dashboard.role.${r}`)} />)}</div>
            {fields.roles && <p className="mt-1 text-xs font-semibold text-danger">{fields.roles}</p>}
          </fieldset>
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">{t("admin.announce.f.channels")}</legend>
            <div className="flex flex-wrap gap-2">{CHANNELS.map((c) => <Chip key={c} checked={v.channels.includes(c)} onToggle={() => toggle("channels", c)} label={t(`notifications.channel.${c}`)} />)}</div>
            <p className="mt-1 text-xs text-muted">{t("admin.announce.f.channelsHint")}</p>
          </fieldset>
          <div>
            <p className="mb-1.5 text-sm font-semibold">{t("admin.announce.f.shop")}</p>
            <ShopFilterSelect value={v.shopId} onChange={(id) => setV((s) => ({ ...s, shopId: id }))} />
          </div>
          <Button type="submit" icon="send" loading={send.isPending}>
            {t("admin.announce.send")}
          </Button>
        </div>
      </form>

      <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        <h2 className="border-b border-border px-4 py-3 font-heading text-base font-semibold">{t("admin.announce.history")}</h2>
        {list.error && <div className="p-4"><ErrorBanner error={list.error} onRetry={() => list.refetch()} /></div>}
        {list.isPending ? (
          <SkeletonRows rows={3} />
        ) : !list.data?.announcements.length ? (
          <EmptyState icon="send" title={t("admin.announce.empty")} />
        ) : (
          <ul className="divide-y divide-border">
            {list.data.announcements.map((a) => (
              <li key={a.id} className="px-4 py-3">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{a.title}</span>
                  {a.roles.map((r) => <Badge key={r} tone="neutral">{t(`dashboard.role.${r}`)}</Badge>)}
                  <Badge tone="info">{t("admin.announce.recipients", { count: a.recipients })}</Badge>
                </p>
                <p className="mt-0.5 line-clamp-2 text-sm text-muted">{a.message}</p>
                <p className="text-xs text-muted">{formatDate(a.createdAt, locale, true)}{a.shopId && ` · ${t("audit.shop", { id: a.shopId })}`}{a.createdBy && ` · ${a.createdBy.name}`}</p>
              </li>
            ))}
          </ul>
        )}
        <Pagination pagination={list.data?.pagination} onPageChange={setPage} disabled={list.isPlaceholderData} />
      </section>
    </div>
  );
}

function Chip({ checked, onToggle, label }) {
  return (
    <label className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${checked ? "border-primary bg-surface-tint text-primary" : "border-border bg-surface"}`}>
      <input type="checkbox" className="sr-only" checked={checked} onChange={onToggle} />
      {label}
    </label>
  );
}
