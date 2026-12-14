"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Badge, DetailCard, DetailItem, EmptyState, ErrorBanner, Icon, PageHeader, SkeletonRows } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formatDate } from "@/lib/format";
import { useAuditLog } from "../hooks/useAudit";
import { ACTION_TONE, auditHref } from "../config/auditOptions";

// Ek log ki poori jaankari: kaun, kab, kahan se (IP, raasta, browser), kya badla (purana -> naya). Sirf padhna.
export default function AuditDetailsPage() {
  const { t } = useI18n();
  const id = Number(useSearchParams().get("id"));
  if (!Number.isInteger(id) || id < 1) return <EmptyState icon="history" title={t("errors.AUDIT_LOG_NOT_FOUND")} />;
  return <Details id={id} />;
}

const show = (v) => {
  if (v === null || v === undefined || v === "") return "—";
  if (typeof v === "object") return JSON.stringify(v, null, 2);
  return String(v);
};

function Details({ id }) {
  const { t, locale } = useI18n();
  const log = useAuditLog(id);

  return (
    <div className="space-y-5">
      <Link href={auditHref.list} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
        <Icon name="arrowLeft" size={16} />
        {t("audit.title")}
      </Link>
      {log.error && <ErrorBanner error={log.error} onRetry={() => log.refetch()} />}
      {log.isPending ? (
        <SkeletonRows rows={6} />
      ) : (
        log.data && <Body l={log.data} t={t} locale={locale} />
      )}
    </div>
  );
}

function Body({ l, t, locale }) {
  // Kya badla: update -> sirf badle field (purana / naya); create -> naye; delete -> purane; bulk -> jaisa hai
  const fields = l.changedFields?.length ? l.changedFields : Object.keys({ ...(l.oldValues || {}), ...(l.newValues || {}) });
  const isUpdate = l.operation === "update";
  return (
    <>
      <PageHeader title={l.summary || t(`audit.action.${l.action}`)} description={formatDate(l.createdAt, locale, true)} />
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={ACTION_TONE[l.action]}>{t(`audit.action.${l.action}`)}</Badge>
        <Badge tone="neutral">{t(`audit.module.${l.module}`)}</Badge>
        {l.operation && <Badge tone="neutral">{t(`audit.operation.${l.operation}`)}</Badge>}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <DetailCard title={t("audit.who")} icon="user">
          <dl className="grid gap-3 sm:grid-cols-2">
            <DetailItem label={t("audit.user")} value={l.user ? `${l.user.name || ""} (#${l.user.id})` : t("audit.system")} />
            <DetailItem label={t("audit.role")} value={l.user?.role ? t(`dashboard.role.${l.user.role}`) : null} emptyText="—" />
            <DetailItem label={t("audit.shopLabel")} value={l.shopId ? `#${l.shopId}` : null} emptyText={t("audit.platform")} />
            <DetailItem label={t("audit.time")} value={formatDate(l.createdAt, locale, true)} />
          </dl>
        </DetailCard>
        <DetailCard title={t("audit.where")} icon="globe">
          <dl className="grid gap-3 sm:grid-cols-2">
            <DetailItem label="IP" value={l.ip} mono emptyText="—" />
            <DetailItem label={t("audit.request")} value={l.method && l.path ? `${l.method} ${l.path}` : null} mono emptyText="—" />
            <DetailItem label={t("audit.record")} value={l.entity ? `${l.entity}${l.recordId ? ` #${l.recordId}` : ""}` : null} mono emptyText="—" />
            <DetailItem label={t("audit.requestId")} value={l.requestId} mono emptyText="—" />
          </dl>
          {l.userAgent && <p className="mt-3 break-all text-xs text-muted">{l.userAgent}</p>}
        </DetailCard>
      </div>

      <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        <h2 className="border-b border-border px-4 py-3 font-heading text-base font-semibold">{t("audit.changes")}</h2>
        {!fields.length ? (
          <p className="px-4 py-6 text-center text-sm text-muted">{t("audit.noChanges")}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-max text-sm">
              <thead className="bg-surface-muted/60 text-xs text-muted">
                <tr>
                  <th scope="col" className="px-3 py-2 text-left font-semibold">{t("audit.field")}</th>
                  {(isUpdate || l.oldValues) && <th scope="col" className="px-3 py-2 text-left font-semibold">{t("audit.oldValue")}</th>}
                  {(isUpdate || l.newValues) && <th scope="col" className="px-3 py-2 text-left font-semibold">{t("audit.newValue")}</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {fields.map((f) => (
                  <tr key={f} className="align-top">
                    <th scope="row" className="whitespace-nowrap px-3 py-2 text-left font-mono text-xs font-semibold">{f}</th>
                    {(isUpdate || l.oldValues) && <td className="max-w-md whitespace-pre-wrap break-words px-3 py-2 font-mono text-xs text-danger/90">{show(l.oldValues?.[f])}</td>}
                    {(isUpdate || l.newValues) && <td className="max-w-md whitespace-pre-wrap break-words px-3 py-2 font-mono text-xs text-success">{show(l.newValues?.[f])}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="border-t border-border px-4 py-2 text-xs text-muted">{t("audit.redactedNote")}</p>
      </section>
    </>
  );
}
