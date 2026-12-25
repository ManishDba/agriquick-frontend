"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CollapsibleFilters, Badge, Button, EmptyState, ErrorBanner, Icon, PageHeader, Pagination, SkeletonRows, controlClass } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { ShopFilterSelect } from "@/modules/shops";
import { cartHref } from "@/modules/cart";
import { useI18n } from "@/i18n";
import { formatDate, formatMoney } from "@/lib/format";
import { useOrders } from "../hooks/useOrderQueries";
import { FULFILLMENT_TYPES, ORDER_STATUSES, PAYMENT_TONE, STATUS_TONE, statusKey } from "../config/orderOptions";
import { orderHref } from "../config/navigation";

const PAGE_SIZE = 20;
const EMPTY = { fulfillment: "", from: "", to: "", shopId: "" };

// Orders: shop admin (apni shop) / platform (sab, shop chun kar) / customer (apne).
// Status tabs ginti ke saath, khoj (order no., naam, mobile), pickup/delivery, tareekh.
export default function OrdersManager() {
  const { t, locale } = useI18n();
  const { user: me } = useAuth();
  const isCustomer = me.role.scope === "self";
  const isPlatform = me.role.scope === "platform";
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [filters, setFilters] = useState(EMPTY);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(id);
  }, [searchInput]);

  const orders = useOrders({ search, status, ...filters, page, limit: PAGE_SIZE });
  const list = orders.data?.orders || [];
  const counts = orders.data?.counts;
  const allCount = counts ? Object.values(counts).reduce((s, n) => s + n, 0) : null;
  const hasFilters = Boolean(search || status || Object.values(filters).some(Boolean));
  const today = new Date().toISOString().slice(0, 10);

  const setFilter = (key) => (value) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };
  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setStatus("");
    setFilters(EMPTY);
    setPage(1);
  };
  const tab = (value, label, count) => (
    <button
      key={value || "all"}
      type="button"
      role="tab"
      aria-selected={status === value}
      onClick={() => {
        setStatus(value);
        setPage(1);
      }}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold transition-colors ${
        status === value ? "bg-primary text-primary-foreground" : "bg-surface-muted text-muted hover:text-text"
      }`}
    >
      {label}
      {count != null && <span className="font-mono text-xs tabular-nums opacity-80">{count}</span>}
    </button>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t(isCustomer ? "orders.titleMine" : "orders.title")}
        description={t(isCustomer ? "orders.descriptionMine" : "orders.description")}
        actions={
          isCustomer && (
            <Link
              href={cartHref.catalog}
              className="inline-flex items-center gap-2 rounded-theme bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-secondary hover:text-secondary-foreground"
            >
              <Icon name="store" />
              {t("cart.browse")}
            </Link>
          )
        }
      />

      <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        <div role="tablist" aria-label={t("orders.statusTabs")} className="flex gap-2 overflow-x-auto border-b border-border p-3">
          {tab("", t("orders.allStatuses"), allCount)}
          {ORDER_STATUSES.map((s) => tab(s, t(`orders.status.${s}`), counts?.[s]))}
        </div>
        <div className="flex flex-col gap-3 border-b border-border bg-surface-muted/60 p-4 lg:flex-row lg:flex-wrap lg:items-end">
          <label className="relative min-w-0 flex-1 lg:min-w-56">
            <span className="sr-only">{t("common.search")}</span>
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t(isCustomer ? "orders.searchMine" : "orders.searchPlaceholder")}
              className={`${controlClass} border-border pl-10`}
            />
          </label>
          <CollapsibleFilters>
          {isPlatform && <ShopFilterSelect value={filters.shopId} onChange={setFilter("shopId")} />}
          <select
            aria-label={t("orders.allFulfillment")}
            value={filters.fulfillment}
            onChange={(e) => setFilter("fulfillment")(e.target.value)}
            className={`${controlClass} border-border lg:w-44`}
          >
            <option value="">{t("orders.allFulfillment")}</option>
            {FULFILLMENT_TYPES.map((f) => (
              <option key={f} value={f}>
                {t(`orders.fulfillment.${f}`)}
              </option>
            ))}
          </select>
          <label className="aq-field">
            <span className="aq-field-label">{t("orders.from")}</span>
            <input type="date" max={today} value={filters.from} onChange={(e) => setFilter("from")(e.target.value)} className={`${controlClass} border-border`} />
          </label>
          <label className="aq-field">
            <span className="aq-field-label">{t("orders.to")}</span>
            <input type="date" max={today} value={filters.to} onChange={(e) => setFilter("to")(e.target.value)} className={`${controlClass} border-border`} />
          </label>
          </CollapsibleFilters>
        </div>

        {orders.error && (
          <div className="p-4">
            <ErrorBanner error={orders.error} onRetry={() => orders.refetch()} />
          </div>
        )}

        {orders.isPending ? (
          <SkeletonRows />
        ) : list.length === 0 && !orders.error ? (
          <EmptyState
            icon="receipt"
            title={t("orders.emptyTitle")}
            message={hasFilters ? t("orders.emptyFiltered") : t(isCustomer ? "orders.emptyMine" : "orders.emptyShop")}
            action={
              hasFilters && (
                <Button size="sm" variant="secondary" onClick={clearFilters}>
                  {t("orders.clearFilters")}
                </Button>
              )
            }
          />
        ) : (
          <>
          {/* Staff, badi screen: Stitch (order management) jaisi table */}
          {!isCustomer && (
            <div className={`hidden overflow-x-auto lg:block ${orders.isPlaceholderData ? "opacity-60 transition-opacity" : ""}`}>
              <table aria-busy={orders.isFetching} className="w-full text-sm">
                <thead className="bg-surface-muted text-left text-xs font-semibold text-muted">
                  <tr>
                    <th className="px-4 py-3">{t("orders.table.order")}</th>
                    <th className="px-4 py-3">{t("orders.table.customer")}</th>
                    <th className="px-4 py-3">{t("orders.table.products")}</th>
                    <th className="px-4 py-3 text-right">{t("orders.table.amount")}</th>
                    <th className="px-4 py-3">{t("orders.table.payment")}</th>
                    <th className="px-4 py-3">{t("orders.table.status")}</th>
                    <th className="px-4 py-3 text-right">{t("orders.table.action")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {list.map((o) => {
                    const more = o.itemCount - o.items.length;
                    return (
                      <tr key={o.id} className="align-top transition-colors hover:bg-surface-muted/40">
                        <td className="whitespace-nowrap px-4 py-3">
                          <Link href={orderHref.details(o.id)} className="font-mono font-semibold text-primary hover:underline">
                            #{o.orderNumber}
                          </Link>
                          <p className="text-xs text-muted">{formatDate(o.createdAt, locale, true)}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium">{o.contactName}</p>
                          <p className="font-mono text-xs text-muted">{o.contactPhone}</p>
                          {isPlatform && o.shop && <p className="text-xs text-muted">{o.shop.name}</p>}
                        </td>
                        <td className="max-w-sm px-4 py-3">
                          <p className="line-clamp-2">
                            {o.items.map((i) => `${i.productName} ${i.variantName} × ${i.quantity}`).join(", ")}
                            {more > 0 && <span className="text-muted"> {t("orders.moreItems", { count: more })}</span>}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-semibold tabular-nums">{formatMoney(o.grandTotal, locale)}</td>
                        <td className="px-4 py-3">
                          <Badge tone={PAYMENT_TONE[o.paymentStatus]}>
                            {t(`orders.paymentMethod.short.${o.paymentMethod}`)} · {t(`orders.paymentStatus.${o.paymentStatus}`)}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-col items-start gap-1">
                            <Badge tone={STATUS_TONE[o.status]}>{t(statusKey(o.status, o.fulfillment))}</Badge>
                            <span className="inline-flex items-center gap-1 text-xs text-muted">
                              <Icon name={o.fulfillment === "pickup" ? "store" : "truck"} size={12} />
                              {t(`orders.fulfillment.${o.fulfillment}`)}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            href={orderHref.details(o.id)}
                            className="inline-flex items-center gap-1.5 rounded-theme border border-border px-2.5 py-1.5 text-xs font-semibold hover:bg-surface-muted"
                          >
                            <Icon name="eye" size={14} />
                            {t("orders.table.open")}
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <ul aria-busy={orders.isFetching} className={`divide-y divide-border ${isCustomer ? "" : "lg:hidden"} ${orders.isPlaceholderData ? "opacity-60 transition-opacity" : ""}`}>
            {list.map((o) => {
              const preview = o.items.map((i) => `${i.productName} ${i.variantName} × ${i.quantity}`).join(", ");
              const more = o.itemCount - o.items.length;
              return (
                <li key={o.id}>
                  <Link href={orderHref.details(o.id)} className="flex flex-col gap-2 px-4 py-3 transition-colors hover:bg-surface-muted/40 md:flex-row md:items-center md:gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-semibold">#{o.orderNumber}</span>
                        <Badge tone={STATUS_TONE[o.status]}>{t(statusKey(o.status, o.fulfillment))}</Badge>
                        <Badge tone="neutral">
                          <Icon name={o.fulfillment === "pickup" ? "store" : "truck"} size={12} />
                          {t(`orders.fulfillment.${o.fulfillment}`)}
                        </Badge>
                      </p>
                      <p className="truncate text-sm font-medium">
                        {isCustomer ? o.shop?.name : o.contactName}
                        {!isCustomer && <span className="font-mono text-xs text-muted"> · {o.contactPhone}</span>}
                        {isPlatform && o.shop && <span className="text-xs text-muted"> · {o.shop.name}</span>}
                      </p>
                      <p className="truncate text-xs text-muted">
                        {preview}
                        {more > 0 && ` ${t("orders.moreItems", { count: more })}`}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-3 md:flex-col md:items-end md:gap-1">
                      <span className="font-mono text-sm font-semibold tabular-nums">{formatMoney(o.grandTotal, locale)}</span>
                      <span className="flex items-center gap-2 text-xs text-muted">
                        <Badge tone={PAYMENT_TONE[o.paymentStatus]}>
                          {t(`orders.paymentMethod.short.${o.paymentMethod}`)} · {t(`orders.paymentStatus.${o.paymentStatus}`)}
                        </Badge>
                        {formatDate(o.createdAt, locale, true)}
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
          </>
        )}
        <Pagination pagination={orders.data?.pagination} onPageChange={setPage} disabled={orders.isPlaceholderData} />
      </section>
    </div>
  );
}
