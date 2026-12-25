"use client";

import { useEffect, useRef, useState } from "react";
import { Badge, Button, DetailCard, ErrorBanner, Icon, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formatDate, formatMoney } from "@/lib/format";
import { useOrderPayments } from "../hooks/usePaymentQueries";
import { useOnlineCheckout } from "../hooks/useOnlineCheckout";
import { RECORD_TONE } from "../config/paymentOptions";
import { MockGatewayDialog, RecordPaymentDialog, RefundDialog } from "./PaymentDialogs";
import ReceiptButtons from "./ReceiptButtons";

// Order details mein payment: kul / aaya / baaki + status, har payment / refund (receipt ke saath),
// shop: "Payment darj karein" + refund; customer: "Online pay karein". autoPay: checkout se online chuna tha.
const ORDER_PAYMENT_TONE = { PENDING: "warning", PARTIALLY_PAID: "info", PAID: "success", FAILED: "danger", REFUNDED: "neutral" };

export default function OrderPaymentsCard({ order, autoPay = false }) {
  const { t, locale } = useI18n();
  const notify = useNotify();
  const data = useOrderPayments(order.id);
  const [dialog, setDialog] = useState(null); // { type: "record" } | { type: "refund", payment }
  const checkout = useOnlineCheckout({
    shopName: order.shop?.name,
    onSuccess: () => notify.success(t("payments.online.success")),
    onFailure: (err) => notify.error(err || t("payments.online.failed")),
  });
  const autoStarted = useRef(false);

  const info = data.data;
  useEffect(() => {
    if (autoPay && info?.actions.payOnline && !autoStarted.current) {
      autoStarted.current = true;
      checkout.start(info.order.advanceDue > 0 ? { orderId: order.id, part: "advance" } : order.id);
    }
  }, [autoPay, info, checkout, order.id]);

  const money = (v) => formatMoney(v, locale);
  let body;
  if (data.isPending) body = <p className="h-24 animate-pulse rounded-theme bg-surface-muted" />;
  else if (data.error) body = <ErrorBanner error={data.error} onRetry={() => data.refetch()} />;
  else {
    const { order: o, payments, actions } = info;
    body = (
      <div className="space-y-4">
        <dl className="grid grid-cols-3 gap-2 text-center">
          <Amount label={t("payments.card.total")} value={money(o.grandTotal)} />
          <Amount label={t("payments.card.paid")} value={money(o.amountPaid)} />
          <Amount label={t("payments.card.due")} value={money(o.amountDue)} strong={o.amountDue > 0} />
        </dl>
        {o.returnTotal > 0 && (
          <p className="flex justify-between gap-2 text-sm text-muted">
            {t("payments.card.returned")} <span className="font-mono tabular-nums">− {money(o.returnTotal)}</span>
          </p>
        )}
        <p className="flex flex-wrap items-center gap-2 text-sm">
          <Badge tone={ORDER_PAYMENT_TONE[o.paymentStatus]}>{t(`orders.paymentStatus.${o.paymentStatus}`)}</Badge>
          <span className="text-muted">{t(`payments.card.chosen.${o.paymentMethod}`)}</span>
        </p>
        {o.advanceDue > 0 && (
          <p className="flex items-start gap-2 rounded-theme bg-accent/20 px-3 py-2 text-sm">
            <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
            {t(actions.record ? "payments.card.advanceShop" : "payments.card.advanceCustomer", { amount: money(o.advanceDue), rest: money(o.amountDue - o.advanceDue) })}
          </p>
        )}
        {/* Shop ka UPI (Super Admin ne set kiya): baaki ho to grahak isi par bhej sake */}
        {info.upi && o.amountDue > 0 && o.status !== "CANCELLED" && (
          <p className="flex flex-wrap items-center gap-2 rounded-theme bg-surface-tint px-3 py-2 text-sm">
            <Icon name="wallet" size={16} className="text-primary" />
            {t("payments.card.payUpi")} <strong className="font-mono">{info.upi.id}</strong>
            {info.upi.name && <span className="text-muted">({info.upi.name})</span>}
          </p>
        )}

        {payments.length > 0 && (
          <ul className="divide-y divide-border rounded-theme border border-border">
            {payments.map((p) => (
              <li key={p.id} className="space-y-1 px-3 py-2 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="min-w-0">
                    <span className="font-mono text-xs font-semibold">{p.number}</span> <span className="text-muted">{t(`payments.method.${p.method}`)}</span>
                  </span>
                  <span className={`font-mono font-semibold tabular-nums ${p.type === "refund" ? "text-danger" : ""}`}>
                    {p.type === "refund" ? "− " : ""}
                    {money(p.amount)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
                    <Badge tone={RECORD_TONE[p.status]}>{t(`payments.status.${p.type}.${p.status}`)}</Badge>
                    {formatDate(p.completedAt || p.createdAt, locale, true)}
                    {p.transactionId && <span className="font-mono">· {p.transactionId}</span>}
                  </span>
                  <span className="flex items-center gap-1">
                    {actions.refund && p.refundable > 0 && (
                      <Button size="sm" variant="ghost" onClick={() => setDialog({ type: "refund", payment: p })}>
                        {t("payments.refund.action")}
                      </Button>
                    )}
                    <ReceiptButtons payment={p} />
                  </span>
                </div>
                {p.failureReason && p.status === "FAILED" && <p className="text-xs text-danger">{p.failureReason}</p>}
                {p.note && <p className="text-xs text-muted">{p.note}</p>}
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-wrap gap-2">
          {actions.payOnline && o.advanceDue > 0 && o.advanceDue < o.amountDue && (
            <Button icon="wallet" loading={checkout.busy} onClick={() => checkout.start({ orderId: o.id, part: "advance" })}>
              {t("payments.online.payAdvance", { amount: money(o.advanceDue) })}
            </Button>
          )}
          {actions.payOnline && (
            <Button variant={o.advanceDue > 0 && o.advanceDue < o.amountDue ? "secondary" : "primary"} icon="wallet" loading={checkout.busy} onClick={() => checkout.start(o.id)}>
              {t("payments.online.pay", { amount: money(o.amountDue) })}
            </Button>
          )}
          {actions.record && (
            <Button variant="secondary" icon="plus" onClick={() => setDialog({ type: "record" })}>
              {t("payments.record.action")}
            </Button>
          )}
        </div>
        {actions.payOnline && (
          <p className="flex items-center gap-1.5 text-xs text-muted">
            <Icon name="lock" size={14} />
            {t("payments.online.secure")}
          </p>
        )}

        {dialog?.type === "record" && <RecordPaymentDialog order={o} methods={info?.counterMethods} accounts={info?.accounts} onClose={() => setDialog(null)} />}
        {dialog?.type === "refund" && <RefundDialog payment={dialog.payment} onClose={() => setDialog(null)} />}
      </div>
    );
  }

  return (
    <DetailCard title={t("orders.detail.payment")} icon="wallet">
      {body}
      {checkout.mock && <MockGatewayDialog amount={checkout.mock.amount} busy={checkout.busy} onResult={checkout.finishMock} onClose={checkout.closeMock} />}
    </DetailCard>
  );
}

function Amount({ label, value, strong = false }) {
  return (
    <div className="rounded-theme bg-surface-muted px-2 py-2">
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">{label}</dt>
      <dd className={`mt-0.5 font-mono text-sm tabular-nums ${strong ? "font-bold text-danger" : "font-semibold"}`}>{value}</dd>
    </div>
  );
}
