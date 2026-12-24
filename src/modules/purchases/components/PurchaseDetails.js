"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BackLink, Badge, Button, DetailCard, DetailItem, EmptyState, ErrorBanner, Icon, SkeletonRows, useNotify } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { RelatedReturnsCard } from "@/modules/returns";
import { useI18n } from "@/i18n";
import { formatDate, formatMoney, formatQty } from "@/lib/format";
import { useMarkOrdered, usePurchase } from "../hooks/usePurchaseQueries";
import { PAYMENT_TONE, STATUS_TONE } from "../config/purchaseOptions";
import { purchaseHref } from "../config/navigation";
import { CancelDialog, PaymentDialog, ReceiveDialog } from "./PurchaseDialogs";

/** /dashboard/purchases/details?id=5 (useSearchParams -> page Suspense mein) */
export default function PurchaseDetailsPage() {
  const { t } = useI18n();
  const id = Number(useSearchParams().get("id"));
  if (!Number.isInteger(id) || id < 1) return <EmptyState icon="cart" title={t("errors.PURCHASE_NOT_FOUND")} />;
  return <PurchaseDetails key={id} purchaseId={id} />;
}

function PurchaseDetails({ purchaseId }) {
  const { t, locale } = useI18n();
  const { can } = useAuth();
  const notify = useNotify();
  const { data: po, error, isPending, refetch } = usePurchase(purchaseId);
  const markOrdered = useMarkOrdered();
  const [dialog, setDialog] = useState(null); // "receive" | "pay" | "cancel"

  if (isPending) return <SkeletonRows rows={6} />;
  if (error) return <ErrorBanner error={error} onRetry={() => refetch()} />;

  const manage = can("purchase.manage");
  const money = (v) => formatMoney(v, locale);
  const qty = (v) => formatQty(v, locale);
  const linkBtn = "inline-flex items-center gap-2 rounded-theme border border-border bg-surface px-4 py-2.5 text-sm font-semibold transition-colors hover:border-primary hover:text-primary";

  return (
    <div className="space-y-6">
      <BackLink href={purchaseHref.list}>{t("purchases.title")}</BackLink>

      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="flex flex-wrap items-center gap-2 font-heading text-2xl font-bold tracking-tight sm:text-3xl">
            <span className="font-mono">{po.poNumber}</span>
            <Badge tone={STATUS_TONE[po.status]}>{t(`purchases.status.${po.status}`)}</Badge>
            {po.status !== "DRAFT" && po.status !== "CANCELLED" && <Badge tone={PAYMENT_TONE[po.paymentStatus]}>{t(`purchases.payment.${po.paymentStatus}`)}</Badge>}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {po.supplier?.name}
            {po.shop && ` · ${po.shop.name}`}
          </p>
        </div>
        {manage && (
          <div className="flex flex-wrap gap-2">
            {po.can.receive && (
              <Button icon="received" onClick={() => setDialog("receive")}>
                {t("purchases.detail.receive")}
              </Button>
            )}
            {po.can.order && (
              <Button
                icon="send"
                loading={markOrdered.isPending}
                onClick={() => markOrdered.mutate(po.id, { onSuccess: () => notify.success(t("purchases.detail.orderedDone")), onError: notify.error })}
              >
                {t("purchases.detail.markOrdered")}
              </Button>
            )}
            {po.can.pay && (
              <Button variant="secondary" icon="wallet" onClick={() => setDialog("pay")}>
                {t("purchases.detail.pay")}
              </Button>
            )}
            {po.can.editDetails && (
              <Link href={purchaseHref.edit(po.id)} className={linkBtn}>
                <Icon name="edit" />
                {t("purchases.detail.edit")}
              </Link>
            )}
            {po.can.cancel && (
              <Button variant="dangerOutline" icon="ban" onClick={() => setDialog("cancel")}>
                {t("purchases.detail.cancel")}
              </Button>
            )}
          </div>
        )}
      </header>

      {po.status === "CANCELLED" && (
        <p role="status" className="rounded-theme bg-danger-container px-4 py-2.5 text-sm font-medium text-danger">
          {t("purchases.detail.cancelledBanner", { reason: po.cancelReason ? `: ${po.cancelReason}` : "" })}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <DetailCard title={t("purchases.detail.info")} icon="cart">
          <dl className="grid gap-3 sm:grid-cols-2">
            <DetailItem label={t("purchases.detail.supplier")} value={po.supplier?.name} />
            <DetailItem label={t("purchases.detail.purchaseDate")} value={formatDate(po.purchaseDate, locale)} />
            <DetailItem label={t("purchases.detail.expectedDate")} value={formatDate(po.expectedDate, locale)} emptyText={t("purchases.detail.none")} />
            <DetailItem
              label={t("purchases.detail.invoice")}
              value={[po.supplierInvoiceNo, formatDate(po.supplierInvoiceDate, locale)].filter(Boolean).join(" · ")}
              mono
              emptyText={t("purchases.detail.none")}
            />
          </dl>
          {po.notes && <p className="mt-4 whitespace-pre-line text-sm text-muted">{po.notes}</p>}
        </DetailCard>

        <DetailCard title={t("purchases.form.grandTotal")} icon="rupee">
          <dl className="space-y-1 text-sm">
            {[
              ["purchases.form.subtotal", po.totals.subtotal],
              ["purchases.form.discount", -po.totals.discountTotal],
              ["purchases.form.taxable", po.totals.taxableTotal],
              ["purchases.form.gst", po.totals.gstTotal],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between text-muted">
                <dt>{t(k)}</dt>
                <dd className="font-mono tabular-nums">{money(v)}</dd>
              </div>
            ))}
            <div className="flex justify-between border-t border-border pt-2 text-base font-bold">
              <dt>{t("purchases.form.grandTotal")}</dt>
              <dd className="font-mono tabular-nums">{money(po.totals.grandTotal)}</dd>
            </div>
            <div className="flex justify-between pt-2 text-muted">
              <dt>{t("purchases.detail.receivedValue")}</dt>
              <dd className="font-mono tabular-nums">{money(po.totals.receivedValue)}</dd>
            </div>
            {po.totals.returnedValue > 0 && (
              <div className="flex justify-between text-muted">
                <dt>{t("purchases.detail.returnedValue")}</dt>
                <dd className="font-mono tabular-nums">− {money(po.totals.returnedValue)}</dd>
              </div>
            )}
            <div className="flex justify-between text-muted">
              <dt>{t("purchases.detail.paid")}</dt>
              <dd className="font-mono tabular-nums">{money(po.amountPaid)}</dd>
            </div>
            <div className={`flex justify-between font-semibold ${po.amountDue > 0 && po.status !== "CANCELLED" ? "text-danger" : ""}`}>
              <dt>{t("purchases.detail.due")}</dt>
              <dd className="font-mono tabular-nums">{money(po.amountDue)}</dd>
            </div>
          </dl>
        </DetailCard>
      </div>

      {/* Items: mangwaya / aaya / baaki */}
      <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        <h2 className="border-b border-border p-4 font-heading text-lg font-semibold sm:text-base">{t("purchases.detail.items")}</h2>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead className="border-b border-border bg-surface-muted">
              <tr>
                {[
                  ["purchases.form.colItem", "left"],
                  ["purchases.detail.colOrdered", "right"],
                  ["purchases.detail.colReceived", "right"],
                  ["purchases.detail.colPending", "right"],
                  ["purchases.form.colPrice", "right"],
                  ["purchases.form.colGst", "right"],
                  ["purchases.form.colLineTotal", "right"],
                ].map(([k, align]) => (
                  <th key={k} scope="col" className={`whitespace-nowrap px-4 py-3 text-xs font-semibold text-muted text-${align}`}>
                    {t(k)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {po.items.map((i) => (
                <tr key={i.id}>
                  <td className="max-w-72 px-4 py-3">
                    <span className="block truncate font-semibold">{i.product.name}</span>
                    <span className="block text-xs text-muted">
                      {i.variant.name} · <span className="font-mono">{i.variant.sku}</span>
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">{qty(i.quantity)}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-success">{qty(i.receivedQuantity)}</td>
                  <td className={`px-4 py-3 text-right font-mono tabular-nums ${i.pendingQuantity > 0 ? "font-semibold" : "text-muted"}`}>{qty(i.pendingQuantity)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono tabular-nums">
                    {money(i.unitPrice)}
                    {i.discount > 0 && <span className="block text-[11px] text-muted">-{money(i.discount)}</span>}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs">{i.gstRate}%</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-semibold tabular-nums">{money(i.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <DetailCard title={t("purchases.detail.receipts")} icon="received">
          {po.receipts.length === 0 ? (
            <p className="text-sm text-muted">{t("purchases.detail.receiptsEmpty")}</p>
          ) : (
            <ul className="divide-y divide-border">
              {po.receipts.map((r) => (
                <li key={r.id} className="py-3">
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="font-semibold">{formatDate(r.receivedDate, locale)}</span>
                    <span className="font-mono">{money(r.value)}</span>
                  </div>
                  <ul className="mt-1 text-xs text-muted">
                    {r.items.map((ri) => (
                      <li key={`${ri.itemId}:${ri.batchNumber || ""}`}>
                        + {qty(ri.quantity)} · {ri.name}
                        {ri.batchNumber && (
                          <span>
                            {" "}
                            · {t("purchases.receiveForm.batch")} <span className="font-mono">{ri.batchNumber}</span>
                            {ri.expiryDate && ` (${t("purchases.receiveForm.exp", { date: formatDate(ri.expiryDate, locale) })})`}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-1 text-[11px] text-muted">
                    {[r.supplierInvoiceNo, r.note, r.user && t("purchases.detail.by", { name: r.user.name })].filter(Boolean).join(" · ")}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </DetailCard>
        <DetailCard title={t("purchases.detail.payments")} icon="wallet">
          {po.payments.length === 0 ? (
            <p className="text-sm text-muted">{t("purchases.detail.paymentsEmpty")}</p>
          ) : (
            <ul className="divide-y divide-border">
              {po.payments.map((p) => (
                <li key={p.id} className="flex justify-between gap-3 py-3 text-sm">
                  <span>
                    <span className="block font-semibold">{formatDate(p.paymentDate, locale)}</span>
                    <span className="block text-xs text-muted">
                      {[t(`purchases.methods.${p.method}`), p.reference, p.user && t("purchases.detail.by", { name: p.user.name })].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <span className="font-mono font-semibold">{money(p.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </DetailCard>
      </div>

      {["PARTIALLY_RECEIVED", "RECEIVED"].includes(po.status) && <RelatedReturnsCard type="purchases" from={{ purchaseId: po.id }} />}

      <ReceiveDialog po={po} open={dialog === "receive"} onClose={() => setDialog(null)} />
      <PaymentDialog po={po} open={dialog === "pay"} onClose={() => setDialog(null)} />
      <CancelDialog po={po} open={dialog === "cancel"} onClose={() => setDialog(null)} />
    </div>
  );
}
