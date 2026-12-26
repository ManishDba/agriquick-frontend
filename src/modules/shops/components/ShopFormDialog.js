"use client";

import { useState } from "react";
import { Button, Dialog, ErrorBanner, FormSection as Section, GstPortalFill, TextField } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formErrors } from "@/lib/format";
import { stateOfGst } from "@/lib/gst";
import { useSaveShop } from "../hooks/useShopQueries";
import { StateField } from "./ShopScopeControls";

const FIELDS = ["name", "ownerName", "slug", "phone", "email", "address", "city", "state", "pincode", "gstNumber"];
const CODE_FIELDS = { GST_TAKEN: "gstNumber", SLUG_TAKEN: "slug" };

/**
 * Shop banana (sirf platform) / badalna.
 *   canEditSlug: URL naam sirf platform admin badal sakta hai
 */
export default function ShopFormDialog({ open, shop, canEditSlug, onClose, onSaved }) {
  const { t } = useI18n();
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title={shop ? t("shops.form.editTitle") : t("shops.form.createTitle")}
      description={shop ? shop.name : t("shops.form.createDescription")}
    >
      {open && <ShopForm key={shop?.id ?? "new"} shop={shop} canEditSlug={canEditSlug} onClose={onClose} onSaved={onSaved} />}
    </Dialog>
  );
}

function ShopForm({ shop, canEditSlug, onClose, onSaved }) {
  const { t } = useI18n();
  const isEdit = Boolean(shop);
  const [form, setForm] = useState(() => Object.fromEntries(FIELDS.map((f) => [f, shop?.[f] || ""])));
  const save = useSaveShop();
  const { fields, rest } = formErrors(save.error, t, CODE_FIELDS);

  const set = (field) => (e) => {
    let value = e.target.value;
    if (field === "pincode") value = value.replace(/\D/g, "").slice(0, 6);
    if (field === "gstNumber") value = value.toUpperCase().replace(/\s/g, "").slice(0, 15);
    if (field === "slug") value = value.toLowerCase().replace(/[^a-z0-9-]/g, "");
    // GST number poora hote hi rajya apne aap (khaali ho to)
    setForm((f) => ({ ...f, [field]: value, ...(field === "gstNumber" && !f.state ? { state: stateOfGst(value) } : {}) }));
    if (save.error) save.reset();
  };

  // GST portal se: sirf khaali box bharo
  const fillFromGst = ({ gstNumber, name, owner, address, city, state, pincode }) => {
    const found = { gstNumber, name, ownerName: owner, address, city, state, pincode };
    const next = Object.entries(found).filter(([k, v]) => v && !form[k].trim());
    setForm((f) => ({ ...f, ...Object.fromEntries(next) }));
    if (save.error) save.reset();
    return next.length;
  };

  const submit = (e) => {
    e.preventDefault();
    let data = { ...form };
    if (!canEditSlug) delete data.slug;
    if (isEdit) {
      // Sirf jo badla wahi bhejo
      data = Object.fromEntries(Object.entries(data).filter(([k, v]) => v !== (shop[k] || "")));
      if (!Object.keys(data).length) return onClose();
    }
    save.mutate(
      { id: shop?.id, data },
      { onSuccess: (result) => onSaved(result.shop, isEdit ? t("shops.form.updated") : t("shops.form.created")) }
    );
  };

  const field = (name, { labelKey } = {}) => ({
    label: t(`shops.form.${labelKey || name}`),
    value: form[name],
    onChange: set(name),
    error: fields[name],
    autoComplete: "off",
  });

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-6">
      <ErrorBanner error={rest} />
      <GstPortalFill gst={form.gstNumber} onFill={fillFromGst} />

      <Section title={t("shops.form.sectionShop")}>
        <TextField {...field("name")} required autoFocus maxLength={150} placeholder={t("shops.form.namePlaceholder")} />
        <TextField {...field("ownerName")} required maxLength={150} placeholder={t("shops.form.ownerPlaceholder")} />
        {canEditSlug && (
          <div className="sm:col-span-2">
            <TextField
              {...field("slug")}
              maxLength={150}
              placeholder="kisan-krishi-kendra"
              hint={t("shops.form.slugHint")}
              className="font-mono"
            />
          </div>
        )}
      </Section>

      <Section title={t("shops.form.sectionContact")}>
        <TextField
          {...field("phone")} rule="phone"
          required
          type="tel"
          inputMode="tel"
          placeholder="98220 45190"
          hint={t("shops.form.phoneHint")}
          className="font-mono"
        />
        <TextField {...field("email")} rule="email" type="email" inputMode="email" maxLength={254} placeholder="shop@example.com" />
      </Section>

      <Section title={t("shops.form.sectionAddress")}>
        <div className="sm:col-span-2">
          <TextField {...field("address")} required maxLength={255} placeholder={t("shops.form.addressPlaceholder")} />
        </div>
        <TextField {...field("city")} required maxLength={100} placeholder={t("shops.form.cityPlaceholder")} />
        <StateField {...field("state")} required placeholder={t("shops.form.statePlaceholder")} />
        <TextField {...field("pincode")} rule="pincode" required inputMode="numeric" placeholder="411037" className="font-mono" />
      </Section>

      <Section title={t("shops.form.sectionTax")}>
        <TextField
          {...field("gstNumber", { labelKey: "gst" })} rule="gst"
          maxLength={15}
          placeholder="27AAPFU0939F1ZV"
          hint={t("shops.form.gstHint")}
          className="font-mono uppercase"
        />
      </Section>

      <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose} disabled={save.isPending}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" loading={save.isPending}>
          {isEdit ? t("shops.form.save") : t("shops.form.create")}
        </Button>
      </div>
    </form>
  );
}
