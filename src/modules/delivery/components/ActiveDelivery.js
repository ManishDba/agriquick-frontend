"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Button,
  ConfirmDialog,
  DetailCard,
  EmptyState,
  ErrorBanner,
  Icon,
  PageHeader,
  SelectField,
  SkeletonRows,
  TextAreaField,
  TextField,
  useNotify,
} from "@/components/ui";
import { useI18n } from "@/i18n";
import { formatDate, formatMoney, formErrors } from "@/lib/format";
import {
  useDeliveryStep,
  useLocationSharing,
  useMyProfile,
  useTracking,
} from "../hooks/useDeliveryQueries";
import useLiveLocation from "../hooks/useLiveLocation";
import {
  CAN_FAIL,
  FAILURE_REASONS,
  NEXT_STEPS,
} from "../config/deliveryOptions";
import { deliveryHref } from "../config/navigation";
import { ActionDialog } from "./AssignmentDialogs";
import {
  DeliveryStatusBadge,
  TrackingMapCard,
  TrackingSteps,
  TrackingTimeline,
  timeAgo,
} from "./TrackingParts";
import { DeliveryProofCard } from "./ProofParts";

const FAIL_FIELDS = {
  FAILURE_REASON_REQUIRED: "reason",
  FAILURE_REASON_INVALID: "reason",
};

/** Delivery nahi ho payi: wajah (zaroori) + note (OTHER par zaroori). Maal dukaan wapas jaayega. */
function FailDialog({ assignmentId, orderNumber, withPoint, onClose }) {
  const { t } = useI18n();
  const notify = useNotify();
  const step = useDeliveryStep();
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const { fields, rest } = formErrors(step.error, t, FAIL_FIELDS);
  return (
    <ActionDialog
      title={t("delivery.active.fail.title", { number: orderNumber })}
      description={t("delivery.active.fail.hint")}
      busy={step.isPending}
      danger
      confirmLabel={t("delivery.active.fail.confirm")}
      onClose={onClose}
      onConfirm={() =>
        step.mutate(
          { assignmentId, status: "FAILED", reason, note, ...withPoint() },
          {
            onSuccess: () => {
              notify.success(t("delivery.active.fail.done"));
              onClose();
            },
          },
        )
      }
    >
      <div className="space-y-3">
        <ErrorBanner error={rest} />
        <SelectField
          label={t("delivery.active.fail.reason")}
          required
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder={t("delivery.active.fail.choose")}
          options={FAILURE_REASONS.map((r) => ({
            value: r,
            label: t(`delivery.track.failure.${r}`),
          }))}
          error={fields.reason}
        />
        <TextAreaField
          label={t("delivery.active.fail.note")}
          required={reason === "OTHER"}
          maxLength={300}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          error={fields.note}
        />
      </div>
    </ActionDialog>
  );
}

/** Live location ki sahmati: chalu karne se pehle saaf batao kya, kab tak, kisko dikhega */
function LocationSharingCard({ profile, live, active }) {
  const { t, locale } = useI18n();
  const notify = useNotify();
  const sharing = useLocationSharing();
  const [asking, setAsking] = useState(false);
  const on = profile.locationSharing;
  const stateText = on
    ? t(`delivery.active.gps.${active ? live.state : "idle"}`)
    : t("delivery.active.gps.off");
  return (
    <DetailCard title={t("delivery.active.gps.title")} icon="navigation">
      <div className="space-y-3">
        <p className="flex items-start gap-2 text-sm" role="status">
          <Icon
            name={
              on && live.state === "sharing"
                ? "navigation"
                : on
                  ? "locate"
                  : "mapPinOff"
            }
            size={16}
            className={`mt-0.5 ${on && live.state === "sharing" ? "text-primary" : "text-muted"}`}
          />
          <span>
            {stateText}
            {on && live.lastSentAt && (
              <span className="text-muted">
                {" "}
                ·{" "}
                {t("delivery.track.updated", {
                  when: timeAgo(live.lastSentAt, locale),
                })}
              </span>
            )}
          </span>
        </p>
        {on && profile.locationConsentAt && (
          <p className="text-xs text-muted">
            {t("delivery.active.gps.since", {
              date: formatDate(profile.locationConsentAt, locale, true),
            })}
          </p>
        )}
        {on ? (
          <Button
            size="sm"
            variant="secondary"
            icon="mapPinOff"
            loading={sharing.isPending}
            onClick={() =>
              sharing.mutate(false, {
                onSuccess: () =>
                  notify.success(t("delivery.active.gps.stopped")),
                onError: notify.error,
              })
            }
          >
            {t("delivery.active.gps.stop")}
          </Button>
        ) : (
          <Button size="sm" icon="navigation" onClick={() => setAsking(true)}>
            {t("delivery.active.gps.start")}
          </Button>
        )}
        {on && (
          <p className="text-xs text-muted">
            {t("delivery.active.gps.keepOpen")}
          </p>
        )}
      </div>
      <ConfirmDialog
        open={asking}
        onClose={() => setAsking(false)}
        onConfirm={async () => {
          await sharing.mutateAsync(true);
          notify.success(t("delivery.active.gps.started"));
        }}
        title={t("delivery.active.gps.consentTitle")}
        message={t("delivery.active.gps.consentMessage")}
        confirmLabel={t("delivery.active.gps.consentConfirm")}
      />
    </DetailCard>
  );
}

/**
 * /dashboard/deliveries/active?order=5 - partner ki chal rahi delivery: agla kadam, fail, live GPS (sahmati),
 * map (apni location + customer ki ghar-location), customer se baat / raasta, itihaas.
 */
export default function ActiveDeliveryPage() {
  const { t, locale } = useI18n();
  const notify = useNotify();
  const params = useSearchParams();
  const orderId = Number(params.get("order")) || null;
  const query = useTracking(orderId);
  const me = useMyProfile();
  const step = useDeliveryStep();
  const [note, setNote] = useState("");
  const [confirm, setConfirm] = useState(null); // status
  const [failing, setFailing] = useState(false);
  const delivery = query.data?.delivery;
  const active = delivery?.status === "ACCEPTED";
  const live = useLiveLocation(Boolean(active && me.data?.locationSharing));

  if (!orderId)
    return <EmptyState icon="alert" title={t("delivery.track.notFound")} />;
  if (query.isPending || me.isPending) return <SkeletonRows rows={6} />;
  if (query.error || me.error)
    return (
      <ErrorBanner
        error={query.error || me.error}
        onRetry={() => (query.error ? query.refetch() : me.refetch())}
      />
    );
  const tr = query.data;
  const { order } = tr;
  const address = order.deliveryAddress;
  // Kadam ke saath abhi ki location (sirf sahmati par; backend bhi jaanchta hai)
  const withPoint = () =>
    me.data.locationSharing && live.latest.current
      ? {
          lat: live.latest.current.lat,
          lng: live.latest.current.lng,
          accuracy: live.latest.current.accuracy,
        }
      : {};
  const next = active ? NEXT_STEPS[delivery.deliveryStatus] || [] : [];
  const notPacked =
    delivery?.deliveryStatus === "ACCEPTED" &&
    ["CONFIRMED", "PROCESSING"].includes(order.status);
  const destination = tr.drop
    ? `${tr.drop.lat},${tr.drop.lng}`
    : [address?.address, address?.city, address?.state, address?.pincode]
        .filter(Boolean)
        .join(", ");

  const run = (status) =>
    step
      .mutateAsync({
        assignmentId: delivery.assignmentId,
        status,
        note: note.trim() || undefined,
        ...withPoint(),
      })
      .then(() => {
        setNote("");
        notify.success(
          t(`delivery.active.done.${status}`, { number: order.orderNumber }),
        );
      });

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("delivery.active.title", { number: order.orderNumber })}
        description={t("delivery.active.description")}
        actions={
          <Link
            href={deliveryHref.mine}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-theme border border-border bg-surface px-3 text-sm font-semibold hover:bg-surface-muted"
          >
            <Icon name="arrowLeft" size={16} />
            {t("delivery.active.back")}
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="space-y-4 rounded-card border border-border bg-surface p-5 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">
                {t("delivery.active.statusTitle")}
              </h2>
              <DeliveryStatusBadge status={delivery?.deliveryStatus} />
            </div>
            {delivery?.status !== "FAILED" && (
              <TrackingSteps delivery={delivery} orderStatus={order.status} />
            )}

            {!active ? (
              <p
                role="status"
                className="rounded-theme bg-surface-tint px-4 py-3 text-sm font-semibold"
              >
                {t(`delivery.active.closed.${delivery?.status || "NONE"}`)}
              </p>
            ) : (
              <div className="space-y-3">
                {notPacked && (
                  <p className="flex items-center gap-2 rounded-theme bg-accent/20 px-4 py-3 text-sm font-semibold">
                    <Icon name="clock" size={16} />
                    {t("delivery.mine.waitingPacking")}
                  </p>
                )}
                {next.length > 0 && (
                  <TextField
                    label={t("delivery.active.note")}
                    maxLength={300}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={t("delivery.active.notePlaceholder")}
                  />
                )}
                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                  {next.map((s, i) =>
                    s === "DELIVERED" && tr.proofRequired ? (
                      <Link
                        key={s}
                        href={deliveryHref.confirm(order.id)}
                        className={`inline-flex min-h-12 items-center justify-center gap-1.5 rounded-theme px-4 text-sm font-semibold sm:min-h-10 ${i === 0 ? "bg-primary text-primary-foreground hover:opacity-90" : "border border-border bg-surface text-text hover:border-primary hover:text-primary"}`}
                      >
                        <Icon name="badgeCheck" size={16} />
                        {t("delivery.proof.confirmAction")}
                      </Link>
                    ) : (
                      <Button
                        key={s}
                        icon={
                          s === "DELIVERED"
                            ? "received"
                            : s === "PICKED_UP"
                              ? "package"
                              : s === "ARRIVING"
                                ? "navigation"
                                : "truck"
                        }
                        variant={i === 0 ? "primary" : "secondary"}
                        disabled={
                          (s === "PICKED_UP" && notPacked) || step.isPending
                        }
                        loading={step.isPending && step.variables?.status === s}
                        onClick={() =>
                          s === "DELIVERED"
                            ? setConfirm(s)
                            : run(s).catch(notify.error)
                        }
                        className="min-h-12 sm:min-h-10"
                      >
                        {t(`delivery.active.action.${s}`)}
                      </Button>
                    ),
                  )}
                  {CAN_FAIL.includes(delivery.deliveryStatus) && (
                    <Button
                      variant="dangerOutline"
                      icon="alert"
                      onClick={() => setFailing(true)}
                      className="min-h-12 sm:min-h-10"
                    >
                      {t("delivery.active.action.FAILED")}
                    </Button>
                  )}
                </div>
              </div>
            )}
          </section>
          {tr.proofAvailable && <DeliveryProofCard orderId={order.id} />}
          <TrackingMapCard tracking={tr} />
        </div>

        <div className="space-y-6">
          <DetailCard title={t("delivery.track.deliverTo")} icon="home">
            <address className="space-y-0.5 text-sm not-italic">
              <p className="font-semibold">
                {address?.name || order.contactName}
              </p>
              <p>{address?.address}</p>
              {address?.landmark && (
                <p className="text-muted">{address.landmark}</p>
              )}
              <p>
                {[address?.city, address?.state, address?.pincode]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            </address>
            {tr.drop && (
              <p className="mt-2 flex items-center gap-2 text-xs text-muted">
                <Icon name="mapPin" size={14} className="text-primary" />
                {t("delivery.track.drop.customerShared")}
              </p>
            )}
            {order.amountDue > 0 && (
              <p className="mt-3 rounded-theme bg-accent/20 px-3 py-2 text-sm font-semibold">
                {t("delivery.active.collect", {
                  amount: formatMoney(order.amountDue, locale),
                })}
              </p>
            )}
            {active && (
              <div className="mt-3 flex flex-wrap gap-2">
                {order.contactPhone && (
                  <a
                    href={`tel:${order.contactPhone}`}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-theme border border-border px-3 text-sm font-semibold text-primary hover:bg-surface-tint"
                  >
                    <Icon name="phone" size={16} />
                    {t("delivery.active.callCustomer")}
                  </a>
                )}
                {destination && (
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-theme border border-border px-3 text-sm font-semibold text-primary hover:bg-surface-tint"
                  >
                    <Icon name="navigation" size={16} />
                    {t("delivery.active.directions")}
                  </a>
                )}
              </div>
            )}
          </DetailCard>
          {active && (
            <LocationSharingCard
              profile={me.data}
              live={live}
              active={active}
            />
          )}
          <DetailCard title={t("delivery.track.history")} icon="history">
            <TrackingTimeline timeline={tr.timeline} />
          </DetailCard>
        </div>
      </div>

      {failing && (
        <FailDialog
          assignmentId={delivery.assignmentId}
          orderNumber={order.orderNumber}
          withPoint={withPoint}
          onClose={() => setFailing(false)}
        />
      )}
      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        onConfirm={() => run("DELIVERED")}
        title={t("delivery.mine.confirm.DELIVERED", {
          number: order.orderNumber,
        })}
        message={
          order.amountDue > 0
            ? t("delivery.mine.collectFirst", {
                amount: formatMoney(order.amountDue, locale),
              })
            : t("delivery.mine.confirmMessage")
        }
        confirmLabel={t("delivery.active.action.DELIVERED")}
      />
    </div>
  );
}
