"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button, ConfirmDialog, DetailCard, EmptyState, ErrorBanner, Icon, PageHeader, SkeletonRows, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formatDate, formatMoney } from "@/lib/format";
import { useDropLocation, useTracking } from "../hooks/useDeliveryQueries";
import { currentPosition } from "../utils/geo";
import { DeliveryStatusBadge, PartnerSummary, TrackingMapCard, TrackingSteps, TrackingTimeline, failureText } from "./TrackingParts";
import { DeliveryOtpCard, DeliveryProofCard } from "./ProofParts";

const ORDER_DETAILS = (id) => `/dashboard/orders/details?id=${id}`;

/** Order ki haalat ek sandesh mein (upar wala banner) */
function StatusBanner({ tracking }) {
  const { t, locale } = useI18n();
  const { order, delivery } = tracking;
  let tone = "bg-surface-tint text-text";
  let icon = "clock";
  let text;
  if (order.status === "DELIVERED") {
    tone = "bg-success-container text-text";
    icon = "received";
    text = t("delivery.track.banner.delivered", { date: formatDate(order.deliveredAt, locale, true) });
  } else if (order.status === "CANCELLED") {
    icon = "ban";
    text = t("delivery.track.banner.cancelled");
  } else if (delivery?.status === "FAILED") {
    tone = "bg-danger-container text-text";
    icon = "alert";
    text = t("delivery.track.banner.failed", { reason: failureText(t, delivery.failureReason, tracking.viewer === "customer" ? null : delivery.failureNote) });
  } else if (!delivery) {
    text = t(order.status === "PENDING" ? "delivery.track.banner.pending" : "delivery.track.banner.noPartner");
  } else {
    icon = "truck";
    text = t(`delivery.track.banner.${delivery.deliveryStatus}`, { name: delivery.partner?.name || "" });
  }
  return (
    <p role="status" className={`flex items-start gap-2 rounded-theme px-4 py-3 text-sm font-semibold ${tone}`}>
      <Icon name={icon} className="mt-0.5" />
      {text}
    </p>
  );
}

/** Customer: apni marzi se ghar ki GPS location dena / hatana (sahmati dialog ke saath) */
function DropLocationControl({ tracking }) {
  const { t, locale } = useI18n();
  const notify = useNotify();
  const drop = useDropLocation();
  const [asking, setAsking] = useState(false);
  const [locating, setLocating] = useState(false);
  const orderId = tracking.order.id;

  const share = async () => {
    setLocating(true);
    try {
      const point = await currentPosition();
      await drop.mutateAsync({ orderId, point: { lat: point.lat, lng: point.lng, accuracy: point.accuracy } });
      notify.success(t("delivery.track.drop.saved"));
    } catch (err) {
      if (err.geo) notify.error(t(`delivery.track.geo.${err.geo}`));
      else notify.error(err);
    } finally {
      setLocating(false);
    }
  };

  return (
    <div className="space-y-2 border-t border-border pt-3">
      {tracking.drop ? (
        <>
          <p className="flex items-center gap-2 text-sm">
            <Icon name="mapPin" size={16} className="text-primary" />
            {t("delivery.track.drop.shared", { date: formatDate(tracking.drop.consentAt, locale, true) })}
          </p>
          {tracking.canShareDrop && (
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" icon="locate" loading={locating} onClick={share}>
                {t("delivery.track.drop.update")}
              </Button>
              <Button size="sm" variant="ghost" icon="mapPinOff" loading={drop.isPending && !locating} onClick={() => drop.mutate({ orderId }, { onSuccess: () => notify.success(t("delivery.track.drop.removed")), onError: notify.error })}>
                {t("delivery.track.drop.remove")}
              </Button>
            </div>
          )}
        </>
      ) : tracking.canShareDrop ? (
        <>
          <p className="text-sm text-muted">{t("delivery.track.drop.hint")}</p>
          <Button size="sm" variant="secondary" icon="locate" loading={locating} onClick={() => setAsking(true)}>
            {t("delivery.track.drop.share")}
          </Button>
        </>
      ) : null}
      <ConfirmDialog
        open={asking}
        onClose={() => setAsking(false)}
        onConfirm={share}
        title={t("delivery.track.drop.consentTitle")}
        message={t("delivery.track.drop.consentMessage")}
        confirmLabel={t("delivery.track.drop.consentConfirm")}
      />
    </div>
  );
}

/**
 * /dashboard/orders/track?id=5 - customer (apna order), shop (apni shop). Raste mein har ~15 sec taaza.
 * Kadam, map (partner ki live location sirf sahmati + raste mein), partner, ghar ki location, itihaas.
 */
export default function OrderTrackingPage() {
  const { t, locale } = useI18n();
  const params = useSearchParams();
  const id = Number(params.get("id")) || null;
  const query = useTracking(id);

  if (!id) return <EmptyState icon="alert" title={t("delivery.track.notFound")} />;
  if (query.isPending) return <SkeletonRows rows={6} />;
  if (query.error) return <ErrorBanner error={query.error} onRetry={() => query.refetch()} />;
  const tr = query.data;
  const { order, delivery } = tr;
  const customer = tr.viewer === "customer";
  const address = order.deliveryAddress;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("delivery.track.title", { number: order.orderNumber })}
        description={t(customer ? "delivery.track.descriptionCustomer" : "delivery.track.descriptionShop")}
        actions={
          <Link href={ORDER_DETAILS(order.id)} className="inline-flex min-h-10 items-center gap-1.5 rounded-theme border border-border bg-surface px-3 text-sm font-semibold hover:bg-surface-muted">
            <Icon name="receipt" size={16} />
            {t("delivery.track.orderDetails")}
          </Link>
        }
      />

      {order.fulfillment !== "delivery" ? (
        <EmptyState icon="store" title={t("delivery.track.pickupTitle")} message={t("delivery.track.pickupMessage")} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            {tr.otp && <DeliveryOtpCard orderId={order.id} otp={tr.otp} />}
            <section className="space-y-4 rounded-card border border-border bg-surface p-5 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">{t("delivery.track.progress")}</h2>
                <DeliveryStatusBadge status={order.status === "DELIVERED" ? "DELIVERED" : delivery?.deliveryStatus} />
              </div>
              <StatusBanner tracking={tr} />
              {delivery?.status !== "FAILED" && order.status !== "CANCELLED" && <TrackingSteps delivery={delivery} orderStatus={order.status} />}
            </section>
            {tr.proofAvailable && <DeliveryProofCard orderId={order.id} />}
            <TrackingMapCard tracking={tr} />
          </div>

          <div className="space-y-6">
            {delivery?.partner && (
              <DetailCard title={t("delivery.track.partnerLabel")} icon="truck">
                <PartnerSummary delivery={delivery} />
              </DetailCard>
            )}
            <DetailCard title={t("delivery.track.deliverTo")} icon="home">
              <address className="space-y-0.5 text-sm not-italic">
                <p className="font-semibold">{address?.name || order.contactName}</p>
                {!customer && order.contactPhone && (
                  <a href={`tel:${order.contactPhone}`} className="font-mono text-xs text-primary hover:underline">
                    {order.contactPhone}
                  </a>
                )}
                <p>{address?.address}</p>
                {address?.landmark && <p className="text-muted">{address.landmark}</p>}
                <p>{[address?.city, address?.state, address?.pincode].filter(Boolean).join(", ")}</p>
              </address>
              {order.amountDue > 0 && order.status !== "CANCELLED" && (
                <p className="mt-3 rounded-theme bg-accent/20 px-3 py-2 text-sm font-semibold">{t("delivery.track.payOnDelivery", { amount: formatMoney(order.amountDue, locale) })}</p>
              )}
              {customer ? (
                <div className="mt-3">
                  <DropLocationControl tracking={tr} />
                </div>
              ) : (
                tr.drop && (
                  <p className="mt-3 flex items-center gap-2 border-t border-border pt-3 text-sm">
                    <Icon name="mapPin" size={16} className="text-primary" />
                    {t("delivery.track.drop.customerShared")}
                  </p>
                )
              )}
            </DetailCard>
            {order.shop && customer && (
              <DetailCard title={t("delivery.track.shop")} icon="store">
                <p className="font-semibold">{order.shop.name}</p>
                {order.shop.phone && (
                  <a href={`tel:${order.shop.phone}`} className="inline-flex items-center gap-1 font-mono text-sm text-primary hover:underline">
                    <Icon name="phone" size={14} />
                    {order.shop.phone}
                  </a>
                )}
              </DetailCard>
            )}
            <DetailCard title={t("delivery.track.history")} icon="history">
              <TrackingTimeline timeline={tr.timeline} />
            </DetailCard>
          </div>
        </div>
      )}
    </div>
  );
}
