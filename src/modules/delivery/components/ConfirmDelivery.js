"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BackLink, Button, EmptyState, ErrorBanner, Icon, PageHeader, SelectField, SkeletonRows, TextAreaField, TextField, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formatMoney, formErrors } from "@/lib/format";
import { useConfirmDelivery, useMyProfile, useResendOtp, useTracking } from "../hooks/useDeliveryQueries";
import { MAX_PROOF_PHOTOS, ON_THE_WAY_STATUSES, RECEIVER_RELATIONS } from "../config/deliveryOptions";
import { deliveryHref } from "../config/navigation";
import { compressImage } from "../utils/image";
import { currentPosition } from "../utils/geo";
import SignaturePad from "./SignaturePad";

// Kuch codes ka field (backend details na bheje tab bhi sahi jagah dikhe)
const CODE_FIELDS = { DELIVERY_OTP_WRONG: "otp", DELIVERY_OTP_LOCKED: "otp", PHOTO_REQUIRED: "photos", FILE_TYPE_INVALID: "photos", FILE_TOO_LARGE: "photos", FILE_TOO_MANY: "photos" };

/** Form ka hissa: card + sheershak + chhota samjhaav */
function Section({ title, description, children }) {
  return (
    <section className="space-y-4 rounded-card border border-border bg-surface p-5 shadow-card">
      <div>
        <h2 className="font-semibold">{title}</h2>
        {description && <p className="text-sm text-muted">{description}</p>}
      </div>
      {children}
    </section>
  );
}

/** Chuni hui photos (chhoti karke) + preview; max MAX_PROOF_PHOTOS */
function PhotoPicker({ photos, onChange, error }) {
  const { t } = useI18n();
  const notify = useNotify();
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);
  const [previews, setPreviews] = useState([]);

  useEffect(() => {
    const urls = photos.map((f) => URL.createObjectURL(f));
    // Callback mein set (effect mein seedha nahi): preview URLs file badalne par
    queueMicrotask(() => setPreviews(urls));
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [photos]);

  const add = async (e) => {
    const picked = [...(e.target.files || [])].slice(0, MAX_PROOF_PHOTOS - photos.length);
    e.target.value = "";
    if (!picked.length) return;
    setBusy(true);
    try {
      const small = [];
      for (const f of picked) small.push(await compressImage(f));
      onChange([...photos, ...small]);
    } catch {
      notify.error(t("delivery.proof.photoFailed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold">
        {t("delivery.proof.photos")} <span className="font-normal text-muted">({t("delivery.proof.photosHint", { max: MAX_PROOF_PHOTOS })})</span>
      </p>
      <ul className="grid grid-cols-3 gap-2">
        {previews.map((url, i) => (
          <li key={url} className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element -- blob: preview */}
            <img src={url} alt={t("delivery.proof.photoN", { n: i + 1 })} className="aspect-square w-full rounded-theme border border-border object-cover" />
            <button
              type="button"
              onClick={() => onChange(photos.filter((_, j) => j !== i))}
              className="absolute right-1 top-1 flex size-8 items-center justify-center rounded-full bg-surface text-danger shadow-card"
              aria-label={t("delivery.proof.removePhoto", { n: i + 1 })}
            >
              <Icon name="close" size={16} />
            </button>
          </li>
        ))}
        {photos.length < MAX_PROOF_PHOTOS && (
          <li>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={busy}
              className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-theme border border-dashed border-border text-sm font-semibold text-primary hover:bg-surface-tint disabled:opacity-60"
            >
              <Icon name={busy ? "clock" : "imagePlus"} size={22} />
              {t("delivery.proof.addPhoto")}
            </button>
          </li>
        )}
      </ul>
      <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" capture="environment" multiple hidden onChange={add} />
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
}

/**
 * /dashboard/deliveries/confirm?order=5 - partner: customer ka OTP + receiver + photos / signature / note / GPS (sahmati)
 * ke saath "pahuncha". Ek baar hi (backend dohri confirmation rokta hai); safal hone par delivery page par wapas.
 */
export default function ConfirmDeliveryPage() {
  const { t, locale } = useI18n();
  const notify = useNotify();
  const router = useRouter();
  const params = useSearchParams();
  const orderId = Number(params.get("order")) || null;
  const query = useTracking(orderId);
  const me = useMyProfile();
  const confirm = useConfirmDelivery();
  const resend = useResendOtp();
  const signatureRef = useRef(null);
  const [form, setForm] = useState(null); // tracking aane par bhara
  const [photos, setPhotos] = useState([]);
  const [withSignature, setWithSignature] = useState(false);
  const [locating, setLocating] = useState(false);

  if (!orderId) return <EmptyState icon="alert" title={t("delivery.track.notFound")} />;
  if (query.isPending || me.isPending) return <SkeletonRows rows={6} />;
  if (query.error) return <ErrorBanner error={query.error} onRetry={() => query.refetch()} />;
  const tr = query.data;
  const { order, delivery } = tr;
  const values = form || { otp: "", receiverName: order.deliveryAddress?.name || order.contactName || "", receiverRelation: "SELF", receiverPhone: "", note: "", locationConsent: false };
  const set = (k) => (e) => setForm({ ...values, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const { fields, rest } = formErrors(confirm.error, t, CODE_FIELDS);
  const back = deliveryHref.active(order.id);
  const ready = delivery?.status === "ACCEPTED" && ON_THE_WAY_STATUSES.includes(delivery.deliveryStatus);

  if (!ready) {
    return (
      <div className="space-y-6">
        <PageHeader title={t("delivery.proof.pageTitle", { number: order.orderNumber })} />
        <EmptyState
          icon={delivery?.status === "COMPLETED" ? "badgeCheck" : "alert"}
          title={t(delivery?.status === "COMPLETED" ? "delivery.proof.alreadyDone" : "delivery.proof.notReady")}
          action={
            <Link href={back} className="font-semibold text-primary hover:underline">
              {t("delivery.proof.backToDelivery")}
            </Link>
          }
        />
      </div>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    let point = {};
    if (values.locationConsent) {
      setLocating(true);
      try {
        const p = await currentPosition();
        point = { lat: p.lat, lng: p.lng, accuracy: p.accuracy ?? undefined };
      } catch (err) {
        setLocating(false);
        notify.error(t(`delivery.track.geo.${err.geo || "unavailable"}`));
        return; // sahmati di thi par location nahi mili: partner tay kare (dobara / bina location)
      }
      setLocating(false);
    }
    const signature = withSignature ? await signatureRef.current?.toBlob() : null;
    confirm.mutate(
      {
        assignmentId: delivery.assignmentId,
        otp: values.otp.trim(),
        receiverName: values.receiverName.trim(),
        receiverRelation: values.receiverRelation,
        receiverPhone: values.receiverPhone.trim() || undefined,
        note: values.note.trim() || undefined,
        locationConsent: values.locationConsent ? "true" : undefined,
        ...point,
        deviceTime: new Date().toISOString(),
        photos,
        signature: signature ? new File([signature], "signature.png", { type: "image/png" }) : null,
      },
      {
        onSuccess: () => {
          notify.success(t("delivery.proof.done", { number: order.orderNumber }));
          router.replace(back);
        },
      }
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("delivery.proof.pageTitle", { number: order.orderNumber })}
        description={t("delivery.proof.pageDescription")}
        actions={
          <BackLink href={back}>{t("delivery.proof.backToDelivery")}</BackLink>
        }
      />
      <form onSubmit={submit} noValidate className="mx-auto max-w-2xl space-y-6">
        <ErrorBanner error={rest} />
        {order.amountDue > 0 && (
          <p className="flex items-center gap-2 rounded-theme bg-accent/20 px-4 py-3 text-sm font-semibold">
            <Icon name="rupee" size={16} />
            {t("delivery.active.collect", { amount: formatMoney(order.amountDue, locale) })}
          </p>
        )}

        <Section title={t("delivery.proof.otpSection")} description={t("delivery.proof.otpAsk")}>
          <TextField
            label={t("delivery.proof.otpLabel")}
            required
            value={values.otp}
            onChange={(e) => setForm({ ...values, otp: e.target.value.replace(/\D/g, "").slice(0, tr.otpLength || 8) })}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={tr.otpLength || 8}
            className="max-w-48 font-mono text-2xl tracking-[0.4em]"
            error={fields.otp}
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              icon="send"
              loading={resend.isPending}
              onClick={() =>
                resend.mutate(delivery.assignmentId, {
                  onSuccess: (res) => notify.success(res.via === "console" ? t("delivery.proof.otpResentDev") : t("delivery.proof.otpResent", { to: res.destination })),
                  onError: notify.error,
                })
              }
            >
              {t("delivery.proof.otpResend")}
            </Button>
            <p className="text-xs text-muted">{t("delivery.proof.otpResendHint")}</p>
          </div>
        </Section>

        <Section title={t("delivery.proof.receiverSection")}>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label={t("delivery.proof.receiverName")} required maxLength={100} value={values.receiverName} onChange={set("receiverName")} error={fields.receiverName} autoComplete="off" />
            <SelectField
              label={t("delivery.proof.receiverRelation")}
              required
              value={values.receiverRelation}
              onChange={set("receiverRelation")}
              options={RECEIVER_RELATIONS.map((r) => ({ value: r, label: t(`delivery.proof.relation.${r}`) }))}
              error={fields.receiverRelation}
            />
            <TextField rule="phone" label={t("delivery.proof.receiverPhone")} type="tel" inputMode="tel" maxLength={15} value={values.receiverPhone} onChange={set("receiverPhone")} error={fields.receiverPhone} hint={t("delivery.proof.optional")} />
          </div>
          <TextAreaField label={t("delivery.proof.note")} maxLength={500} value={values.note} onChange={set("note")} error={fields.note} hint={t("delivery.proof.noteHint")} />
        </Section>

        <Section title={t("delivery.proof.evidenceSection")} description={t("delivery.proof.evidenceHint")}>
          <PhotoPicker photos={photos} onChange={setPhotos} error={fields.photos} />
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={withSignature} onChange={(e) => setWithSignature(e.target.checked)} className="size-4 accent-[var(--aq-primary)]" />
            {t("delivery.proof.addSignature")}
          </label>
          {withSignature && <SignaturePad ref={signatureRef} label={t("delivery.proof.signatureLabel")} />}
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" checked={values.locationConsent} onChange={set("locationConsent")} className="mt-0.5 size-4 accent-[var(--aq-primary)]" />
            <span>
              <span className="font-semibold">{t("delivery.proof.attachLocation")}</span>
              <span className="block text-xs text-muted">{t("delivery.proof.attachLocationHint")}</span>
            </span>
          </label>
        </Section>

        <div className="sticky bottom-0 -mx-4 border-t border-border bg-background/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
          <Button type="submit" icon="badgeCheck" loading={confirm.isPending || locating} disabled={!values.otp} className="min-h-12 w-full sm:w-auto">
            {t("delivery.proof.submit")}
          </Button>
        </div>
      </form>
    </div>
  );
}
