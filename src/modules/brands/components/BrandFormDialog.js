"use client";

import { useState } from "react";
import { Button, Dialog, ErrorBanner, ImageField, SelectField, TextAreaField, TextField, useNotify } from "@/components/ui";
import { OwnerSelect } from "@/modules/shops";
import { useI18n } from "@/i18n";
import { formErrors } from "@/lib/format";
import { useBrand, useRemoveBrandLogo, useSaveBrand, useUploadBrandLogo } from "../hooks/useBrandQueries";

const CODE_FIELDS = { BRAND_EXISTS: "name", SHOP_NOT_FOUND: "shopId" };

/** Brand banana / badalna. Platform admin naye brand ke liye Global ya shop chunta hai. */
export default function BrandFormDialog({ open, brand, me, onClose, onSaved }) {
  const { t } = useI18n();
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title={brand ? t("brands.form.editTitle") : t("brands.form.createTitle")}
      description={brand?.name}
    >
      {open && <BrandForm key={brand?.id ?? "new"} brand={brand} me={me} onClose={onClose} onSaved={onSaved} />}
    </Dialog>
  );
}

function BrandForm({ brand, me, onClose, onSaved }) {
  const { t } = useI18n();
  const notify = useNotify();
  const isEdit = Boolean(brand);
  const isPlatform = me.role.scope === "platform";

  const [form, setForm] = useState({
    name: brand?.name || "",
    description: brand?.description || "",
    status: brand?.status || "active",
    shopId: "",
  });
  const [file, setFile] = useState(null); // naye brand ka logo: save ke baad upload

  // Edit: taaza data (logo turant badalta hai)
  const live = useBrand(brand?.id ?? null).data || brand;
  const save = useSaveBrand();
  const upload = useUploadBrandLogo();
  const removeLogo = useRemoveBrandLogo();
  const { fields, rest } = formErrors(save.error, t, CODE_FIELDS);

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    if (save.error) save.reset();
  };

  const submit = async (e) => {
    e.preventDefault();
    let data = { name: form.name, description: form.description };
    if (!isEdit) {
      data.status = form.status;
      if (isPlatform) data.shopId = form.shopId ? Number(form.shopId) : null;
    } else {
      data = Object.fromEntries(Object.entries(data).filter(([k, v]) => v !== (brand[k] || "")));
      if (!Object.keys(data).length) return onClose();
    }
    try {
      const { brand: saved } = await save.mutateAsync({ id: brand?.id, data });
      // Brand ban gaya; logo fail ho to bhi brand bacha rahe (baad mein lag sakta hai)
      if (file) await upload.mutateAsync({ id: saved.id, file }).catch(notify.error);
      onSaved(saved, isEdit ? t("brands.form.updated") : t("brands.form.created"));
    } catch {
      /* galti form mein (save.error) */
    }
  };

  const busy = save.isPending || upload.isPending;

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <ErrorBanner error={rest} />

      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="space-y-4">
          <TextField
            label={t("brands.form.name")}
            required
            autoFocus
            maxLength={100}
            placeholder={t("brands.form.namePlaceholder")}
            value={form.name}
            onChange={set("name")}
            error={fields.name}
          />
          <TextAreaField
            label={t("brands.form.description")}
            maxLength={500}
            rows={3}
            placeholder={t("brands.form.descriptionPlaceholder")}
            value={form.description}
            onChange={set("description")}
            error={fields.description}
          />
        </div>
        <ImageField
          labels={{
            title: t("brands.form.logo"),
            hint: t("brands.form.logoHint"),
            choose: t("brands.form.chooseLogo"),
            change: t("brands.form.changeLogo"),
            remove: t("brands.form.removeLogo"),
            pending: t("brands.form.logoChosen"),
          }}
          icon="badgeCheck"
          imageUrl={live?.logoUrl}
          isEdit={isEdit}
          pendingFile={file}
          onPendingChange={setFile}
          onUpload={(f) => upload.mutate({ id: brand.id, file: f }, { onError: notify.error })}
          onRemove={() => removeLogo.mutate(brand.id, { onError: notify.error })}
          uploading={upload.isPending}
          removing={removeLogo.isPending}
          disabled={save.isPending}
        />
      </div>

      {!isEdit && (
        <div className="grid gap-4 sm:grid-cols-2">
          {isPlatform && (
            <OwnerSelect
              label={t("brands.form.owner")}
              globalLabel={t("brands.form.ownerGlobal")}
              value={form.shopId}
              onChange={set("shopId")}
              error={fields.shopId}
            />
          )}
          <SelectField
            label={t("brands.form.status")}
            value={form.status}
            onChange={set("status")}
            options={["active", "inactive"].map((s) => ({ value: s, label: t(`common.${s}`) }))}
          />
        </div>
      )}
      {isEdit && brand.shop && (
        <p className="rounded-theme bg-surface-muted px-3 py-2 text-xs text-muted">
          {t("brands.form.ownerFixed", { name: brand.shop.name })}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose} disabled={busy}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" loading={busy}>
          {isEdit ? t("brands.form.save") : t("brands.form.create")}
        </Button>
      </div>
    </form>
  );
}
