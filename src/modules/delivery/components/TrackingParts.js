"use client";

import dynamic from "next/dynamic";
import { Badge, DetailCard, Icon, SkeletonRows } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formatDate } from "@/lib/format";
import { DELIVERY_STATUS_ICON, DELIVERY_STATUS_TONE, TRACK_STEPS } from "../config/deliveryOptions";
import { distanceKm } from "../utils/geo";

// Tracking ke hisse: customer, shop aur partner teeno pages par wahi.

// Leaflet sirf browser mein (server render nahi)
const DeliveryMap = dynamic(() => import("./DeliveryMap"), { ssr: false, loading: () => <SkeletonRows rows={4} /> });

/** "3 min pehle" jaisa (Intl) */
export const timeAgo = (value, locale) => {
  if (!value) return "";
  const sec = Math.round((new Date(value).getTime() - Date.now()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", { numeric: "auto" });
  if (Math.abs(sec) < 60) return rtf.format(sec, "second");
  if (Math.abs(sec) < 3600) return rtf.format(Math.round(sec / 60), "minute");
  if (Math.abs(sec) < 86_400) return rtf.format(Math.round(sec / 3600), "hour");
  return rtf.format(Math.round(sec / 86_400), "day");
};

export function DeliveryStatusBadge({ status }) {
  const { t } = useI18n();
  if (!status) return null;
  return (
    <Badge tone={DELIVERY_STATUS_TONE[status]}>
      <Icon name={DELIVERY_STATUS_ICON[status]} size={12} />
      {t(`delivery.track.status.${status}`)}
    </Badge>
  );
}

/** Kadmon ki seedhi: ho chuke (bhare), abhi wala (ubhra), baaki (khaali). FAILED par alag sandesh. */
export function TrackingSteps({ delivery, orderStatus }) {
  const { t } = useI18n();
  const current = orderStatus === "DELIVERED" ? "DELIVERED" : delivery?.deliveryStatus;
  const index = TRACK_STEPS.indexOf(current);
  return (
    <ol className="grid grid-cols-5 gap-1" aria-label={t("delivery.track.stepsLabel")}>
      {TRACK_STEPS.map((s, i) => {
        const done = index >= i;
        const now = index === i;
        return (
          <li key={s} className="flex flex-col items-center gap-1.5 text-center" aria-current={now ? "step" : undefined}>
            <span className={`h-1.5 w-full rounded-full ${done ? "bg-primary" : "bg-surface-muted"}`} aria-hidden />
            <span className={`flex size-8 items-center justify-center rounded-full ${now ? "bg-primary text-primary-foreground" : done ? "bg-surface-tint text-primary" : "bg-surface-muted text-muted"}`}>
              <Icon name={DELIVERY_STATUS_ICON[s]} size={16} />
            </span>
            <span className={`text-[11px] leading-tight sm:text-xs ${now ? "font-semibold text-text" : "text-muted"}`}>
              {t(`delivery.track.status.${s}`)}
              <span className="sr-only">{done ? ` - ${t("delivery.track.done")}` : ""}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

const failureText = (t, reason, note) => [reason ? t(`delivery.track.failure.${reason}`) : null, note].filter(Boolean).join(": ");

/** Itihaas: har kadam - kab, kisne, note / wajah (shop / partner ko us waqt ki location bhi) */
export function TrackingTimeline({ timeline }) {
  const { t, locale } = useI18n();
  if (!timeline.length) return <p className="text-sm text-muted">{t("delivery.track.noEvents")}</p>;
  return (
    <ol className="space-y-0">
      {[...timeline].reverse().map((e, i) => (
        <li key={e.id} className="relative flex gap-3 pb-4 last:pb-0">
          {i < timeline.length - 1 && <span className="absolute left-4 top-8 h-[calc(100%-2rem)] w-px bg-border" aria-hidden />}
          <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${e.status === "FAILED" ? "bg-danger-container text-danger" : i === 0 ? "bg-primary text-primary-foreground" : "bg-surface-tint text-primary"}`}>
            <Icon name={DELIVERY_STATUS_ICON[e.status]} size={16} />
          </span>
          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="flex flex-wrap items-baseline justify-between gap-x-3 font-semibold">
              {t(`delivery.track.status.${e.status}`)}
              <time dateTime={e.at} className="text-xs font-normal text-muted">
                {formatDate(e.at, locale, true)}
              </time>
            </p>
            {e.by && <p className="text-xs text-muted">{t(e.by.isPartner ? "delivery.track.byPartner" : "delivery.track.by", { name: e.by.name })}</p>}
            {e.status === "FAILED" && <p className="text-sm text-danger">{failureText(t, e.reason, e.note)}</p>}
            {e.status !== "FAILED" && e.note && <p className="text-sm">{e.note}</p>}
            {e.location && (
              <a
                href={`https://www.openstreetmap.org/?mlat=${e.location.lat}&mlon=${e.location.lng}#map=17/${e.location.lat}/${e.location.lng}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
              >
                <Icon name="mapPin" size={12} />
                {t("delivery.track.atLocation")}
              </a>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Partner: naam, gaadi, phone (customer ko sirf delivery chalte hue) */
export function PartnerSummary({ delivery }) {
  const { t } = useI18n();
  const p = delivery?.partner;
  if (!p) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        {p.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- upload wali photo (alag domain ho sakta hai)
          <img src={p.photoUrl} alt="" className="size-11 rounded-full object-cover" />
        ) : (
          <span className="flex size-11 items-center justify-center rounded-full bg-surface-tint text-primary">
            <Icon name="truck" />
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate font-semibold">{p.name}</p>
          <p className="text-xs text-muted">
            {[p.vehicleType ? t(`delivery.vehicle.${p.vehicleType}`) : null, p.vehicleNumber].filter(Boolean).join(" · ") || t("delivery.track.partnerLabel")}
          </p>
        </div>
      </div>
      {p.phone && (
        <a href={`tel:${p.phone}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-theme border border-border px-3 text-sm font-semibold text-primary hover:bg-surface-tint">
          <Icon name="phone" size={16} />
          {t("delivery.track.call")}
        </a>
      )}
    </div>
  );
}

/** Live location ki haalat ek line mein + ghar tak doori */
export function LiveSummary({ tracking }) {
  const { t, locale } = useI18n();
  const { live, liveState, drop } = tracking;
  const km = distanceKm(live, drop);
  const icon = { live: "navigation", stale: "clock", waiting: "locate", sharing_off: "mapPinOff" }[liveState] || "mapPin";
  return (
    <p className="flex flex-wrap items-center gap-2 text-sm" role="status">
      <Icon name={icon} size={16} className={liveState === "live" ? "text-primary" : "text-muted"} />
      <span>{t(`delivery.track.live.${liveState}`)}</span>
      {live && <span className="text-muted">· {t("delivery.track.updated", { when: timeAgo(live.recordedAt, locale) })}</span>}
      {km !== null && <span className="font-semibold">· {t("delivery.track.away", { km: km < 1 ? km.toFixed(2) : km.toFixed(1) })}</span>}
    </p>
  );
}

/** Map + live haalat. Kuch na ho to map ki jagah samjhane wala sandesh. */
export function TrackingMapCard({ tracking, action }) {
  const { t } = useI18n();
  const has = Boolean(tracking.live || tracking.drop || tracking.trail.length);
  return (
    <DetailCard title={t("delivery.track.mapTitle")} icon="mapPin" action={action}>
      <div className="space-y-3">
        <LiveSummary tracking={tracking} />
        {has ? (
          <DeliveryMap live={tracking.live} trail={tracking.trail} drop={tracking.drop} />
        ) : (
          <div className="flex flex-col items-center gap-2 rounded-theme bg-surface-muted px-4 py-10 text-center text-sm text-muted">
            <Icon name="mapPinOff" size={24} />
            {t("delivery.track.noMap")}
          </div>
        )}
      </div>
    </DetailCard>
  );
}

export { failureText };
