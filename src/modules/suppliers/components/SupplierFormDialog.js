"use client";

import { useState } from "react";
import { Button, Dialog, ErrorBanner, FormSection, TextAreaField, GstPortalFill, TextField } from "@/components/ui";
import { OwnerSelect, StateField } from "@/modules/shops";
import { useI18n } from "@/i18n";
import { formErrors } from "@/lib/format";
import { stateOfGst } from "@/lib/gst";
import { useSaveSupplier } from "../hooks/useSupplierQueries";

const FIELDS = ["name", "contactPerson", "phone", "email", "address", "city", "state", "pincode", "gstNumber", "notes", "upiId", "accountHolder", "bankName", "accountNumber", "ifsc"];
const CODE_FIELDS = { SUPPLIER_EXISTS: "name", SUPPLIER_GST_TAKEN: "gstNumber", SHOP_REQUIRED: "shopId", SHOP_NOT_FOUND: "shopId" };

/** Supplier banana / badalna. Platform admin ko naye supplier ki shop chunni hoti hai. */
export default function SupplierFormDialog({ open, supplier, me, onClose, onSaved }) {
  const { t } = useI18n();
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title={supplier ? t("suppliers.form.editTitle") : t("suppliers.form.createTitle")}
      description={supplier?.name}
    >
      {open && <SupplierForm key={supplier?.id ?? "new"} supplier={supplier} me={me} onClose={onClose} onSaved={onSaved} />}
    </Dialog>
  );
}

function SupplierForm({ supplier, me, onClose, onSaved }) {
  const { t } = useI18n();
  const isEdit = Boolean(supplier);
  const isPlatform = me.role.scope === "platform";
  const saved = (k) => (k === "openingBalance" ? String(supplier?.balance?.openingBalance ?? "") : supplier?.[k] || "");

  const [form, setForm] = useState(() => ({
    ...Object.fromEntries([...FIELDS, "openingBalance"].map((f) => [f, saved(f)])),
    shopId: "",
  }));
  const save = useSaveSupplier();
  const { fields, rest } = formErrors(save.error, t, CODE_FIELDS);

  const set = (field) => (e) => {
    let value = e.target.value;
    if (field === "pincode") value = value.replace(/\D/g, "").slice(0, 6);
    if (field === "gstNumber") value = value.toUpperCase().replace(/\s/g, "").slice(0, 15);
    if (field === "accountNumber") value = value.replace(/\D/g, "").slice(0, 20);
    if (field === "ifsc") value = value.toUpperCase().replace(/\s/g, "").slice(0, 11);
    if (field === "upiId") value = value.trim();
    if (field === "openingBalance") value = value.replace(/[^\d.,]/g, "");
    // GST number poora hote hi rajya apne aap (khaali ho to)
    setForm((f) => ({ ...f, [field]: value, ...(field === "gstNumber" && !f.state ? { state: stateOfGst(value) } : {}) }));
    if (save.error) save.reset();
  };

  // GST portal se: sirf khaali box bharo
  const fillFromGst = ({ gstNumber, name, owner, address, city, state, pincode }) => {
    const found = { gstNumber, name, contactPerson: owner, address, city, state, pincode };
    const next = Object.entries(found).filter(([k, v]) => v && !form[k].trim());
    setForm((f) => ({ ...f, ...Object.fromEntries(next) }));
    if (save.error) save.reset();
    return next.length;
  };

  const submit = (e) => {
    e.preventDefault();
    const { shopId, ...values } = form;
    let data = values;
    if (isEdit) {
      // Sirf jo badla wahi bhejo
      data = Object.fromEntries(Object.entries(values).filter(([k, v]) => v !== saved(k)));
      if (!Object.keys(data).length) return onClose();
    } else if (isPlatform) {
      data.shopId = shopId ? Number(shopId) : null;
    }
    save.mutate(
      { id: supplier?.id, data },
      { onSuccess: (r) => onSaved(r.supplier, isEdit ? t("suppliers.form.updated") : t("suppliers.form.created")) }
    );
  };

  const field = (name, labelKey = name) => ({
    label: t(`suppliers.form.${labelKey}`),
    value: form[name],
    onChange: set(name),
    error: fields[name],
    autoComplete: "off",
  });

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-6">
      <ErrorBanner error={rest} />
      <GstPortalFill gst={form.gstNumber} onFill={fillFromGst} />

      <FormSection title={t("suppliers.form.sectionSupplier")}>
        <TextField {...field("name")} required autoFocus maxLength={150} placeholder={t("suppliers.form.namePlaceholder")} />
        <TextField {...field("contactPerson")} maxLength={150} placeholder={t("suppliers.form.contactPersonPlaceholder")} />
        {isPlatform && !isEdit && (
          <OwnerSelect
            label={t("suppliers.form.shop")}
            placeholder={t("suppliers.form.shopPlaceholder")}
            value={form.shopId}
            onChange={set("shopId")}
            error={fields.shopId}
          />
        )}
        {isEdit && supplier.shop && (
          <p className="self-end rounded-theme bg-surface-muted px-3 py-2 text-xs text-muted">
            {t("suppliers.form.shopFixed", { name: supplier.shop.name })}
          </p>
        )}
      </FormSection>

      <FormSection title={t("suppliers.form.sectionContact")}>
        <TextField
          {...field("phone")} rule="phone"
          required
          type="tel"
          inputMode="tel"
          placeholder="98220 45190"
          hint={t("suppliers.form.phoneHint")}
          className="font-mono"
        />
        <TextField {...field("email")} rule="email" type="email" inputMode="email" maxLength={254} placeholder="dealer@example.com" />
      </FormSection>

      <FormSection title={t("suppliers.form.sectionAddress")}>
        <div className="sm:col-span-2">
          <TextField {...field("address")} maxLength={255} placeholder={t("suppliers.form.addressPlaceholder")} />
        </div>
        <TextField {...field("city")} maxLength={100} placeholder="Pune" />
        <StateField {...field("state")} placeholder={t("suppliers.form.statePlaceholder")} />
        <TextField {...field("pincode")} rule="pincode" inputMode="numeric" placeholder="411037" className="font-mono" />
      </FormSection>

      <FormSection title={t("suppliers.form.sectionPay")}>
        <div className="sm:col-span-2">
          <TextField {...field("upiId")} rule="upi" maxLength={100} inputMode="email" autoCapitalize="none" placeholder="dealer@okaxis" hint={t("suppliers.form.upiIdHint")} className="font-mono" />
        </div>
        <TextField {...field("accountHolder")} maxLength={100} />
        <TextField {...field("bankName")} maxLength={100} placeholder="State Bank of India" />
        <TextField {...field("accountNumber")} rule="account" inputMode="numeric" className="font-mono" />
        <TextField {...field("ifsc")} rule="ifsc" placeholder="SBIN0001234" className="font-mono uppercase" />
      </FormSection>

      <FormSection title={t("suppliers.form.sectionAccounts")}>
        <TextField
          {...field("gstNumber", "gst")} rule="gst"
          maxLength={15}
          placeholder="27AAPFU0939F1ZV"
          hint={t("suppliers.form.gstHint")}
          className="font-mono uppercase"
        />
        <TextField
          {...field("openingBalance")}
          inputMode="decimal"
          placeholder="0.00"
          hint={t("suppliers.form.openingBalanceHint")}
          className="font-mono"
        />
        <div className="sm:col-span-2">
          <TextAreaField {...field("notes")} maxLength={1000} rows={3} placeholder={t("suppliers.form.notesPlaceholder")} />
        </div>
      </FormSection>

      <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose} disabled={save.isPending}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" loading={save.isPending}>
          {isEdit ? t("suppliers.form.save") : t("suppliers.form.create")}
        </Button>
      </div>
    </form>
  );
}
