"use client";

import { useState } from "react";
import Link from "next/link";
import { Badge, Button, ErrorBanner, Icon, PageHeader, SegmentedControl, SkeletonRows, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { useMyAssignments, useMyProfile, useRespondAssignment, useSetMyAvailability } from "../hooks/useDeliveryQueries";
import { RejectDialog } from "./AssignmentDialogs";
import { AVAILABILITY_TONE, VERIFICATION_TONE } from "../config/deliveryOptions";
import { deliveryHref } from "../config/navigation";
import { DeliveryOrders, PerformanceCards } from "./PartnerParts";
import { DeliveryStatusBadge } from "./TrackingParts";

// Delivery partner ka apna page: online / offline, aaj ka kaam, assign hue orders (maano / mana karo,
// maane hue -> "Delivery kholo": kadam, live GPS, map), itihaas.
export default function MyDeliveries() {
  const { t } = useI18n();
  const notify = useNotify();
  const me = useMyProfile();
  const availability = useSetMyAvailability();
  const [rejecting, setRejecting] = useState(null); // assignment
  const assignments = useMyAssignments();
  const respond = useRespondAssignment();
  // order -> uska chalu assignment (PENDING: maano / mana karo; ACCEPTED: nikla / pahuncha)
  const byOrder = new Map((assignments.data || []).map((a) => [a.order?.id, a]));
  const waiting = (assignments.data || []).filter((a) => a.status === "PENDING");

  if (me.isPending) return <SkeletonRows rows={5} />;
  if (me.error) return <ErrorBanner error={me.error} onRetry={() => me.refetch()} />;
  const p = me.data;
  const online = p.availability !== "OFFLINE";

  return (
    <div className="space-y-6">
      <PageHeader title={t("delivery.mine.title")} description={t("delivery.mine.description", { shop: p.shop?.name || "-" })} />
      <section className="flex flex-col gap-3 rounded-card border border-border bg-surface p-5 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="flex flex-wrap items-center gap-2">
            <Badge tone={AVAILABILITY_TONE[p.availability]}>{t(`delivery.availability.${p.availability}`)}</Badge>
            <Badge tone={VERIFICATION_TONE[p.verificationStatus]}>{t(`delivery.verification.${p.verificationStatus}`)}</Badge>
          </p>
          <p className="text-sm text-muted">{t(p.verificationStatus === "VERIFIED" ? (p.availability === "BUSY" ? "delivery.mine.busyHint" : "delivery.mine.onlineHint") : "delivery.mine.notVerified")}</p>
        </div>
        <SegmentedControl
          label={t("delivery.profile.availability")}
          value={online ? "AVAILABLE" : "OFFLINE"}
          onChange={(v) => availability.mutate(v, { onSuccess: () => notify.success(t(`delivery.mine.now.${v}`)), onError: notify.error })}
          options={[
            { value: "AVAILABLE", label: t("delivery.mine.goOnline"), icon: "power" },
            { value: "OFFLINE", label: t("delivery.mine.goOffline"), icon: "moon" },
          ]}
        />
      </section>

      {waiting.length > 0 && (
        <p role="status" className="flex items-center gap-2 rounded-theme bg-accent/25 px-4 py-3 text-sm font-semibold">
          <Icon name="bell" />
          {t("delivery.mine.newWaiting", { count: waiting.length })}
        </p>
      )}

      <PerformanceCards performance={p.performance} />

      <DeliveryOrders
        title={t("delivery.mine.orders")}
        mine
        linkToOrder={false}
        renderActions={(o) => {
          const a = byOrder.get(o.id);
          if (a?.status === "PENDING") {
            return (
              <span className="flex gap-2">
                <Button size="sm" icon="badgeCheck" loading={respond.isPending && respond.variables?.id === a.id} onClick={() => respond.mutate({ id: a.id, accept: true }, { onSuccess: () => notify.success(t("delivery.mine.accepted", { number: o.orderNumber })), onError: notify.error })}>
                  {t("delivery.mine.accept")}
                </Button>
                <Button size="sm" variant="dangerOutline" onClick={() => setRejecting(a)}>
                  {t("delivery.mine.reject")}
                </Button>
              </span>
            );
          }
          if (a?.status !== "ACCEPTED") return null;
          return (
            <span className="flex flex-wrap items-center gap-2">
              <DeliveryStatusBadge status={a.deliveryStatus} />
              <Link href={deliveryHref.active(o.id)} className="inline-flex min-h-9 items-center gap-1.5 rounded-theme bg-primary px-3 text-sm font-semibold text-primary-foreground hover:opacity-90">
                <Icon name="navigation" size={16} />
                {t("delivery.mine.open")}
              </Link>
            </span>
          );
        }}
      />

      {rejecting && <RejectDialog assignment={rejecting} onClose={() => setRejecting(null)} />}
    </div>
  );
}
