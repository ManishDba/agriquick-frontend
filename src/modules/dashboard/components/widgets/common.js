"use client";

import Link from "next/link";
import { Badge, Icon } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formatDate, formatMoney } from "@/lib/format";
import { orderHref } from "@/modules/orders/config/navigation";
import { STATUS_TONE } from "@/modules/orders/config/orderOptions";

// Widgets ke chhote saajha tukde: tiles ki line, orders ki list, "sab dekho" link, khaali.

export const useMoney = () => {
  const { locale } = useI18n();
  return (v) => formatMoney(v, locale);
};

export const TileRow = ({ children }) => <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{children}</div>;

export function Empty({ children }) {
  return <p className="rounded-card border border-dashed border-border bg-surface px-4 py-8 text-center text-sm text-muted">{children}</p>;
}

export function MoreLink({ href, children }) {
  return (
    <Link href={href} className="-my-3 inline-flex items-center gap-1 py-3 text-sm font-semibold text-primary hover:underline">
      {children}
      <Icon name="chevronRight" size={14} />
    </Link>
  );
}

/** Card jaisa dhancha (list wale widgets) */
export function Panel({ title, action, children }) {
  return (
    <section className="h-full rounded-card border border-border bg-surface p-4 shadow-card sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="font-heading text-lg font-semibold sm:text-base">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Orders ki chhoti list: number, haalat, rakam, tareekh -> order details (ya tracking) */
export function OrderList({ orders, showShop = false, track }) {
  const { t, locale } = useI18n();
  const money = useMoney();
  if (!orders.length) return <p className="py-6 text-center text-sm text-muted">{t("dashboard.noOrders")}</p>;
  return (
    <ul className="divide-y divide-border">
      {orders.map((o) => (
        <li key={o.id}>
          <Link href={track ? track(o) : orderHref.details(o.id)} className="flex items-center gap-3 py-2.5 hover:text-primary">
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                #{o.orderNumber}
                <Badge tone={STATUS_TONE[o.status]}>{t(`orders.status.${o.status}`)}</Badge>
              </span>
              <span className="block truncate text-xs text-muted">
                {formatDate(o.createdAt, locale, true)}
                {showShop && o.shop && <> · {o.shop.name}</>}
                {o.contactName && !showShop && <> · {o.contactName}</>}
              </span>
            </span>
            <span className="shrink-0 font-mono text-sm font-semibold tabular-nums">{money(o.grandTotal)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
