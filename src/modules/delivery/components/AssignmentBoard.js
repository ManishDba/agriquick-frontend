"use client";

import { useState } from "react";
import Link from "next/link";
import { Badge, Button, EmptyState, ErrorBanner, Icon, PageHeader, Pagination, SkeletonRows, controlClass } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { ShopFilterSelect } from "@/modules/shops";
import { orderHref } from "@/modules/orders/config/navigation";
import { useI18n } from "@/i18n";
import { formatDate, formatMoney } from "@/lib/format";
import { useAssignmentBoard, useAssignments } from "../hooks/useDeliveryQueries";
import { ASSIGNMENT_STATUSES, ASSIGNMENT_TONE } from "../config/deliveryOptions";
import { AssignDialog, UnassignDialog } from "./AssignmentDialogs";

const TABS = ["unassigned", "pending", "accepted", "history"];

// Assignment board (shop): khaali orders -> partner ko do; jawab ka intezaar; maane hue / nikle hue; itihaas.
// Har 30 second taaza (partner ka jawab apne aap dikhe).
export default function AssignmentBoard() {
  const { t, locale } = useI18n();
  const { user: me } = useAuth();
  const isPlatform = me.role.scope === "platform";
  const [shopId, setShopId] = useState("");
  const [tab, setTab] = useState("unassigned");
  const [dialog, setDialog] = useState(null); // { type: "assign" | "unassign", order, currentPartnerId? }
  const board = useAssignmentBoard({ shopId: isPlatform ? shopId : "" });
  const b = board.data;
  const money = (v) => formatMoney(v, locale);

  const cards = b && [
    { key: "unassigned", icon: "package", value: b.counts.unassigned, tone: b.counts.unassigned ? "text-danger" : "" },
    { key: "pending", icon: "history", value: b.counts.pending },
    { key: "accepted", icon: "badgeCheck", value: b.counts.accepted },
    { key: "outForDelivery", icon: "truck", value: b.counts.outForDelivery },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={t("delivery.board.title")} description={t("delivery.board.description")} />
      {isPlatform && (
        <div className="max-w-xs">
          <ShopFilterSelect value={shopId} onChange={setShopId} />
        </div>
      )}
      {board.error && <ErrorBanner error={board.error} onRetry={() => board.refetch()} />}
      {cards && (
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {cards.map((c) => (
            <div key={c.key} className="rounded-card border border-border bg-surface p-4 shadow-card">
              <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
                <Icon name={c.icon} size={14} />
                {t(`delivery.board.counts.${c.key}`)}
              </dt>
              <dd className={`mt-1 font-heading text-2xl font-bold tabular-nums ${c.tone || ""}`}>{c.value}</dd>
            </div>
          ))}
        </dl>
      )}

      <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        <div role="tablist" aria-label={t("delivery.board.tabs")} className="flex gap-2 overflow-x-auto border-b border-border p-3">
          {TABS.map((x) => (
            <button
              key={x}
              type="button"
              role="tab"
              aria-selected={tab === x}
              onClick={() => setTab(x)}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold ${tab === x ? "bg-primary text-primary-foreground" : "bg-surface-muted text-muted hover:text-text"}`}
            >
              {t(`delivery.board.tab.${x}`)}
              {b && x !== "history" && <span className="font-mono text-xs opacity-80">{x === "accepted" ? b.accepted.length : b.counts[x]}</span>}
            </button>
          ))}
        </div>

        {tab === "history" ? (
          <AssignmentHistory shopId={isPlatform ? shopId : ""} />
        ) : board.isPending ? (
          <SkeletonRows />
        ) : tab === "unassigned" ? (
          !b.unassigned.length ? (
            <EmptyState icon="badgeCheck" title={t("delivery.board.empty.unassigned")} />
          ) : (
            <ul className="divide-y divide-border">
              {b.unassigned.map((o) => (
                <OrderRow key={o.id} order={o} money={money} locale={locale}>
                  {o.lastRejection && (
                    <p className="text-xs text-danger">
                      {o.lastRejection.type === "failed"
                        ? t("delivery.board.failedBy", { name: o.lastRejection.partner, reason: [t(`delivery.track.failure.${o.lastRejection.failureReason}`), o.lastRejection.reason].filter(Boolean).join(": ") })
                        : t("delivery.board.rejectedBy", { name: o.lastRejection.partner, reason: o.lastRejection.reason })}
                    </p>
                  )}
                  <Button size="sm" icon="send" onClick={() => setDialog({ type: "assign", order: o })}>
                    {t("delivery.assign.assign")}
                  </Button>
                </OrderRow>
              ))}
            </ul>
          )
        ) : (
          (() => {
            const list = tab === "pending" ? b.pending : b.accepted;
            if (!list.length) return <EmptyState icon="badgeCheck" title={t(`delivery.board.empty.${tab}`)} />;
            return (
              <ul className="divide-y divide-border">
                {list.map((a) => (
                  <OrderRow key={a.id} order={a.order} money={money} locale={locale}>
                    <p className="text-xs">
                      <span className="font-semibold">{a.partner?.name}</span>
                      {a.partner?.phone && (
                        <a href={`tel:${a.partner.phone}`} className="ml-1 font-mono text-primary hover:underline">
                          {a.partner.phone}
                        </a>
                      )}
                      <span className="block text-muted">
                        {t(tab === "pending" ? "delivery.board.waitingSince" : "delivery.board.acceptedAt", { date: formatDate(tab === "pending" ? a.assignedAt : a.respondedAt || a.assignedAt, locale, true) })}
                      </span>
                    </p>
                    {a.order?.status !== "OUT_FOR_DELIVERY" && (
                      <span className="flex gap-1">
                        <Button size="sm" variant="secondary" onClick={() => setDialog({ type: "assign", order: a.order, currentPartnerId: a.partner?.id })}>
                          {t("delivery.assign.change")}
                        </Button>
                        <Button size="sm" variant="ghost" icon="close" aria-label={t("delivery.assign.remove")} onClick={() => setDialog({ type: "unassign", order: a.order })} />
                      </span>
                    )}
                  </OrderRow>
                ))}
              </ul>
            );
          })()
        )}
      </section>

      {dialog?.type === "assign" && <AssignDialog order={dialog.order} currentPartnerId={dialog.currentPartnerId} onClose={() => setDialog(null)} />}
      {dialog?.type === "unassign" && <UnassignDialog order={dialog.order} onClose={() => setDialog(null)} />}
    </div>
  );
}

const ORDER_TONE = { CONFIRMED: "info", PROCESSING: "info", READY: "success", OUT_FOR_DELIVERY: "warning" };

function OrderRow({ order, money, locale, children }) {
  const { t } = useI18n();
  const a = order.deliveryAddress || {};
  return (
    <li className="flex flex-col gap-2 px-4 py-3 md:flex-row md:items-center md:gap-4">
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2">
          <Link href={orderHref.details(order.id)} className="font-mono text-sm font-semibold text-primary hover:underline">
            #{order.orderNumber}
          </Link>
          <Badge tone={ORDER_TONE[order.status] || "neutral"}>{t(`orders.status.${order.status}`)}</Badge>
          <span className="font-mono text-xs tabular-nums">{money(order.grandTotal)}</span>
        </p>
        <p className="truncate text-sm">{order.contactName}</p>
        <p className="truncate text-xs text-muted">
          <Icon name="mapPin" size={12} className="mr-1 inline" />
          {[a.address, a.city, a.pincode].filter(Boolean).join(", ")} · {formatDate(order.createdAt, locale, true)}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 md:justify-end">{children}</div>
    </li>
  );
}

/** Assignment ka itihaas (status filter) */
function AssignmentHistory({ shopId }) {
  const { t, locale } = useI18n();
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const list = useAssignments({ status, shopId, page, limit: 20 });
  const rows = list.data?.assignments || [];
  return (
    <>
      <div className="border-b border-border bg-surface-muted/60 p-4">
        <select aria-label={t("delivery.board.allStatuses")} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={`${controlClass} w-52 border-border`}>
          <option value="">{t("delivery.board.allStatuses")}</option>
          {ASSIGNMENT_STATUSES.map((s) => <option key={s} value={s}>{t(`delivery.assignmentStatus.${s}`)}</option>)}
        </select>
      </div>
      {list.error && <div className="p-4"><ErrorBanner error={list.error} onRetry={() => list.refetch()} /></div>}
      {list.isPending ? (
        <SkeletonRows />
      ) : !rows.length ? (
        <EmptyState icon="history" title={t("delivery.board.empty.history")} />
      ) : (
        <ul className="divide-y divide-border">
          {rows.map((a) => <AssignmentHistoryRow key={a.id} a={a} locale={locale} />)}
        </ul>
      )}
      <Pagination pagination={list.data?.pagination} onPageChange={setPage} disabled={list.isPlaceholderData} />
    </>
  );
}

export function AssignmentHistoryRow({ a, locale, showOrder = true }) {
  const { t } = useI18n();
  // Jaani hui wajah (reassigned...) anuvaad se; shop ki likhi wajah waise hi
  const cancelText = (reason) => {
    const key = `delivery.cancelReason.${reason}`;
    const value = t(key);
    return value === key ? reason : value;
  };
  const detail =
    a.status === "REJECTED" ? a.rejectReason : a.status === "CANCELLED" ? cancelText(a.cancelReason) : a.status === "FAILED" ? [a.failureReason && t(`delivery.track.failure.${a.failureReason}`), a.failureNote].filter(Boolean).join(": ") : null;
  return (
    <li className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <span className="min-w-0">
        <span className="flex flex-wrap items-center gap-2 text-sm">
          {showOrder && a.order && (
            <Link href={orderHref.details(a.order.id)} className="font-mono font-semibold text-primary hover:underline">
              #{a.order.orderNumber}
            </Link>
          )}
          <span className="font-semibold">{a.partner?.name}</span>
          <Badge tone={ASSIGNMENT_TONE[a.status]}>{t(`delivery.assignmentStatus.${a.status}`)}</Badge>
        </span>
        <span className="block text-xs text-muted">
          {t("delivery.board.assignedBy", { name: a.assignedBy?.name || t("delivery.board.system"), date: formatDate(a.assignedAt, locale, true) })}
          {a.respondedAt && ` · ${t("delivery.board.respondedAt", { date: formatDate(a.respondedAt, locale, true) })}`}
        </span>
        {detail && <span className="block text-xs text-danger">{detail}</span>}
        {a.note && <span className="block text-xs text-muted">{a.note}</span>}
      </span>
    </li>
  );
}
