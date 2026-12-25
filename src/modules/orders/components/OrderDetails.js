"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BackLink, Badge, Button, DetailCard, EmptyState, ErrorBanner, Icon, SkeletonRows, Thumb } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { cartHref } from "@/modules/cart";
import { useI18n } from "@/i18n";
import { formatDate, formatMoney } from "@/lib/format";
import { useOrder } from "../hooks/useOrderQueries";
import { PAYMENT_TONE, STATUS_TONE, statusKey } from "../config/orderOptions";
import { orderHref } from "../config/navigation";
import OrderTracker from "./OrderTracker";
import { CancelDialog, DiscountDialog, StatusDialog } from "./OrderDialogs";
import { isFeatureEnabled } from "@/config/features";
import { OrderInvoiceCard } from "@/modules/invoices";
import { OrderPaymentsCard } from "@/modules/payments";
import { RelatedReturnsCard } from "@/modules/returns";
import { OrderDeliveryCard } from "@/modules/delivery";
import { reviewsHref } from "@/modules/reviews";

/** /dashboard/orders/details?id=5[&placed=1] (useSearchParams -> page Suspense mein) */
export default function OrderDetailsPage() {
  const { t } = useI18n();
  const params = useSearchParams();
  const id = Number(params.get("id"));
  if (!Number.isInteger(id) || id < 1) return <EmptyState icon="receipt" title={t("errors.ORDER_NOT_FOUND")} />;
  return <OrderDetails key={id} orderId={id} placed={params.get("placed") === "1"} autoPay={params.get("pay") === "1"} />;
}

function OrderDetails({ orderId, placed, autoPay }) {
  const { t, locale } = useI18n();
  const { user: me } = useAuth();
  const { data: order, error, isPending, refetch } = useOrder(orderId);
  const [dialog, setDialog] = useState(null); // { type: "status", status } | { type: "cancel" } | { type: "discount" }

  if (isPending) return <SkeletonRows rows={6} />;
  if (error) return <ErrorBanner error={error} onRetry={() => refetch()} />;

  const isCustomer = me.role.scope === "self";
  const money = (v) => formatMoney(v, locale);
  const pickup = order.fulfillment === "pickup";
  const { totals } = order;

  return (
    <div className="space-y-6">
      <BackLink href={orderHref.list}>{t(isCustomer ? "orders.titleMine" : "orders.title")}</BackLink>

      {placed && order.status === "PENDING" && <PlacedHero order={order} money={money} />}

      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="flex flex-wrap items-center gap-2 font-heading text-2xl font-bold tracking-tight sm:text-3xl">
            <span className="font-mono">#{order.orderNumber}</span>
            <Badge tone={STATUS_TONE[order.status]}>{t(statusKey(order.status, order.fulfillment))}</Badge>
            <Badge tone="neutral">
              <Icon name={pickup ? "store" : "truck"} size={12} />
              {t(`orders.fulfillment.${order.fulfillment}`)}
            </Badge>
          </h1>
          <p className="mt-1 text-sm text-muted">
            {t("orders.detail.placedOn", { date: formatDate(order.createdAt, locale, true) })}
            {order.shop && ` · ${order.shop.name}`}
            {order.channel === "pos" && ` · ${t("orders.detail.counter")}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {order.actions.next.map((status) => (
            <Button key={status} icon={status === "OUT_FOR_DELIVERY" ? "truck" : status === "DELIVERED" ? "received" : "send"} onClick={() => setDialog({ type: "status", status })}>
              {t(`orders.action.${pickup && status === "DELIVERED" ? "PICKED_UP" : status}`)}
            </Button>
          ))}
          {order.actions.discount && (
            <Button variant="secondary" icon="rupee" onClick={() => setDialog({ type: "discount" })}>
              {t("orders.detail.discount")}
            </Button>
          )}
          {order.actions.cancel && (
            <Button variant="dangerOutline" icon="ban" onClick={() => setDialog({ type: "cancel" })}>
              {t("orders.detail.cancel")}
            </Button>
          )}
        </div>
      </header>

      <section className="rounded-card border border-border bg-surface p-5 shadow-card">
        <h2 className="mb-5 font-heading text-lg font-semibold sm:text-base">{t("orders.detail.tracking")}</h2>
        <OrderTracker order={order} />
        {order.status === "CANCELLED" && (
          <p className="mt-4 rounded-theme bg-danger-container px-3 py-2 text-sm text-danger">
            {t("orders.detail.cancelledInfo", { by: order.cancelledBy?.name || "-", date: formatDate(order.cancelledAt, locale, true) })}
            {order.cancelReason && ` · ${order.cancelReason}`}
          </p>
        )}
      </section>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <DetailCard title={t("orders.detail.items", { count: totals.itemCount })} icon="package">
            <ul className="divide-y divide-border">
              {order.items.map((i) => (
                <li key={i.id} className="flex items-start gap-3 py-3 first:pt-0">
                  <Thumb url={i.image} icon="package" size={48} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold leading-snug">{i.productName}</p>
                    <p className="text-sm text-muted">
                      {i.variantName} × {i.quantity} · {t("orders.detail.each", { price: money(i.unitPrice) })}
                    </p>
                    <p className="text-xs text-muted">
                      {i.taxInclusive ? t("orders.detail.gstIncluded", { rate: i.gstRate, amount: money(i.gstAmount) }) : t("orders.detail.gstExtra", { rate: i.gstRate, amount: money(i.gstAmount) })}
                      {i.discount > 0 && ` · ${t("orders.detail.lineDiscount", { amount: money(i.discount) })}`}
                      {i.sku && <span className="font-mono"> · {i.sku}</span>}
                    </p>
                    {!isCustomer && i.batches?.length > 0 && (
                      <p className="text-xs text-muted">
                        {t("orders.detail.batch")}:{" "}
                        {i.batches.map((b) => `${b.batchNumber}${b.expiryDate ? ` (${t("orders.detail.exp", { date: formatDate(b.expiryDate, locale) })})` : ""} × ${b.quantity}`).join(", ")}
                      </p>
                    )}
                  </div>
                  <span className="font-mono font-semibold tabular-nums">{money(i.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1.5 border-t border-border pt-3 text-sm">
              <TotalRow label={t("orders.totals.subtotal")} value={money(totals.subtotal)} />
              {totals.discountTotal > 0 && <TotalRow label={t("orders.totals.discount")} value={`− ${money(totals.discountTotal)}`} />}
              <TotalRow label={t("orders.totals.taxable")} value={money(totals.taxableTotal)} muted />
              <TotalRow label={t("orders.totals.gst")} value={money(totals.gstTotal)} muted />
              <TotalRow label={t(pickup ? "orders.totals.pickupCharge" : "orders.totals.deliveryCharge")} value={totals.deliveryCharge > 0 ? money(totals.deliveryCharge) : t("orders.totals.free")} />
              <div className="flex items-center justify-between border-t border-border pt-2">
                <dt className="font-semibold">{t("orders.totals.grand")}</dt>
                <dd className="font-heading text-xl font-bold tabular-nums">{money(totals.grandTotal)}</dd>
              </div>
            </dl>
          </DetailCard>

          <DetailCard title={t("orders.detail.history")} icon="history">
            <ol className="space-y-3">
              {[...order.history].reverse().map((h) => (
                <li key={h.id} className="flex gap-3 text-sm">
                  <span aria-hidden className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${h.toStatus === "CANCELLED" ? "bg-danger" : "bg-primary"}`} />
                  <div className="min-w-0">
                    <p className="font-semibold">{t(statusKey(h.toStatus, order.fulfillment))}</p>
                    <p className="text-xs text-muted">
                      {formatDate(h.at, locale, true)}
                      {h.by && ` · ${h.by.name || t("orders.detail.someone")}`}
                    </p>
                    {h.note && <p className="mt-0.5 break-words">{h.note}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </DetailCard>
        </div>

        <div className="space-y-6">
          {isFeatureEnabled("reviews") && isCustomer && order.status === "DELIVERED" && (
            <Link href={reviewsHref.mine} className="flex items-center gap-3 rounded-card border border-accent bg-accent/15 p-4 text-sm shadow-card hover:border-primary">
              <Icon name="star" size={20} className="shrink-0 text-accent" />
              <span>
                <span className="block font-semibold">{t("reviews.orderPrompt.title")}</span>
                <span className="text-muted">{t("reviews.orderPrompt.message")}</span>
              </span>
            </Link>
          )}
          {isFeatureEnabled("delivery") && <OrderDeliveryCard order={order} />}
          {isFeatureEnabled("invoices") && <OrderInvoiceCard order={order} />}

          {isFeatureEnabled("payments") ? (
            <OrderPaymentsCard order={order} autoPay={autoPay} />
          ) : (
            <DetailCard title={t("orders.detail.payment")} icon="wallet">
              <p className="font-semibold">{t(`orders.paymentMethod.${order.paymentMethod}.${order.fulfillment}`)}</p>
              <p className="mt-1">
                <Badge tone={PAYMENT_TONE[order.paymentStatus]}>{t(`orders.paymentStatus.${order.paymentStatus}`)}</Badge>
              </p>
            </DetailCard>
          )}

          {!isCustomer && order.status === "DELIVERED" && <RelatedReturnsCard type="sales" from={{ orderId: order.id }} />}

          {!isCustomer && (
            <DetailCard title={t("orders.detail.customer")} icon="user">
              <p className="font-semibold">{order.contactName}</p>
              <p className="font-mono text-sm">{order.contactPhone}</p>
              {order.customer?.email && <p className="text-sm text-muted">{order.customer.email}</p>}
            </DetailCard>
          )}

          {pickup ? (
            <AddressCard title={t("orders.detail.pickupPoint")} icon="store" address={order.pickupAddress} />
          ) : (
            <AddressCard title={t("orders.detail.deliveryAddress")} icon="truck" address={order.deliveryAddress} />
          )}
          <AddressCard title={t("orders.detail.billingAddress")} icon="receipt" address={order.billingAddress} />

          {order.customerNote && (
            <DetailCard title={t("orders.detail.note")} icon="edit">
              <p className="whitespace-pre-line break-words text-sm">{order.customerNote}</p>
            </DetailCard>
          )}
        </div>
      </div>

      {dialog?.type === "status" && <StatusDialog order={order} status={dialog.status} onClose={() => setDialog(null)} />}
      {dialog?.type === "cancel" && <CancelDialog order={order} open onClose={() => setDialog(null)} />}
      {dialog?.type === "discount" && <DiscountDialog order={order} open onClose={() => setDialog(null)} />}
    </div>
  );
}

function TotalRow({ label, value, muted = false }) {
  return (
    <div className={`flex items-center justify-between ${muted ? "text-muted" : ""}`}>
      <dt className={muted ? "" : "text-muted"}>{label}</dt>
      <dd className="font-mono tabular-nums">{value}</dd>
    </div>
  );
}

function AddressCard({ title, icon, address }) {
  if (!address) return null;
  return (
    <DetailCard title={title} icon={icon}>
      <address className="space-y-0.5 text-sm not-italic">
        <p className="font-semibold">{address.name}</p>
        {address.phone && <p className="font-mono text-xs">{address.phone}</p>}
        <p>{address.address}</p>
        {address.landmark && <p className="text-muted">{address.landmark}</p>}
        <p>{[address.city, address.state, address.pincode].filter(Boolean).join(", ")}</p>
      </address>
    </DetailCard>
  );
}

/** Order dete hi (Stitch: order confirmation): bada check, order ID, tareeka + haal, pickup ke nirdesh */
function PlacedHero({ order, money }) {
  const { t } = useI18n();
  const pickup = order.fulfillment === "pickup";
  const online = order.paymentMethod === "online";
  const advancePending = order.advanceDue > 0;
  // COD: grahak ko delivery par itna hi dena hai (pehle diya hua ghata kar)
  const amount = money(online ? order.totals.grandTotal : order.amountDue - (order.advanceDue || 0));
  const place = order.pickupAddress;
  return (
    <section role="status" className="grid grid-cols-1 gap-4 lg:grid-cols-5">
      <div className="flex flex-col items-center gap-3 rounded-card border border-border bg-surface px-5 py-8 text-center shadow-card lg:col-span-3">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-success-container text-success">
          <Icon name="badgeCheck" size={34} />
        </span>
        <p className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">{t("orders.placed.orderId", { number: order.orderNumber })}</p>
        <h2 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">{t(pickup ? "orders.placed.headPickup" : "orders.placed.headDelivery")}</h2>
        <p className="max-w-xl text-sm text-muted sm:text-base">
          {advancePending
            ? t("orders.placed.advance", { advance: money(order.advanceDue), amount })
            : t(online ? "orders.placed.online" : pickup ? "orders.placed.pickup" : "orders.placed.delivery", { amount })}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Badge tone="success">{t("orders.placed.method", { method: t(`orders.paymentMethod.${order.paymentMethod}.${order.fulfillment}`) })}</Badge>
          <Badge tone={PAYMENT_TONE[order.paymentStatus]}>{t("orders.placed.status", { status: t(`orders.paymentStatus.${order.paymentStatus}`) })}</Badge>
        </div>
        <div className="mt-2 flex flex-wrap justify-center gap-3">
          <Link href={cartHref.catalog} className="inline-flex items-center gap-2 rounded-theme bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-secondary hover:text-secondary-foreground">
            <Icon name="store" />
            {t("cart.continueShopping")}
          </Link>
          <Link href={orderHref.list} className="inline-flex items-center gap-2 rounded-theme border border-border px-5 py-2.5 text-sm font-semibold hover:bg-surface-muted">
            <Icon name="history" />
            {t("orders.placed.viewOrders")}
          </Link>
        </div>
      </div>
      <div className="flex flex-col gap-3 rounded-card bg-surface-tint p-5 lg:col-span-2">
        <h3 className="flex items-center gap-2 font-heading text-lg font-semibold">
          <Icon name={pickup ? "store" : "truck"} className="text-primary" />
          {t(pickup ? "orders.placed.pickupTitle" : "orders.placed.deliveryTitle")}
        </h3>
        <dl className="space-y-2 text-sm">
          {pickup && place && (
            <div>
              <dt className="inline font-semibold">{t("orders.placed.shop")}: </dt>
              <dd className="inline text-muted">{[place.name, place.address, place.city, place.pincode].filter(Boolean).join(", ")}</dd>
            </div>
          )}
          {pickup && place?.phone && (
            <div>
              <dt className="inline font-semibold">{t("orders.placed.phone")}: </dt>
              <dd className="inline font-mono text-muted">{place.phone}</dd>
            </div>
          )}
          {!pickup && order.deliveryAddress && (
            <div>
              <dt className="inline font-semibold">{t("orders.placed.address")}: </dt>
              <dd className="inline text-muted">{[order.deliveryAddress.address, order.deliveryAddress.city, order.deliveryAddress.pincode].filter(Boolean).join(", ")}</dd>
            </div>
          )}
          <div>
            <dt className="inline font-semibold">{t("orders.placed.carry")}: </dt>
            <dd className="inline text-muted">
              {t(online ? "orders.placed.carryOnline" : "orders.placed.carryCash", { number: order.orderNumber, amount })}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
