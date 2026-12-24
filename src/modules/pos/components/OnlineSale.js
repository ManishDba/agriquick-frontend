"use client";

import { useState } from "react";
import { Button, ConfirmDialog, ErrorBanner, Icon, SkeletonRows, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formatMoney } from "@/lib/format";
import { useCancelOrder } from "@/modules/orders";
import { useRecordPayment } from "@/modules/payments";
import { useRefreshAll, useSale } from "../hooks/usePosQueries";
import SaleDone from "./SaleDone";

/**
 * Razorpay ka intezaar: maal ghat chuka hai, bill PENDING hai. Paisa aate hi (checkout ya webhook) bill poora.
 * Atak jaye to: dobara try, nakad le lo, ya bill radd (maal wapas stock mein).
 */
export default function OnlineSale({ orderId, checkout, canCash, onFinish }) {
  const { t, locale } = useI18n();
  const notify = useNotify();
  const sale = useSale(orderId);
  const cash = useRecordPayment();
  const cancel = useCancelOrder();
  const refresh = useRefreshAll();
  const [requestId] = useState(() => `pos-cash-${orderId}-${Date.now()}`);
  const [confirming, setConfirming] = useState(false);
  const order = sale.data?.order;

  if (sale.error && !order)
    return (
      <div className="space-y-3">
        <ErrorBanner error={sale.error} onRetry={() => sale.refetch()} />
        <Button variant="secondary" onClick={onFinish}>
          {t("pos.done.next")}
        </Button>
      </div>
    );
  if (!order) return <SkeletonRows rows={4} />;
  if (order.status === "CANCELLED")
    return (
      <section className="mx-auto max-w-xl space-y-4 rounded-card border border-border bg-surface p-6 text-center shadow-card">
        <p className="font-semibold">{t("pos.online.cancelled", { number: order.orderNumber })}</p>
        <Button icon="plus" onClick={onFinish} className="w-full">
          {t("pos.done.next")}
        </Button>
      </section>
    );
  if (order.status !== "PENDING") return <SaleDone sale={sale.data} onNew={onFinish} />;

  const busy = checkout.busy || cash.isPending || cancel.isPending;
  return (
    <section className="mx-auto max-w-xl space-y-4 rounded-card border border-border bg-surface p-5 shadow-card sm:p-6">
      <div className="flex flex-col items-center gap-2 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-surface-tint text-primary">
          <Icon name="clock" size={28} />
        </span>
        <h2 className="font-heading text-xl font-bold">{t("pos.online.waiting")}</h2>
        <p className="font-heading text-3xl font-bold tabular-nums">{formatMoney(order.totals.grandTotal, locale)}</p>
        <p className="text-sm text-muted">{t("pos.online.hint", { number: order.orderNumber })}</p>
      </div>
      <ErrorBanner error={cash.error} />
      <div className="grid gap-2">
        <Button icon="globe" loading={checkout.busy} disabled={busy} onClick={() => checkout.start(orderId)}>
          {t("pos.online.retry")}
        </Button>
        {canCash && (
          <Button variant="secondary" icon="wallet" loading={cash.isPending} disabled={busy} onClick={() => cash.mutate({ orderId, method: "CASH", amount: order.totals.grandTotal, requestId }, { onSuccess: () => refresh(), onError: () => sale.refetch() })}>
            {t("pos.online.takeCash")}
          </Button>
        )}
        <Button variant="dangerOutline" icon="ban" disabled={busy} onClick={() => setConfirming(true)}>
          {t("pos.online.cancel")}
        </Button>
        <Button variant="ghost" disabled={busy} onClick={onFinish}>
          {t("pos.online.later")}
        </Button>
      </div>
      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        danger
        title={t("pos.online.cancel")}
        message={t("pos.online.cancelMessage")}
        confirmLabel={t("pos.online.cancel")}
        onConfirm={async () => {
          await cancel.mutateAsync({ id: orderId, reason: "Counter payment not completed" });
          notify.success(t("pos.online.cancelled", { number: order.orderNumber }));
          refresh();
        }}
      />
    </section>
  );
}
