"use client";

import { useState } from "react";
import { Button, Dialog, ErrorBanner, TextField } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formErrors } from "@/lib/format";
import { useSaveShop } from "../hooks/useShopQueries";
import { INDIAN_STATES } from "../config/indianStates";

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
    setForm((f) => ({ ...f, [field]: value }));
    if (save.error) save.reset();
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
          {...field("phone")}
          required
          type="tel"
          inputMode="tel"
          placeholder="98220 45190"
          hint={t("shops.form.phoneHint")}
          className="font-mono"
        />
        <TextField {...field("email")} type="email" inputMode="email" maxLength={254} placeholder="shop@example.com" />
      </Section>

      <Section title={t("shops.form.sectionAddress")}>
        <div className="sm:col-span-2">
          <TextField {...field("address")} required maxLength={255} placeholder={t("shops.form.addressPlaceholder")} />
        </div>
        <TextField {...field("city")} required maxLength={100} placeholder={t("shops.form.cityPlaceholder")} />
        <TextField
          {...field("state")}
          required
          maxLength={100}
          list="aq-indian-states"
          placeholder={t("shops.form.statePlaceholder")}
        />
        <datalist id="aq-indian-states">
          {INDIAN_STATES.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
        <TextField {...field("pincode")} required inputMode="numeric" placeholder="411037" className="font-mono" />
      </Section>

      <Section title={t("shops.form.sectionTax")}>
        <TextField
          {...field("gstNumber", { labelKey: "gst" })}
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

function Section({ title, children }) {
  return (
    <fieldset className="grid gap-4 sm:grid-cols-2">
      <legend className="mb-3 text-xs font-bold uppercase tracking-wide text-secondary">{title}</legend>
      {children}
    </fieldset>
  );
}
