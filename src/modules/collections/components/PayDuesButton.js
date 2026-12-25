"use client";

import { useState } from "react";
import { Badge, Button, Dialog, EmptyState, ErrorBanner, Icon, SkeletonRows, TextField, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formatMoney } from "@/lib/format";
import { usePaymentConfig } from "@/modules/payments/hooks/usePaymentQueries";
import { useOnlineCheckout } from "@/modules/payments/hooks/useOnlineCheckout";
import { MockGatewayDialog } from "@/modules/payments/components/PaymentDialogs";
import { khataCheckout } from "@/modules/khata/services/khata.service";
import { useDues } from "../hooks/useCollectionsQueries";

/**
 * Grahak: "Abhi chukayein" -> apna saara baaki (orders + khate), har ek ka apna Pay button.
 *   <PayDuesButton />                 sab baaki
 *   <PayDuesButton accountId={5} />   sirf ye khata
 * Paisa kitna baaki hai ye backend tay karta hai. Gateway khulne se pehle dialog band:
 * native <dialog> sabse upar rehta hai, Razorpay uske peeche chhup jaata.
 */
export default function PayDuesButton({ accountId }) {
  const { t } = useI18n();
  const notify = useNotify();
  const [open, setOpen] = useState(false);
  const checkout = useOnlineCheckout({
    onSuccess: () => notify.success(t("payments.online.success")),
    onFailure: (err) => notify.error(err || t("payments.online.failed")),
  });
  const pay = (target, options) => {
    setOpen(false);
    checkout.start(target, options);
  };

  return (
    <>
      <Button size="sm" icon="wallet" loading={checkout.busy && !checkout.mock} onClick={() => setOpen(true)}>
        {t("collections.pay.action")}
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={t("collections.pay.title")} description={accountId ? undefined : t("collections.pay.description")} size="sm">
        <DueList accountId={accountId} onPay={pay} />
      </Dialog>
      {checkout.mock && <MockGatewayDialog amount={checkout.mock.amount} busy={checkout.busy} onResult={checkout.finishMock} onClose={checkout.closeMock} />}
    </>
  );
}

function DueList({ accountId, onPay }) {
  const { t } = useI18n();
  const dues = useDues({ filter: "all", limit: 50 });
  if (dues.isPending) return <SkeletonRows rows={2} />;
  if (dues.error) return <ErrorBanner error={dues.error} onRetry={() => dues.refetch()} />;
  const accounts = dues.data.accounts.filter((a) => a.balance.outstanding > 0 && (!accountId || a.id === accountId));
  const orders = accountId ? [] : dues.data.orders.filter((o) => o.amountDue > 0);
  if (!accounts.length && !orders.length) return <EmptyState icon="badgeCheck" title={t("collections.pay.nothing")} />;
  return (
    <div className="space-y-3">
      <ul className="space-y-3">
        {accounts.map((a) => (
          <KhataDue key={`k${a.id}`} account={a} onPay={onPay} />
        ))}
        {orders.map((o) => (
          <OrderDue key={`o${o.id}`} order={o} onPay={onPay} />
        ))}
      </ul>
      <p className="flex items-start gap-1.5 text-xs text-muted">
        <Icon name="lock" size={14} className="mt-0.5 shrink-0" />
        {t("payments.online.secure")}
      </p>
    </div>
  );
}

function KhataDue({ account, onPay }) {
  const { t, locale } = useI18n();
  const due = account.balance.outstanding;
  const [text, setText] = useState(String(due));
  const amount = Number(text);
  const bad = !/^\d+(\.\d{1,2})?$/.test(text.trim()) || amount < 1 || amount > due;
  return (
    <DueItem title={t("collections.pay.khata", { shop: account.shop?.name || "" })} due={due} overdue={account.balance.overdue > 0} shopId={account.shop?.id}>
      <form
        noValidate
        className="space-y-3 pt-1"
        onSubmit={(e) => {
          e.preventDefault();
          if (!bad) onPay({ accountId: account.id, amount }, { via: khataCheckout, shopName: account.shop?.name });
        }}
      >
        <TextField
          label={t("collections.pay.amount")}
          inputMode="decimal"
          autoComplete="off"
          value={text}
          onChange={(e) => setText(e.target.value)}
          hint={t("collections.pay.amountHint")}
          error={bad ? t("collections.pay.amountBad", { max: formatMoney(due, locale) }) : undefined}
        />
        <Button type="submit" size="sm" icon="wallet" disabled={bad} className="w-full">
          {bad ? t("collections.pay.action") : t("collections.pay.pay", { amount: formatMoney(amount, locale) })}
        </Button>
      </form>
    </DueItem>
  );
}

function OrderDue({ order, onPay }) {
  const { t, locale } = useI18n();
  return (
    <DueItem title={t("collections.pay.order", { number: order.orderNumber })} due={order.amountDue} shopId={order.shopId}>
      <Button size="sm" icon="wallet" className="w-full" onClick={() => onPay(order.id)}>
        {t("collections.pay.pay", { amount: formatMoney(order.amountDue, locale) })}
      </Button>
    </DueItem>
  );
}

/** Ek baaki: naam + rakam; shop online leti ho to children (Pay), warna UPI ID / dukaan par */
function DueItem({ title, due, overdue = false, shopId, children }) {
  const { t, locale } = useI18n();
  const config = usePaymentConfig(shopId);
  const upi = config.data?.upi;
  return (
    <li className="space-y-2.5 rounded-theme border border-border p-3">
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 truncate text-sm font-semibold">{title}</p>
        <span className="flex shrink-0 items-center gap-2">
          {overdue && <Badge tone="danger">{t("dashboard.overdue")}</Badge>}
          <span className="font-mono text-sm font-bold tabular-nums text-danger">{formatMoney(due, locale)}</span>
        </span>
      </div>
      {config.isPending ? (
        <p className="h-9 animate-pulse rounded-theme bg-surface-muted" />
      ) : config.error ? (
        <ErrorBanner error={config.error} onRetry={() => config.refetch()} />
      ) : config.data.online.enabled ? (
        children
      ) : upi ? (
        <p className="text-sm">
          {t("collections.pay.upi")}: <strong className="font-mono">{upi.id}</strong>
        </p>
      ) : (
        <p className="text-sm text-muted">{t("collections.pay.offline")}</p>
      )}
    </li>
  );
}
