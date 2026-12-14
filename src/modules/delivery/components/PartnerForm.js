"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, EmptyState, ErrorBanner, Icon, PageHeader, SelectField, SkeletonRows, TextField, useNotify } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { ShopFilterSelect } from "@/modules/shops";
import { useI18n } from "@/i18n";
import { formErrors } from "@/lib/format";
import { usePartner, useSavePartner } from "../hooks/useDeliveryQueries";
import { VEHICLE_TYPES } from "../config/deliveryOptions";
import { deliveryHref } from "../config/navigation";

// Business galti jo kisi field ki hai
const CODE_FIELDS = { EMAIL_TAKEN: "email", PHONE_TAKEN: "phone", SHOP_REQUIRED: "shopId", SHOP_NOT_FOUND: "shopId", VEHICLE_TAKEN: "vehicleNumber" };

export function PartnerCreatePage() {
  return <PartnerForm />;
}

/** /dashboard/delivery-partners/edit?id=5 (useSearchParams -> page Suspense mein) */
export function PartnerEditPage() {
  const { t } = useI18n();
  const id = Number(useSearchParams().get("id"));
  const partner = usePartner(Number.isInteger(id) && id > 0 ? id : null);
  if (!Number.isInteger(id) || id < 1) return <EmptyState icon="truck" title={t("errors.PARTNER_NOT_FOUND")} />;
  if (partner.isPending) return <SkeletonRows rows={6} />;
  if (partner.error) return <ErrorBanner error={partner.error} onRetry={() => partner.refetch()} />;
  return <PartnerForm key={id} partner={partner.data} />;
}

/** Partner banana / badalna. Email login ki pehchaan hai: banne ke baad badalti nahi. */
function PartnerForm({ partner }) {
  const { t } = useI18n();
  const router = useRouter();
  const notify = useNotify();
  const { user: me } = useAuth();
  const isPlatform = me.role.scope === "platform";
  const save = useSavePartner();
  const editing = Boolean(partner);
  const [form, setForm] = useState({
    name: partner?.name || "",
    phone: partner?.phone || "",
    email: partner?.email || "",
    address: partner?.address || "",
    vehicleType: partner?.vehicleType || "bike",
    vehicleNumber: partner?.vehicleNumber || "",
    licenseNumber: partner?.licenseNumber || "",
    shopId: partner?.shop?.id ? String(partner.shop.id) : "",
  });
  const { fields, rest } = formErrors(save.error, t, CODE_FIELDS);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    const { email, shopId, ...base } = form;
    const data = { ...base, ...(editing ? {} : { email }), ...(isPlatform && shopId ? { shopId } : {}) };
    save.mutate(
      { id: partner?.id, data },
      {
        onSuccess: (res) => {
          notify.success(t(editing ? "delivery.form.updated" : "delivery.form.created"));
          router.push(deliveryHref.details(res.partner.id));
        },
      }
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader title={t(editing ? "delivery.form.editTitle" : "delivery.form.createTitle")} description={t("delivery.form.description")} />
      <Link href={editing ? deliveryHref.details(partner.id) : deliveryHref.list} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
        <Icon name="arrowLeft" size={16} />
        {t("delivery.form.back")}
      </Link>
      <form noValidate onSubmit={submit} className="space-y-6">
        <ErrorBanner error={rest} />
        <Section title={t("delivery.form.personal")} description={t("delivery.form.personalHint")}>
          <TextField label={t("delivery.fields.name")} required maxLength={150} value={form.name} onChange={set("name")} error={fields.name} autoComplete="name" />
          <TextField label={t("delivery.fields.phone")} required type="tel" inputMode="tel" maxLength={20} value={form.phone} onChange={set("phone")} error={fields.phone} />
          <TextField
            label={t("delivery.fields.email")}
            required={!editing}
            type="email"
            maxLength={254}
            value={form.email}
            onChange={set("email")}
            error={fields.email}
            disabled={editing}
            hint={t(editing ? "delivery.form.emailLocked" : "delivery.form.emailHint")}
          />
          <TextField label={t("delivery.fields.address")} maxLength={255} value={form.address} onChange={set("address")} error={fields.address} />
          {isPlatform && (
            <div className="space-y-1">
              <p className="text-xs font-semibold tracking-wide">
                {t("delivery.fields.shop")}
                <span className="text-danger"> *</span>
              </p>
              <ShopFilterSelect value={form.shopId} onChange={(v) => setForm((f) => ({ ...f, shopId: v }))} />
              {fields.shopId && <p className="text-xs text-danger">{fields.shopId}</p>}
            </div>
          )}
        </Section>
        <Section title={t("delivery.form.vehicle")} description={t("delivery.form.vehicleHint")}>
          <SelectField label={t("delivery.fields.vehicleType")} value={form.vehicleType} onChange={set("vehicleType")} error={fields.vehicleType} options={VEHICLE_TYPES.map((v) => ({ value: v, label: t(`delivery.vehicle.${v}`) }))} />
          <TextField label={t("delivery.fields.vehicleNumber")} maxLength={20} value={form.vehicleNumber} onChange={set("vehicleNumber")} error={fields.vehicleNumber} hint={t("delivery.form.vehicleNumberHint")} autoCapitalize="characters" />
          <TextField label={t("delivery.fields.licenseNumber")} maxLength={20} value={form.licenseNumber} onChange={set("licenseNumber")} error={fields.licenseNumber} autoCapitalize="characters" />
        </Section>
        <div className="flex justify-end gap-2">
          <Link href={editing ? deliveryHref.details(partner.id) : deliveryHref.list} className="inline-flex items-center rounded-theme border border-border bg-surface px-4 py-2.5 text-sm font-semibold hover:border-primary hover:text-primary">
            {t("common.cancel")}
          </Link>
          <Button type="submit" loading={save.isPending}>
            {t(editing ? "delivery.form.save" : "delivery.form.create")}
          </Button>
        </div>
      </form>
    </div>
  );
}

function Section({ title, description, children }) {
  return (
    <section className="rounded-card border border-border bg-surface p-5 shadow-card">
      <h2 className="font-heading text-lg font-semibold">{title}</h2>
      {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}
