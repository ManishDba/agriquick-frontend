"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BackLink, Badge, EmptyState, ErrorBanner, Icon, SkeletonRows } from "@/components/ui";
import { isFeatureEnabled } from "@/config/features";
import { useAuth } from "@/modules/auth";
import { orderHref } from "@/modules/orders/config/navigation";
import { returnHref } from "@/modules/returns/config/navigation";
import { useI18n } from "@/i18n";
import { formatDate } from "@/lib/format";
import { useInvoice } from "../hooks/useInvoiceQueries";
import { STATUS_TONE } from "../config/invoiceOptions";
import { invoiceHref } from "../config/navigation";
import InvoiceDocument from "./InvoiceDocument";
import InvoiceActions from "./InvoiceActions";

/** /dashboard/invoices/details?id=5 (useSearchParams -> page Suspense mein) */
export default function InvoiceDetailsPage() {
  const { t } = useI18n();
  const id = Number(useSearchParams().get("id"));
  if (!Number.isInteger(id) || id < 1) return <EmptyState icon="fileText" title={t("errors.INVOICE_NOT_FOUND")} />;
  return <InvoiceDetails key={id} invoiceId={id} />;
}

function InvoiceDetails({ invoiceId }) {
  const { t, locale } = useI18n();
  const { user: me, can } = useAuth();
  const { data: invoice, error, isPending, refetch } = useInvoice(invoiceId);

  if (isPending) return <SkeletonRows rows={6} />;
  if (error) return <ErrorBanner error={error} onRetry={() => refetch()} />;

  const isCustomer = me.role.scope === "self";
  const canReturn = !isCustomer && isFeatureEnabled("returns") && can("return.manage") && invoice.status === "ISSUED" && invoice.order.status === "DELIVERED";
  return (
    <div className="space-y-6">
      <BackLink href={invoiceHref.list}>{t(isCustomer ? "invoices.titleMine" : "invoices.title")}</BackLink>

      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="flex flex-wrap items-center gap-2 font-heading text-2xl font-bold tracking-tight sm:text-3xl">
            <span className="font-mono">{invoice.invoiceNumber}</span>
            <Badge tone={STATUS_TONE[invoice.status]}>{t(`invoices.status.${invoice.status}`)}</Badge>
          </h1>
          <p className="mt-1 text-sm text-muted">
            {formatDate(invoice.invoiceDate, locale)} ·{" "}
            <Link href={orderHref.details(invoice.order.id)} className="font-semibold text-primary hover:underline">
              {t("invoices.forOrder", { number: invoice.order.orderNumber })}
            </Link>
            {invoice.order.paymentStatus && ` · ${t("invoices.payment")}: ${t(`orders.paymentStatus.${invoice.order.paymentStatus}`)}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <InvoiceActions invoice={invoice} />
          {canReturn && (
            <Link href={returnHref.create("sales", { invoiceId: invoice.id })} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-theme border border-border bg-surface px-4 py-2.5 text-sm font-semibold transition-colors hover:border-primary hover:text-primary">
              <Icon name="undo" size={18} />
              {t("returns.sales.start")}
            </Link>
          )}
        </div>
      </header>

      {invoice.status === "CANCELLED" && (
        <p role="status" className="rounded-theme bg-danger-container px-3 py-2 text-sm text-danger">
          {t("invoices.cancelledInfo", { date: formatDate(invoice.cancelledAt, locale, true) })}
          {invoice.cancelReason && ` · ${invoice.cancelReason}`}
        </p>
      )}

      <InvoiceDocument invoice={invoice} />
    </div>
  );
}
