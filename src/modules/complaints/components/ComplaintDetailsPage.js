"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Badge, Button, EmptyState, ErrorBanner, Icon, PageHeader, SkeletonRows, TextAreaField, controlClass, useNotify } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { orderHref } from "@/modules/orders/config/navigation";
import { useI18n } from "@/i18n";
import { formatDate, formErrors } from "@/lib/format";
import { useComplaint, useReply, useUpdateComplaint } from "../api";
import { PRIORITIES, PRIORITY_TONE, STATUSES, STATUS_TONE, complaintsHref } from "../config/options";

// Ek shikayat: vivaran + baatcheet (staff ka internal note sirf staff ko), jawab, haalat / priority (staff),
// customer band kar sakta hai.
export default function ComplaintDetailsPage() {
  const { t } = useI18n();
  const id = Number(useSearchParams().get("id"));
  if (!Number.isInteger(id) || id < 1) return <EmptyState icon="alert" title={t("errors.COMPLAINT_NOT_FOUND")} />;
  return <Details id={id} />;
}

function Details({ id }) {
  const { t, locale } = useI18n();
  const { user, can } = useAuth();
  const notify = useNotify();
  const complaint = useComplaint(id);
  const reply = useReply();
  const update = useUpdateComplaint();
  const [message, setMessage] = useState("");
  const [internal, setInternal] = useState(false);
  const staff = user.role.scope === "platform" || can("complaint.manage");
  const c = complaint.data;
  const err = formErrors(reply.error, t).fields;

  const send = (e) => {
    e.preventDefault();
    reply.mutate({ id, message: message.trim(), internal: staff && internal }, { onSuccess: () => { setMessage(""); setInternal(false); notify.success(t("complaints.sent")); }, onError: (er) => !er.errors && notify.error(er) });
  };
  const change = (body, msg) => update.mutate({ id, ...body }, { onSuccess: () => notify.success(t(msg)), onError: (er) => notify.error(er) });

  return (
    <div className="space-y-5">
      <Link href={complaintsHref.list} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
        <Icon name="arrowLeft" size={16} />
        {t(staff ? "complaints.title" : "complaints.titleMine")}
      </Link>
      {complaint.error && <ErrorBanner error={complaint.error} onRetry={() => complaint.refetch()} />}
      {complaint.isPending ? (
        <SkeletonRows rows={6} />
      ) : (
        c && (
          <>
            <PageHeader title={c.subject} description={`${c.number} · ${formatDate(c.createdAt, locale, true)}`} />
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={STATUS_TONE[c.status]}>{t(`complaints.status.${c.status}`)}</Badge>
              {staff && <Badge tone={PRIORITY_TONE[c.priority]}>{t(`complaints.priority.${c.priority}`)}</Badge>}
              <Badge tone="neutral">{t(`complaints.category.${c.category}`)}</Badge>
              {c.order && (
                <Link href={orderHref.details(c.order.id)} className="text-sm font-semibold text-primary hover:underline">
                  #{c.order.orderNumber}
                </Link>
              )}
              <span className="text-sm text-muted">· {c.shop?.name}</span>
              {staff && c.customer && <span className="text-sm text-muted">· {c.customer.name} {c.customer.phone && <span className="font-mono">({c.customer.phone})</span>}</span>}
            </div>

            {staff && (
              <section className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4 shadow-card sm:flex-row sm:flex-wrap sm:items-end">
                <label className="flex flex-col gap-1 text-xs font-semibold">
                  {t("complaints.statusLabel")}
                  <select value={c.status} disabled={update.isPending} onChange={(e) => change({ status: e.target.value }, "complaints.updated")} className={`${controlClass} border-border sm:w-44`}>
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {t(`complaints.status.${s}`)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-xs font-semibold">
                  {t("complaints.priority.label")}
                  <select value={c.priority} disabled={update.isPending} onChange={(e) => change({ priority: e.target.value }, "complaints.updated")} className={`${controlClass} border-border sm:w-36`}>
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {t(`complaints.priority.${p}`)}
                      </option>
                    ))}
                  </select>
                </label>
              </section>
            )}

            <section className="rounded-card border border-border bg-surface p-4 shadow-card sm:p-5">
              <h2 className="mb-2 font-heading text-base font-semibold">{t("complaints.problem")}</h2>
              <p className="whitespace-pre-line text-sm">{c.description}</p>
            </section>

            <section className="space-y-3">
              <h2 className="font-heading text-base font-semibold">{t("complaints.conversation")}</h2>
              {!c.messages.length && <p className="text-sm text-muted">{t("complaints.noMessages")}</p>}
              <ol className="space-y-3">
                {c.messages.map((m) => (
                  <li key={m.id} className={`max-w-2xl rounded-card border p-3 text-sm shadow-card ${m.internal ? "border-accent bg-accent/10" : m.fromCustomer ? "border-border bg-surface" : "ml-auto border-primary/40 bg-surface-tint"}`}>
                    <p className="mb-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                      <span className="font-semibold text-text">{m.fromCustomer ? (staff ? m.author?.name || t("complaints.customer") : t("complaints.you")) : m.author?.name || t("complaints.support")}</span>
                      {m.internal && <Badge tone="warning">{t("complaints.internal")}</Badge>}
                      <span>{formatDate(m.createdAt, locale, true)}</span>
                    </p>
                    <p className="whitespace-pre-line">{m.message}</p>
                  </li>
                ))}
              </ol>
              {c.status !== "CLOSED" ? (
                <form onSubmit={send} className="space-y-2 rounded-card border border-border bg-surface p-4 shadow-card" noValidate>
                  <TextAreaField label={t("complaints.replyLabel")} rows={3} maxLength={2000} value={message} error={err.message} onChange={(e) => setMessage(e.target.value)} />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {staff ? (
                      <label className="flex items-center gap-2 text-sm">
                        <input type="checkbox" checked={internal} onChange={(e) => setInternal(e.target.checked)} className="h-4 w-4 accent-[var(--aq-primary)]" />
                        {t("complaints.internalHint")}
                      </label>
                    ) : (
                      <span />
                    )}
                    <div className="flex gap-2">
                      {!staff && (
                        <Button variant="secondary" loading={update.isPending} onClick={() => change({ status: "CLOSED" }, "complaints.closed")}>
                          {t("complaints.close")}
                        </Button>
                      )}
                      <Button type="submit" icon="send" loading={reply.isPending} disabled={!message.trim()}>
                        {t("complaints.send")}
                      </Button>
                    </div>
                  </div>
                </form>
              ) : (
                <p className="rounded-card border border-dashed border-border p-4 text-center text-sm text-muted">{t("complaints.closedNote")}</p>
              )}
            </section>
          </>
        )
      )}
    </div>
  );
}
