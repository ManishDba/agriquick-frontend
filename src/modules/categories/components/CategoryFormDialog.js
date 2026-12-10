"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Button,
  Dialog,
  ErrorBanner,
  Icon,
  ImagePicker,
  SelectField,
  TextAreaField,
  TextField,
  useNotify,
} from "@/components/ui";
import { useShops } from "@/modules/shops";
import { useI18n } from "@/i18n";
import { formErrors } from "@/lib/format";
import {
  useCategory,
  useCategoryTree,
  useRemoveCategoryImage,
  useSaveCategory,
  useUploadCategoryImage,
} from "../hooks/useCategoryQueries";
import { parentOptions } from "../utils";

const CODE_FIELDS = {
  CATEGORY_EXISTS: "name",
  PARENT_NOT_FOUND: "parentId",
  PARENT_INVALID: "parentId",
  CATEGORY_CYCLE: "parentId",
  CATEGORY_MAX_DEPTH: "parentId",
  SHOP_NOT_FOUND: "shopId",
};

/**
 * Category banana / badalna.
 *   category = edit ke liye; defaults = { parentId, shopId } (jaise "Add subcategory")
 */
export default function CategoryFormDialog({ open, category, defaults, me, onClose, onSaved }) {
  const { t } = useI18n();
  const title = category
    ? t("categories.form.editTitle")
    : defaults?.parentName
      ? t("categories.form.subTitle", { name: defaults.parentName })
      : t("categories.form.createTitle");
  return (
    <Dialog open={open} onClose={onClose} size="lg" title={title} description={category?.path?.join(" › ")}>
      {open && (
        <CategoryForm
          key={category?.id ?? `new-${defaults?.parentId ?? ""}`}
          category={category}
          defaults={defaults}
          me={me}
          onClose={onClose}
          onSaved={onSaved}
        />
      )}
    </Dialog>
  );
}

function CategoryForm({ category, defaults, me, onClose, onSaved }) {
  const { t } = useI18n();
  const notify = useNotify();
  const isEdit = Boolean(category);
  const isPlatform = me.role.scope === "platform";

  const [form, setForm] = useState({
    name: category?.name || "",
    description: category?.description || "",
    parentId: String(category?.parentId ?? defaults?.parentId ?? ""),
    shopId: String(category?.shopId ?? defaults?.shopId ?? ""),
    status: category?.status || "active",
    sortOrder: String(category?.sortOrder ?? 0),
  });
  const [file, setFile] = useState(null); // naye category ki image: save ke baad upload

  // Category kis shop ki: edit mein badalti nahi; shop admin ki hamesha apni
  const targetShopId = isEdit ? category.shopId : isPlatform ? (form.shopId ? Number(form.shopId) : null) : Number(me.shopId);

  const tree = useCategoryTree(isPlatform ? targetShopId : null);
  const shops = useShops({ status: "active", limit: 100 }, { enabled: isPlatform && !isEdit });
  // Edit: taaza data (image turant badalti hai, list wala object purana ho sakta hai)
  const live = useCategory(category?.id ?? null).data || category;
  const save = useSaveCategory();
  const upload = useUploadCategoryImage();
  const removeImage = useRemoveCategoryImage();
  const { fields, rest } = formErrors(save.error, t, CODE_FIELDS);

  const maxDepth = tree.data?.maxDepth ?? 3;
  const options = useMemo(
    () => parentOptions(tree.data?.tree || [], { targetShopId, selfId: category?.id ?? null, maxDepth }),
    [tree.data, targetShopId, category, maxDepth]
  );

  // Chuni image ka preview (browser memory; band hone par chhodo)
  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => previewUrl && URL.revokeObjectURL(previewUrl), [previewUrl]);

  const set = (field) => (e) => {
    const value = e.target.value;
    setForm((f) => ({ ...f, [field]: value, ...(field === "shopId" ? { parentId: "" } : {}) }));
    if (save.error) save.reset();
  };

  const submit = async (e) => {
    e.preventDefault();
    const data = {
      name: form.name,
      description: form.description,
      parentId: form.parentId ? Number(form.parentId) : null,
      sortOrder: form.sortOrder === "" ? 0 : Number(form.sortOrder),
    };
    if (!isEdit) {
      data.status = form.status;
      if (isPlatform) data.shopId = form.shopId ? Number(form.shopId) : null;
    }

    let payload = data;
    if (isEdit) {
      payload = Object.fromEntries(
        Object.entries(data).filter(([k, v]) => v !== (k === "description" ? category.description || "" : category[k]))
      );
      if (!Object.keys(payload).length) return onClose();
    }

    try {
      const { category: saved } = await save.mutateAsync({ id: category?.id, data: payload });
      if (file) {
        // Category ban gayi; image fail ho to bhi category bachi rahe (baad mein lag sakti hai)
        await upload.mutateAsync({ id: saved.id, file }).catch(notify.error);
      }
      onSaved(saved, isEdit ? t("categories.form.updated") : t("categories.form.created"));
    } catch {
      /* galti form mein (save.error) */
    }
  };

  const imageUrl = previewUrl || live?.imageUrl;
  const busy = save.isPending || upload.isPending;

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <ErrorBanner error={rest} />

      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="space-y-4">
          <TextField
            label={t("categories.form.name")}
            required
            autoFocus
            maxLength={100}
            placeholder={t("categories.form.namePlaceholder")}
            value={form.name}
            onChange={set("name")}
            error={fields.name}
          />
          <TextAreaField
            label={t("categories.form.description")}
            maxLength={500}
            rows={2}
            placeholder={t("categories.form.descriptionPlaceholder")}
            value={form.description}
            onChange={set("description")}
            error={fields.description}
          />
        </div>

        {/* Image */}
        <div className="flex flex-col items-start gap-2">
          <span className="text-xs font-semibold tracking-wide">{t("categories.form.image")}</span>
          {imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- upload/preview image
            <img src={imageUrl} alt="" className="h-28 w-28 rounded-card border border-border object-cover" />
          ) : (
            <span className="flex h-28 w-28 items-center justify-center rounded-card bg-surface-muted text-muted">
              <Icon name="imagePlus" size={28} />
            </span>
          )}
          <div className="flex flex-wrap gap-1">
            <ImagePicker
              disabled={busy || removeImage.isPending}
              loading={isEdit && upload.isPending}
              onSelect={(f) =>
                isEdit
                  ? upload.mutate({ id: category.id, file: f }, { onError: notify.error })
                  : setFile(f)
              }
            >
              {imageUrl ? t("categories.form.changeImage") : t("categories.form.chooseImage")}
            </ImagePicker>
            {isEdit && live.imageUrl && (
              <Button
                size="sm"
                variant="ghost"
                icon="trash"
                loading={removeImage.isPending}
                onClick={() => removeImage.mutate(category.id, { onError: notify.error })}
              >
                {t("categories.form.removeImage")}
              </Button>
            )}
            {!isEdit && file && (
              <Button size="sm" variant="ghost" icon="trash" onClick={() => setFile(null)}>
                {t("categories.form.removeImage")}
              </Button>
            )}
          </div>
          <span className="max-w-40 text-xs text-muted">
            {!isEdit && file ? t("categories.form.imageChosen") : t("categories.form.imageHint")}
          </span>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {isPlatform && !isEdit ? (
          <SelectField
            label={t("categories.form.owner")}
            value={form.shopId}
            onChange={set("shopId")}
            placeholder={t("categories.form.ownerGlobal")}
            options={(shops.data?.shops || []).map((s) => ({ value: String(s.id), label: s.name }))}
            error={fields.shopId}
          />
        ) : (
          isEdit &&
          category.shop && (
            <p className="rounded-theme bg-surface-muted px-3 py-2 text-xs text-muted sm:col-span-2">
              {t("categories.form.ownerFixed", { name: category.shop.name })}
            </p>
          )
        )}
        <SelectField
          label={t("categories.form.parent")}
          value={form.parentId}
          onChange={set("parentId")}
          placeholder={t("categories.form.parentNone")}
          options={options}
          hint={t("categories.form.parentHint", { max: maxDepth })}
          error={fields.parentId}
        />
        {!isEdit && (
          <SelectField
            label={t("categories.form.status")}
            value={form.status}
            onChange={set("status")}
            options={["active", "inactive"].map((s) => ({ value: s, label: t(`categories.status.${s}`) }))}
          />
        )}
        <TextField
          label={t("categories.form.sortOrder")}
          type="number"
          inputMode="numeric"
          min={0}
          max={9999}
          value={form.sortOrder}
          onChange={set("sortOrder")}
          hint={t("categories.form.sortOrderHint")}
          error={fields.sortOrder}
        />
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose} disabled={busy}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" loading={busy}>
          {isEdit ? t("categories.form.save") : t("categories.form.create")}
        </Button>
      </div>
    </form>
  );
}
