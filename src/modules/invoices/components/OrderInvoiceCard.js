"use client";

import Link from "next/link";
import { Badge, Button, DetailCard, ErrorBanner, useNotify } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { useI18n } from "@/i18n";
import { formatDate } from "@/lib/format";
import { useGenerateInvoice, useOrderInvoice } from "../hooks/useInvoiceQueries";
import { INVOICE_ORDER_STATUSES, STATUS_TONE } from "../config/invoiceOptions";
import { invoiceHref } from "../config/navigation";
import InvoiceActions from "./InvoiceActions";

/**
 * Order details mein bill: bana ho to number + dekhna/PDF; PENDING mein "confirm par banega";
 * purane confirm order ka bill na ho to shop "Bill banayein" (invoice.manage).
 */
export default function OrderInvoiceCard({ order }) {
  const { t, locale } = useI18n();
  const { can } = useAuth();
  const notify = useNotify();
  const canView = can("invoice.view");
  const invoice = useOrderInvoice(order.id, { enabled: canView && order.status !== "PENDING" });
  const generate = useGenerateInvoice();
  if (!canView) return null;

  let body;
  if (order.status === "PENDING") body = <p className="text-sm text-muted">{t("invoices.order.afterConfirm")}</p>;
  else if (invoice.isPending) body = <p className="h-10 animate-pulse rounded-theme bg-surface-muted" />;
  else if (invoice.error) body = <ErrorBanner error={invoice.error} onRetry={() => invoice.refetch()} />;
  else if (invoice.data) {
    const inv = invoice.data;
    body = (
      <div className="space-y-3">
        <p className="flex flex-wrap items-center gap-2">
          <Link href={invoiceHref.details(inv.id)} className="font-mono font-semibold text-primary hover:underline">
            {inv.invoiceNumber}
          </Link>
          <Badge tone={STATUS_TONE[inv.status]}>{t(`invoices.status.${inv.status}`)}</Badge>
        </p>
        <p className="text-xs text-muted">{formatDate(inv.invoiceDate, locale)}</p>
        <InvoiceActions invoice={inv} size="sm" />
      </div>
    );
  } else if (can("invoice.manage") && INVOICE_ORDER_STATUSES.includes(order.status)) {
    body = (
      <div className="space-y-2">
        <p className="text-sm text-muted">{t("invoices.order.missing")}</p>
        <Button
          size="sm"
          icon="fileText"
          loading={generate.isPending}
          onClick={() => generate.mutate(order.id, { onSuccess: () => notify.success(t("invoices.order.generated")), onError: (err) => notify.error(err) })}
        >
          {t("invoices.order.generate")}
        </Button>
      </div>
    );
  } else {
    body = <p className="text-sm text-muted">{t("invoices.order.none")}</p>;
  }

  return (
    <DetailCard title={t("invoices.order.title")} icon="fileText">
      {body}
    </DetailCard>
  );
}
