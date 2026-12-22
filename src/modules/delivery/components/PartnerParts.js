"use client";

import { useState } from "react";
import Link from "next/link";
import { Badge, EmptyState, ErrorBanner, Icon, Pagination, SkeletonRows } from "@/components/ui";
import { orderHref } from "@/modules/orders/config/navigation";
import { useI18n } from "@/i18n";
import { formatDate, formatMoney } from "@/lib/format";
import { useMyOrders, usePartnerOrders } from "../hooks/useDeliveryQueries";

const ORDER_TONE = { CONFIRMED: "info", PROCESSING: "info", READY: "info", OUT_FOR_DELIVERY: "warning", DELIVERED: "success", CANCELLED: "neutral" };
export const ORDER_GROUPS = ["active", "delivered", "cancelled", ""];

/** Performance cards (profile + partner ka apna page) */
export function PerformanceCards({ performance: p }) {
  const { t, locale } = useI18n();
  const cards = [
    { icon: "received", label: t("delivery.performance.delivered"), value: p.delivered, sub: t("delivery.performance.last30", { count: p.deliveredLast30 }) },
    { icon: "truck", label: t("delivery.performance.active"), value: p.active, sub: t("delivery.performance.assigned", { count: p.assigned }) },
    { icon: "badgeCheck", label: t("delivery.performance.successRate"), value: p.successRate === null ? "-" : `${p.successRate}%`, sub: t("delivery.performance.cancelled", { count: p.cancelled }) },
    {
      icon: "history",
      label: t("delivery.performance.avgTime"),
      value: p.avgDeliveryMinutes === null ? "-" : p.avgDeliveryMinutes >= 60 ? t("delivery.performance.hours", { h: Math.floor(p.avgDeliveryMinutes / 60), m: p.avgDeliveryMinutes % 60 }) : t("delivery.performance.minutes", { m: p.avgDeliveryMinutes }),
      sub: t("delivery.performance.value", { amount: formatMoney(p.deliveredValue, locale) }),
    },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map((c) => (
        <div key={c.label} className="rounded-card border border-border bg-surface p-4 shadow-card">
          <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
            <Icon name={c.icon} size={14} />
            {c.label}
          </dt>
          <dd className="mt-1 font-heading text-xl font-bold tabular-nums">{c.value}</dd>
          <dd className="text-xs text-muted">{c.sub}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Orders ki list: partnerId (shop: partner ka itihaas) ya mine (partner ka apna page).
 * renderActions(order): partner ke buttons (nikla / pahuncha)
 */
export function DeliveryOrders({ title, partnerId = null, mine = false, renderActions, linkToOrder = true, initialGroup = "active" }) {
  const { t, locale } = useI18n();
  const [group, setGroup] = useState(initialGroup);
  const [page, setPage] = useState(1);
  const params = { group, page, limit: 20 };
  const theirs = usePartnerOrders(mine ? null : partnerId, params);
  const own = useMyOrders(params, { enabled: mine });
  const orders = mine ? own : theirs;
  const list = orders.data?.orders || [];
  const money = (v) => formatMoney(v, locale);

  return (
    <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card" aria-label={title}>
      <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-heading text-lg font-semibold sm:text-base">{title}</h2>
        <div role="tablist" className="flex gap-2 overflow-x-auto">
          {ORDER_GROUPS.map((g) => (
            <button
              key={g || "all"}
              type="button"
              role="tab"
              aria-selected={group === g}
              onClick={() => {
                setGroup(g);
                setPage(1);
              }}
              className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold ${group === g ? "bg-primary text-primary-foreground" : "bg-surface-muted text-muted hover:text-text"}`}
            >
              {t(`delivery.orders.group.${g || "all"}`)}
            </button>
          ))}
        </div>
      </div>
      {orders.error && (
        <div className="p-4">
          <ErrorBanner error={orders.error} onRetry={() => orders.refetch()} />
        </div>
      )}
      {orders.isPending ? (
        <SkeletonRows />
      ) : list.length === 0 && !orders.error ? (
        <EmptyState icon="package" title={t(`delivery.orders.empty.${group || "all"}`)} />
      ) : (
        <ul aria-busy={orders.isFetching} className="divide-y divide-border">
          {list.map((o) => {
            const a = o.deliveryAddress || {};
            return (
              <li key={o.id} className="flex flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:gap-4">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="flex flex-wrap items-center gap-2">
                    {linkToOrder ? (
                      <Link href={orderHref.details(o.id)} className="font-mono text-sm font-semibold text-primary hover:underline">
                        #{o.orderNumber}
                      </Link>
                    ) : (
                      <span className="font-mono text-sm font-semibold">#{o.orderNumber}</span>
                    )}
                    <Badge tone={ORDER_TONE[o.status] || "neutral"}>{t(`orders.status.${o.status}`)}</Badge>
                  </p>
                  <p className="text-sm font-medium">
                    {o.contactName}
                    {o.contactPhone && (
                      <a href={`tel:${o.contactPhone}`} className="ml-2 inline-flex items-center gap-1 font-mono text-xs text-primary hover:underline">
                        <Icon name="phone" size={12} />
                        {o.contactPhone}
                      </a>
                    )}
                  </p>
                  <p className="text-xs text-muted">
                    <Icon name="mapPin" size={12} className="mr-1 inline" />
                    {[a.address, a.landmark, a.city, a.pincode].filter(Boolean).join(", ") || "-"}
                  </p>
                  <p className="text-xs text-muted">
                    {t("delivery.orders.assigned", { date: formatDate(o.assignedAt, locale, true) })}
                    {o.deliveredAt && ` · ${t("delivery.orders.delivered", { date: formatDate(o.deliveredAt, locale, true) })}`}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 md:justify-end">
                  <span className="text-right">
                    <span className="block font-mono text-sm font-semibold tabular-nums">{money(o.grandTotal)}</span>
                    {o.amountDue > 0 && o.status !== "CANCELLED" && <span className="block text-xs font-semibold text-danger">{t("delivery.orders.collect", { amount: money(o.amountDue) })}</span>}
                  </span>
                  {renderActions?.(o)}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <Pagination pagination={orders.data?.pagination} onPageChange={setPage} disabled={orders.isPlaceholderData} />
    </section>
  );
}
