"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BackLink, Badge, Button, DetailCard, DetailItem, EmptyState, ErrorBanner, SkeletonRows, useNotify } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { orderHref } from "@/modules/orders/config/navigation";
import { invoiceHref } from "@/modules/invoices/config/navigation";
import { purchaseHref } from "@/modules/purchases/config/navigation";
import { useI18n } from "@/i18n";
import { formatDate, formatMoney, formatQty } from "@/lib/format";
import { useReturn, useSyncRefund } from "../hooks/useReturnQueries";
import { REFUND_TONE, STOCK_TONE } from "../config/returnOptions";
import { returnHref } from "../config/navigation";
import { BatchText, Notice, ReceiptActions, SumRow } from "./parts";
import { ConfirmRefundDialog, RetryRefundDialog } from "./RefundDialogs";

/** /dashboard/returns/details?type=sales|purchases&id=5 (useSearchParams -> page Suspense mein) */
export default function ReturnDetailsPage() {
  const { t } = useI18n();
  const params = useSearchParams();
  const id = Number(params.get("id"));
  const type = params.get("type") === "purchases" ? "purchases" : "sales";
  if (!Number.isInteger(id) || id < 1) return <EmptyState icon="undo" title={t("errors.RETURN_NOT_FOUND")} />;
  return <ReturnDetails key={`${type}:${id}`} type={type} id={id} />;
}

function ReturnDetails({ type, id }) {
  const { t, locale } = useI18n();
  const { can } = useAuth();
  const { data: record, error, isPending, refetch } = useReturn(type, id);
  if (isPending) return <SkeletonRows rows={6} />;
  if (error) return <ErrorBanner error={error} onRetry={() => refetch()} />;

  const sales = type === "sales";
  const money = (v) => formatMoney(v, locale);
  const link = (href, text) => (
    <Link href={href} className="font-semibold text-primary hover:underline">
      {text}
    </Link>
  );
  return (
    <div className="space-y-6">
      <BackLink href={returnHref.list(type)}>{t("returns.title")}</BackLink>
      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="flex flex-wrap items-center gap-2 font-heading text-2xl font-bold tracking-tight sm:text-3xl">
            <span className="font-mono">{record.number}</span>
            {sales && <Badge tone={REFUND_TONE[record.refundStatus]}>{t(`returns.refundStatus.${record.refundStatus}`)}</Badge>}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {t(`returns.${type}.kind`)} · {formatDate(record.createdAt, locale, true)} · {record.shop.name}
          </p>
        </div>
        <ReceiptActions type={type} record={record} />
      </header>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(320px,380px)]">
        <div className="order-last space-y-6 lg:order-none">
          <DetailCard title={t("returns.form.items")} icon="package">
            <ul className="divide-y divide-border">
              {record.items.map((i) => (
                <li key={i.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="font-semibold leading-snug">{i.productName}</p>
                    <p className="text-sm text-muted">
                      {i.variantName} × {formatQty(i.quantity, locale)}
                    </p>
                    <p className="text-xs text-muted">
                      <BatchText {...i} />
                    </p>
                    <p className="mt-1 flex flex-wrap gap-1.5">
                      <Badge>{t(`returns.reason.${i.reason}`)}</Badge>
                      {i.condition && <Badge>{t(`returns.condition.${i.condition}`)}</Badge>}
                      {i.stockResult && <Badge tone={STOCK_TONE[i.stockResult]}>{t(`returns.stock.${i.stockResult}`)}</Badge>}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono font-semibold tabular-nums">{money(i.totalAmount)}</span>
                </li>
              ))}
            </ul>
          </DetailCard>
          <DetailCard title={t("returns.details.info")} icon={sales ? "fileText" : "cart"}>
            <dl className="grid gap-3 sm:grid-cols-2">
              {sales ? (
                <>
                  <DetailItem label={t("returns.details.customer")} value={[record.customer.name, record.customer.phone].filter(Boolean).join(" · ")} />
                  <DetailItem label={t("returns.details.invoice")} value={link(invoiceHref.details(record.invoice.id), record.invoice.number)} mono />
                  <DetailItem label={t("returns.details.order")} value={link(orderHref.details(record.order.id), `#${record.order.number}`)} mono />
                </>
              ) : (
                <>
                  <DetailItem label={t("returns.details.supplier")} value={[record.supplier.name, record.supplier.phone].filter(Boolean).join(" · ")} />
                  <DetailItem label={t("returns.details.purchase")} value={link(purchaseHref.details(record.purchase.id), record.purchase.number)} mono />
                  <DetailItem label={t("returns.details.bill")} value={record.purchase.billNo} mono />
                </>
              )}
              <DetailItem label={t("returns.details.by")} value={record.createdBy?.name} />
            </dl>
            {record.note && <p className="mt-4 whitespace-pre-line break-words text-sm">{record.note}</p>}
          </DetailCard>
        </div>

        <aside className="space-y-6">
          <DetailCard title={t("returns.form.summary")} icon="rupee">
            <dl className="space-y-1.5">
              <SumRow label={t("returns.amount.taxable")} value={money(record.taxableTotal)} />
              <SumRow label={t("returns.amount.gst")} value={money(record.gstTotal)} />
              <SumRow strong label={t("returns.amount.total")} value={money(record.totalAmount)} />
              {sales && record.dueAdjusted > 0 && <SumRow label={t("returns.amount.due")} value={money(record.dueAdjusted)} />}
              {sales && record.khataCredit > 0 && <SumRow label={t("returns.amount.khata")} value={money(record.khataCredit)} />}
              {sales && record.refunded > 0 && <SumRow label={t("returns.amount.refunded")} value={money(record.refunded)} />}
            </dl>
            {!sales && <p className="mt-2 text-xs text-muted">{t("returns.purchases.settled")}</p>}
          </DetailCard>
          {sales && record.refundAmount > 0 && <RefundCard record={record} manage={can("return.manage")} />}
        </aside>
      </div>
    </div>
  );
}

/** Refund ki haalat alag: PENDING jab tak shop / gateway pakka na kare */
function RefundCard({ record, manage }) {
  const { t, locale } = useI18n();
  const notify = useNotify();
  const sync = useSyncRefund();
  const [dialog, setDialog] = useState(null); // "SUCCESS" | "FAILED" | "retry"
  const { actions } = record;
  return (
    <DetailCard title={t("returns.refund.title")} icon="wallet" action={<Badge tone={REFUND_TONE[record.refundStatus]}>{t(`returns.refundStatus.${record.refundStatus}`)}</Badge>}>
      <ul className="divide-y divide-border rounded-theme border border-border">
        {record.refunds.map((r) => (
          <li key={r.id} className="px-3 py-2 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span>
                <span className="font-mono text-xs font-semibold">{r.number}</span> <span className="text-muted">{r.method === "UDHAAR" ? t("returns.settle.khata") : t(`payments.method.${r.method}`)}</span>
              </span>
              <span className="font-mono font-semibold tabular-nums">{formatMoney(r.amount, locale)}</span>
            </div>
            <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
              <Badge tone={REFUND_TONE[r.status]}>{t(`returns.refundStatus.${r.status}`)}</Badge>
              {r.completedAt && formatDate(r.completedAt, locale, true)}
              {r.transactionId && <span className="break-all font-mono">{r.transactionId}</span>}
            </p>
            {r.status === "FAILED" && r.failureReason && <p className="mt-0.5 text-xs text-danger">{r.failureReason}</p>}
          </li>
        ))}
      </ul>
      {actions.confirm && (
        <div className="mt-4 space-y-3">
          <Notice tone="warning">{t("returns.refund.pendingHint")}</Notice>
          {manage && (
            <div className="grid grid-cols-1 gap-2">
              <Button icon="badgeCheck" onClick={() => setDialog("SUCCESS")}>
                {t("returns.refund.confirmAction")}
              </Button>
              <Button variant="dangerOutline" onClick={() => setDialog("FAILED")}>
                {t("returns.refund.failAction")}
              </Button>
            </div>
          )}
        </div>
      )}
      {actions.sync && (
        <div className="mt-4 space-y-3">
          <Notice tone="warning">{t("returns.refund.onlinePending")}</Notice>
          {manage && (
            <Button variant="secondary" icon="refresh" className="w-full" loading={sync.isPending} onClick={() => sync.mutate(record.id, { onError: notify.error })}>
              {t("returns.refund.sync")}
            </Button>
          )}
        </div>
      )}
      {actions.retry && (
        <div className="mt-4 space-y-3">
          <Notice tone="danger">{t("returns.refund.failedHint", { amount: formatMoney(record.refundLeft, locale) })}</Notice>
          {manage && (
            <Button icon="refresh" className="w-full" onClick={() => setDialog("retry")}>
              {t("returns.refund.retryAction")}
            </Button>
          )}
        </div>
      )}
      {(dialog === "SUCCESS" || dialog === "FAILED") && <ConfirmRefundDialog record={record} outcome={dialog} onClose={() => setDialog(null)} />}
      {dialog === "retry" && <RetryRefundDialog record={record} onClose={() => setDialog(null)} />}
    </DetailCard>
  );
}
