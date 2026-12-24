"use client";

import Link from "next/link";
import { Button, Icon } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formatMoney } from "@/lib/format";
import { InvoiceActions } from "@/modules/invoices";
import { orderHref } from "@/modules/orders";

/** Bill ban gaya: rakam, wapas kitna, print, agla bill */
export default function SaleDone({ sale, change = 0, onNew }) {
  const { t, locale } = useI18n();
  const { order, invoice, duplicate } = sale;
  return (
    <section role="status" className="mx-auto flex max-w-xl flex-col items-center gap-4 rounded-card border border-border bg-surface px-5 py-8 text-center shadow-card">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-success-container text-success">
        <Icon name="badgeCheck" size={34} />
      </span>
      <div>
        <h2 className="font-heading text-2xl font-bold">{t("pos.done.title")}</h2>
        <p className="mt-1 font-mono text-sm text-muted">{invoice?.invoiceNumber || order.orderNumber}</p>
      </div>
      <p className="font-heading text-4xl font-bold tabular-nums">{formatMoney(order.totals.grandTotal, locale)}</p>
      {change > 0 && (
        <p className="w-full rounded-theme bg-accent/25 px-4 py-3 text-lg font-semibold">
          {t("pos.pay.change")}: <span className="font-mono tabular-nums">{formatMoney(change, locale)}</span>
        </p>
      )}
      {duplicate && <p className="w-full rounded-theme bg-surface-tint px-4 py-3 text-sm">{t("pos.done.duplicate")}</p>}
      {invoice && <InvoiceActions invoice={invoice} />}
      <Button icon="plus" autoFocus onClick={onNew} className="w-full sm:min-h-12 sm:text-base">
        {t("pos.done.next")}
      </Button>
      <Link href={orderHref.details(order.id)} className="inline-flex min-h-11 items-center text-sm font-semibold text-primary">
        {t("pos.done.viewOrder")}
      </Link>
    </section>
  );
}
