"use client";

import { useEffect, useState } from "react";
import { Badge, Button, DetailCard, Dialog, Icon, SkeletonRows, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formatDate } from "@/lib/format";
import { useProof, useRegenerateOtp } from "../hooks/useDeliveryQueries";
import { proofFile } from "../services/delivery.service";

/**
 * Proof ki private image: cookie ke saath API se blob -> object URL (koi public link nahi). Hatne par URL chhodo.
 */
function ProofImage({ orderId, file, alt, className = "" }) {
  const [url, setUrl] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    let objectUrl = null;
    proofFile(orderId, file.id)
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob);
        if (alive) setUrl(objectUrl);
        else URL.revokeObjectURL(objectUrl);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [orderId, file.id]);
  if (failed) {
    return (
      <span className={`flex items-center justify-center bg-surface-muted text-muted ${className}`}>
        <Icon name="alert" />
      </span>
    );
  }
  if (!url) return <span className={`block animate-pulse bg-surface-muted ${className}`} aria-hidden />;
  // eslint-disable-next-line @next/next/no-img-element -- blob: URL (next/image ise optimize nahi kar sakta)
  return <img src={url} alt={alt} className={`object-cover ${className}`} />;
}

/**
 * Delivery ka saboot / confirmation. Shop: poora (GPS, receiver ka phone, phone ka samay); customer: confirmation.
 * Proof na ho (shop ne seedha pahunchaya / purana order) to kuch nahi dikhata.
 */
export function DeliveryProofCard({ orderId }) {
  const { t, locale } = useI18n();
  const proof = useProof(orderId);
  const [open, setOpen] = useState(null); // file
  if (proof.isPending) return <SkeletonRows rows={3} />;
  if (proof.error || !proof.data) return null;
  const p = proof.data;
  const photos = p.files.filter((f) => f.kind === "photo");
  const signature = p.files.find((f) => f.kind === "signature");
  const shopView = p.viewer !== "customer";

  return (
    <DetailCard title={t(shopView ? "delivery.proof.titleShop" : "delivery.proof.titleCustomer")} icon="badgeCheck">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="success">
            <Icon name="received" size={12} />
            {t("delivery.track.status.DELIVERED")}
          </Badge>
          {p.otpVerified ? (
            <Badge tone="success">
              <Icon name="shield" size={12} />
              {t("delivery.proof.otpVerified")}
            </Badge>
          ) : (
            <Badge tone="warning">{t("delivery.proof.otpNotUsed")}</Badge>
          )}
        </div>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{t("delivery.proof.deliveredAt")}</dt>
            <dd>
              <time dateTime={p.deliveredAt}>{formatDate(p.deliveredAt, locale, true)}</time>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{t("delivery.proof.receivedBy")}</dt>
            <dd>
              {p.receiver.name} <span className="text-muted">({t(`delivery.proof.relation.${p.receiver.relation}`)})</span>
              {p.receiver.phone && (
                <a href={`tel:${p.receiver.phone}`} className="block font-mono text-xs text-primary hover:underline">
                  {p.receiver.phone}
                </a>
              )}
            </dd>
          </div>
          {p.partner && (
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{t("delivery.track.partnerLabel")}</dt>
              <dd>{p.partner.name}</dd>
            </div>
          )}
          {shopView && (
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{t("delivery.proof.location")}</dt>
              <dd>
                {p.location ? (
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${p.location.lat}&mlon=${p.location.lng}#map=17/${p.location.lat}/${p.location.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-primary hover:underline"
                  >
                    <Icon name="mapPin" size={14} />
                    {p.location.lat.toFixed(5)}, {p.location.lng.toFixed(5)}
                  </a>
                ) : (
                  <span className="text-muted">{t("delivery.proof.noLocation")}</span>
                )}
              </dd>
            </div>
          )}
          {p.note && (
            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{t("delivery.proof.note")}</dt>
              <dd>{p.note}</dd>
            </div>
          )}
        </dl>

        {photos.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">{t("delivery.proof.photos")}</p>
            <ul className="grid grid-cols-3 gap-2">
              {photos.map((f, i) => (
                <li key={f.id}>
                  <button type="button" onClick={() => setOpen(f)} className="block w-full overflow-hidden rounded-theme border border-border focus-visible:outline-2 focus-visible:outline-primary" aria-label={t("delivery.proof.openPhoto", { n: i + 1 })}>
                    <ProofImage orderId={orderId} file={f} alt="" className="aspect-square w-full" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {signature && (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">{t("delivery.proof.signature")}</p>
            <ProofImage orderId={orderId} file={signature} alt={t("delivery.proof.signatureAlt", { name: p.receiver.name })} className="h-28 w-full max-w-sm rounded-theme border border-border bg-white object-contain" />
          </div>
        )}
      </div>

      <Dialog open={Boolean(open)} onClose={() => setOpen(null)} title={t("delivery.proof.photos")}>
        {open && <ProofImage orderId={orderId} file={open} alt={t("delivery.proof.photoAlt", { number: p.orderNumber })} className="max-h-[70vh] w-full rounded-theme object-contain" />}
      </Dialog>
    </DetailCard>
  );
}

/**
 * Customer: delivery OTP (raste mein). Saaman haath mein aane par hi partner ko batayein.
 * Galat koshishon se band ho to naya OTP.
 */
export function DeliveryOtpCard({ orderId, otp }) {
  const { t } = useI18n();
  const notify = useNotify();
  const regenerate = useRegenerateOtp();
  return (
    <section className="space-y-3 rounded-card border-2 border-primary bg-surface p-5 shadow-card" aria-labelledby="delivery-otp-title">
      <h2 id="delivery-otp-title" className="flex items-center gap-2 font-semibold">
        <Icon name="shield" className="text-primary" />
        {t("delivery.proof.otpTitle")}
      </h2>
      <p className="font-mono text-4xl font-bold tracking-[0.4em] text-text" aria-label={t("delivery.proof.otpAria", { digits: otp.code.split("").join(" ") })}>
        {otp.code}
      </p>
      <p className="text-sm text-muted">{t("delivery.proof.otpHint")}</p>
      {otp.locked && (
        <p role="alert" className="rounded-theme bg-danger-container px-3 py-2 text-sm font-semibold text-danger">
          {t("delivery.proof.otpLocked")}
        </p>
      )}
      <Button
        size="sm"
        variant={otp.locked ? "primary" : "ghost"}
        icon="refresh"
        loading={regenerate.isPending}
        onClick={() => regenerate.mutate(orderId, { onSuccess: () => notify.success(t("delivery.proof.otpNew")), onError: notify.error })}
      >
        {t("delivery.proof.otpRegenerate")}
      </Button>
    </section>
  );
}
