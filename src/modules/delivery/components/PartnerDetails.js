"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Badge, Button, ConfirmDialog, DetailCard, DetailItem, Dialog, EmptyState, ErrorBanner, Icon, ImagePicker, PageHeader, SelectField, SkeletonRows, TextAreaField, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formatDate, formErrors } from "@/lib/format";
import { usePartner, useRemovePhoto, useSetAvailability, useSetPartnerStatus, useSetVerification, useUploadPhoto } from "../hooks/useDeliveryQueries";
import { ACCOUNT_TONE, AVAILABILITY, AVAILABILITY_TONE, VERIFICATION_TONE } from "../config/deliveryOptions";
import { deliveryHref } from "../config/navigation";
import { PartnerAvatar } from "./PartnersManager";
import { DeliveryOrders, PerformanceCards } from "./PartnerParts";

/** /dashboard/delivery-partners/details?id=5 (useSearchParams -> page Suspense mein) */
export default function PartnerDetailsPage() {
  const { t } = useI18n();
  const id = Number(useSearchParams().get("id"));
  if (!Number.isInteger(id) || id < 1) return <EmptyState icon="truck" title={t("errors.PARTNER_NOT_FOUND")} />;
  return <PartnerDetails key={id} partnerId={id} />;
}

function PartnerDetails({ partnerId }) {
  const { t, locale } = useI18n();
  const notify = useNotify();
  const { data: p, error, isPending, refetch } = usePartner(partnerId);
  const upload = useUploadPhoto();
  const remove = useRemovePhoto();
  const availability = useSetAvailability();
  const status = useSetPartnerStatus();
  const [dialog, setDialog] = useState(null); // "verify" | "status"

  if (isPending) return <SkeletonRows rows={6} />;
  if (error) return <ErrorBanner error={error} onRetry={() => refetch()} />;

  const nextStatus = p.status === "active" ? "inactive" : "active";
  return (
    <div className="space-y-6">
      <PageHeader
        title={p.name}
        description={t("delivery.profile.description", { shop: p.shop?.name || "-" })}
        actions={
          <Link href={deliveryHref.edit(p.id)} className="inline-flex items-center gap-1.5 rounded-theme border border-border bg-surface px-2.5 py-1.5 text-xs font-semibold hover:border-primary hover:text-primary">
            <Icon name="edit" size={14} />
            {t("delivery.profile.edit")}
          </Link>
        }
      />
      <Link href={deliveryHref.list} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
        <Icon name="arrowLeft" size={16} />
        {t("delivery.title")}
      </Link>

      <section className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5 shadow-card md:flex-row md:items-center">
        <PartnerAvatar partner={p} size={84} />
        <div className="min-w-0 flex-1 space-y-2">
          <p className="flex flex-wrap items-center gap-2">
            <Badge tone={AVAILABILITY_TONE[p.availability]}>{t(`delivery.availability.${p.availability}`)}</Badge>
            <Badge tone={VERIFICATION_TONE[p.verificationStatus]}>{t(`delivery.verification.${p.verificationStatus}`)}</Badge>
            <Badge tone={ACCOUNT_TONE[p.status]}>{t(`delivery.account.${p.status}`)}</Badge>
          </p>
          <div className="flex flex-wrap gap-2">
            <ImagePicker
              loading={upload.isPending}
              disabled={upload.isPending || remove.isPending}
              onSelect={(file) => upload.mutate({ id: p.id, file }, { onSuccess: () => notify.success(t("delivery.profile.photoSaved")), onError: notify.error })}
            >
              {p.photoUrl ? t("delivery.profile.changePhoto") : t("delivery.profile.addPhoto")}
            </ImagePicker>
            {p.photoUrl && (
              <Button size="sm" variant="ghost" icon="trash" loading={remove.isPending} onClick={() => remove.mutate(p.id, { onSuccess: () => notify.success(t("delivery.profile.photoRemoved")), onError: notify.error })}>
                {t("delivery.profile.removePhoto")}
              </Button>
            )}
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row md:flex-col lg:flex-row">
          <div className="w-full sm:w-44">
            <SelectField
              label={t("delivery.profile.availability")}
              value={p.availability}
              onChange={(e) => availability.mutate({ id: p.id, availability: e.target.value }, { onSuccess: () => notify.success(t("delivery.profile.availabilitySaved")), onError: notify.error })}
              options={AVAILABILITY.map((a) => ({ value: a, label: t(`delivery.availability.${a}`) }))}
              disabled={availability.isPending}
            />
          </div>
          <div className="flex items-end gap-2">
            <Button size="sm" variant="secondary" icon="badgeCheck" onClick={() => setDialog("verify")}>
              {t("delivery.profile.verify")}
            </Button>
            <Button size="sm" variant={p.status === "active" ? "dangerOutline" : "secondary"} icon="power" onClick={() => setDialog("status")}>
              {t(p.status === "active" ? "delivery.profile.deactivate" : "delivery.profile.activate")}
            </Button>
          </div>
        </div>
      </section>

      <PerformanceCards performance={p.performance} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <DetailCard title={t("delivery.profile.contact")} icon="user">
          <dl className="grid gap-2">
            <DetailItem label={t("delivery.fields.phone")} value={p.phone} mono />
            <DetailItem label={t("delivery.fields.email")} value={p.email} />
            <DetailItem label={t("delivery.fields.address")} value={p.address} />
            <DetailItem label={t("delivery.profile.lastLogin")} value={p.lastLoginAt ? formatDate(p.lastLoginAt, locale, true) : null} />
          </dl>
        </DetailCard>
        <DetailCard title={t("delivery.profile.vehicle")} icon="truck">
          <dl className="grid gap-2">
            <DetailItem label={t("delivery.fields.vehicleType")} value={p.vehicleType ? t(`delivery.vehicle.${p.vehicleType}`) : null} />
            <DetailItem label={t("delivery.fields.vehicleNumber")} value={p.vehicleNumber} mono />
            <DetailItem label={t("delivery.fields.licenseNumber")} value={p.licenseNumber} mono />
          </dl>
        </DetailCard>
        <DetailCard title={t("delivery.profile.verification")} icon="shield">
          <dl className="grid gap-2">
            <DetailItem label={t("delivery.profile.verificationStatus")} value={t(`delivery.verification.${p.verificationStatus}`)} />
            <DetailItem label={t("delivery.profile.verifiedAt")} value={p.verifiedAt ? formatDate(p.verifiedAt, locale, true) : null} />
            <DetailItem label={t("delivery.profile.verificationNote")} value={p.verificationNote} />
          </dl>
        </DetailCard>
      </div>

      <DeliveryOrders title={t("delivery.profile.orders")} partnerId={p.id} />

      {dialog === "verify" && <VerifyDialog partner={p} onClose={() => setDialog(null)} />}
      <ConfirmDialog
        open={dialog === "status"}
        onClose={() => setDialog(null)}
        onConfirm={async () => {
          await status.mutateAsync({ id: p.id, status: nextStatus });
          notify.success(t(`delivery.profile.statusSaved.${nextStatus}`));
        }}
        title={t(nextStatus === "active" ? "delivery.profile.activateTitle" : "delivery.profile.deactivateTitle", { name: p.name })}
        message={t(nextStatus === "active" ? "delivery.profile.activateMessage" : "delivery.profile.deactivateMessage")}
        confirmLabel={t(nextStatus === "active" ? "delivery.profile.activate" : "delivery.profile.deactivate")}
        danger={nextStatus !== "active"}
      />
    </div>
  );
}

function VerifyDialog({ partner, onClose }) {
  const { t } = useI18n();
  const notify = useNotify();
  const verify = useSetVerification();
  const [status, setStatus] = useState(partner.verificationStatus === "PENDING" ? "VERIFIED" : partner.verificationStatus);
  const [note, setNote] = useState(partner.verificationNote || "");
  const { fields, rest } = formErrors(verify.error, t);
  return (
    <Dialog
      open
      onClose={verify.isPending ? () => {} : onClose}
      title={t("delivery.verifyDialog.title", { name: partner.name })}
      description={t("delivery.verifyDialog.description")}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={verify.isPending}>
            {t("common.cancel")}
          </Button>
          <Button
            loading={verify.isPending}
            variant={status === "REJECTED" ? "danger" : "primary"}
            onClick={() => verify.mutate({ id: partner.id, status, note }, { onSuccess: () => { notify.success(t(`delivery.verifyDialog.saved.${status}`)); onClose(); } })}
          >
            {t("delivery.verifyDialog.save")}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <ErrorBanner error={rest} />
        <div role="radiogroup" aria-label={t("delivery.profile.verificationStatus")} className="grid grid-cols-3 gap-2">
          {["VERIFIED", "PENDING", "REJECTED"].map((s) => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={status === s}
              onClick={() => setStatus(s)}
              className={`rounded-theme border-2 px-3 py-2 text-sm font-semibold ${status === s ? "border-primary bg-surface-tint" : "border-border"}`}
            >
              {t(`delivery.verification.${s}`)}
            </button>
          ))}
        </div>
        <TextAreaField label={t(status === "REJECTED" ? "delivery.verifyDialog.reason" : "delivery.verifyDialog.note")} required={status === "REJECTED"} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} error={fields.note} />
      </div>
    </Dialog>
  );
}
