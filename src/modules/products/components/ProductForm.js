"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BackLink, Button,
  EmptyState,
  ErrorBanner,
  FormSection,
  Icon,
  PageHeader,
  SelectField,
  SkeletonRows,
  TextAreaField,
  TextField,
  useNotify, } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { OwnerSelect } from "@/modules/shops";
import { useI18n } from "@/i18n";
import { formErrors } from "@/lib/format";
import { useAddProductImage, useProduct, useSaveProduct } from "../hooks/useProductQueries";
import { isFeatureEnabled } from "@/config/features";
import useCatalogOptions from "../hooks/useCatalogOptions";
import { GST_RATES, UNITS } from "../config/productOptions";
import { productHref } from "../config/navigation";
import VariantsEditor, { emptyVariant, variantToRow } from "./VariantsEditor";
import ProductImagesEditor from "./ProductImagesEditor";

const CODE_FIELDS = { CATEGORY_INVALID: "categoryId", BRAND_INVALID: "brandId", SUPPLIER_INVALID: "supplierId", SUPPLIER_NOT_ALLOWED: "supplierId", SUPPLIER_INACTIVE: "supplierId", SHOP_NOT_FOUND: "shopId" };

/** /dashboard/products/new */
export function ProductCreatePage() {
  return <ProductForm />;
}

/** /dashboard/products/edit?id=5 (useSearchParams -> page Suspense mein) */
export function ProductEditPage() {
  const { t } = useI18n();
  const id = Number(useSearchParams().get("id"));
  const valid = Number.isInteger(id) && id > 0;
  const { data: product, error, isPending, refetch } = useProduct(valid ? id : null);

  if (!valid) return <EmptyState icon="package" title={t("errors.PRODUCT_NOT_FOUND")} />;
  if (isPending) return <SkeletonRows rows={6} />;
  if (error) return <ErrorBanner error={error} onRetry={() => refetch()} />;
  if (!product.canEdit) return <EmptyState icon="lock" title={t("errors.PRODUCT_READ_ONLY")} />;
  return <ProductForm key={product.id} product={product} />;
}

/** Product banana / badalna (variants aur images ke saath) */
function ProductForm({ product }) {
  const { t } = useI18n();
  const router = useRouter();
  const notify = useNotify();
  const { user: me } = useAuth();
  const isEdit = Boolean(product);
  const isPlatform = me.role.scope === "platform";

  const [form, setForm] = useState({
    name: product?.name || "",
    description: product?.description || "",
    shopId: "",
    categoryId: String(product?.category?.id ?? ""),
    brandId: String(product?.brand?.id ?? ""),
    supplierId: String(product?.supplier?.id ?? ""),
    unit: product?.unit || "kg",
    gstRate: product && product.gstRate === null ? "" : String(product?.gstRate ?? 0), // "" = tay nahi
    taxInclusive: product?.taxInclusive ?? true,
  });
  const [rows, setRows] = useState(() => (product ? product.variants.map(variantToRow) : [emptyVariant()]));
  const [pendingImages, setPendingImages] = useState([]);

  // Product kis shop ka: edit mein badalta nahi; shop admin ka hamesha apni shop
  const targetShopId = isEdit ? product.shopId : isPlatform ? (form.shopId ? Number(form.shopId) : null) : Number(me.shopId);
  const options = useCatalogOptions({ targetShopId, isPlatform });
  const live = useProduct(product?.id ?? null).data || product; // images turant badalti hain
  const save = useSaveProduct();
  const addImage = useAddProductImage();
  const { fields, rest } = formErrors(save.error, t, CODE_FIELDS);

  const set = (field) => (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    // Shop badli -> uski category/brand/supplier alag; dobara chuno
    setForm((f) => ({ ...f, [field]: value, ...(field === "shopId" ? { categoryId: "", brandId: "", supplierId: "" } : {}) }));
    if (save.error) save.reset();
  };

  const submit = async (e) => {
    e.preventDefault();
    const data = {
      name: form.name,
      description: form.description,
      categoryId: form.categoryId ? Number(form.categoryId) : null,
      brandId: form.brandId ? Number(form.brandId) : null,
      supplierId: targetShopId && form.supplierId ? Number(form.supplierId) : null,
      unit: form.unit,
      gstRate: form.gstRate === "" ? null : Number(form.gstRate),
      taxInclusive: form.taxInclusive,
      variants: rows.map(({ key, id, ...r }) => ({ ...(id ? { id } : {}), ...r })),
    };
    if (!isEdit && isPlatform) data.shopId = form.shopId ? Number(form.shopId) : null;

    try {
      const { product: saved } = await save.mutateAsync({ id: product?.id, data });
      // Naya product: chuni images ab upload (fail ho to product bacha rahe)
      let imageFailed = false;
      for (const file of pendingImages) {
        await addImage.mutateAsync({ id: saved.id, file }).catch(() => (imageFailed = true));
      }
      notify.success(imageFailed ? t("products.form.imageFailed") : isEdit ? t("products.form.updated") : t("products.form.created"));
      router.push(productHref.details(saved.id));
    } catch {
      /* galti form mein (save.error) */
    }
  };

  const busy = save.isPending || addImage.isPending;
  const unitLabel = t(`products.units.${form.unit}`);

  return (
    <form noValidate onSubmit={submit} className="space-y-6 pb-24">
      <BackLink href={isEdit ? productHref.details(product.id) : productHref.list}>{t("products.form.back")}</BackLink>
      <PageHeader title={isEdit ? t("products.form.editTitle") : t("products.form.createTitle")} description={product?.name} />
      <ErrorBanner error={rest} />

      <div className="space-y-6 rounded-card border border-border bg-surface p-5 shadow-card">
        <FormSection title={t("products.form.sectionBasic")}>
          <div className="sm:col-span-2">
            <TextField
              label={t("products.form.name")}
              required
              autoFocus={!isEdit}
              maxLength={200}
              placeholder={t("products.form.namePlaceholder")}
              value={form.name}
              onChange={set("name")}
              error={fields.name}
            />
          </div>
          <div className="sm:col-span-2">
            <TextAreaField
              label={t("products.form.description")}
              maxLength={5000}
              rows={3}
              placeholder={t("products.form.descriptionPlaceholder")}
              value={form.description}
              onChange={set("description")}
              error={fields.description}
            />
          </div>
          {isPlatform && !isEdit && (
            <OwnerSelect
              label={t("products.form.owner")}
              globalLabel={t("products.form.ownerGlobal")}
              value={form.shopId}
              onChange={set("shopId")}
              error={fields.shopId}
            />
          )}
          {isEdit && product.shop && (
            <p className="self-end rounded-theme bg-surface-muted px-3 py-2 text-xs text-muted">
              {t("products.form.ownerFixed", { name: product.shop.name })}
            </p>
          )}
        </FormSection>

        <FormSection title={t("products.form.sectionClass")}>
          <SelectField
            label={t("products.form.category")}
            required
            value={form.categoryId}
            onChange={set("categoryId")}
            placeholder={t("products.form.categoryPlaceholder")}
            options={options.categories}
            error={fields.categoryId}
          />
          {isFeatureEnabled("brands") && (
            <SelectField
              label={t("products.form.brand")}
              value={form.brandId}
              onChange={set("brandId")}
              placeholder={t("products.form.brandNone")}
              options={options.brands}
              error={fields.brandId}
            />
          )}
          {!isFeatureEnabled("suppliers") ? null : targetShopId ? (
            <SelectField
              label={t("products.form.supplier")}
              value={form.supplierId}
              onChange={set("supplierId")}
              placeholder={t("products.form.supplierNone")}
              options={options.suppliers}
              error={fields.supplierId}
            />
          ) : (
            <p className="self-end text-xs text-muted">{t("products.form.supplierGlobalHint")}</p>
          )}
        </FormSection>

        <FormSection title={t("products.form.sectionTax")}>
          <SelectField
            label={t("products.form.unit")}
            value={form.unit}
            onChange={set("unit")}
            options={UNITS.map((u) => ({ value: u, label: t(`products.units.${u}`) }))}
            error={fields.unit}
          />
          <SelectField
            label={t("products.form.gst")}
            value={form.gstRate}
            onChange={set("gstRate")}
            options={[...(form.gstRate === "" ? [{ value: "", label: t("products.gstNotSet") }] : []), ...GST_RATES.map((r) => ({ value: String(r), label: `${r}%` }))]}
            error={fields.gstRate}
          />
          <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2">
            <input type="checkbox" checked={form.taxInclusive} onChange={set("taxInclusive")} className="h-4 w-4 accent-primary" />
            {t("products.form.taxInclusive")}
          </label>
        </FormSection>

        <FormSection title={t("products.form.sectionVariants")}>
          <div className="sm:col-span-2">
            <VariantsEditor rows={rows} onChange={setRows} unitLabel={unitLabel} errors={fields} tax={{ gstRate: form.gstRate, taxInclusive: form.taxInclusive }} />
          </div>
        </FormSection>

        <FormSection title={t("products.form.sectionImages")}>
          <div className="sm:col-span-2">
            <ProductImagesEditor
              productId={product?.id}
              images={live?.images}
              pending={pendingImages}
              onPendingChange={setPendingImages}
            />
          </div>
        </FormSection>
      </div>

      {/* Save bar (lamba form: hamesha neeche dikhe) */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-surface/95 shadow-raised backdrop-blur">
        <div className="mx-auto flex max-w-(--aq-content-width) justify-end gap-2 px-4 py-3 sm:px-6">
          <Button variant="secondary" disabled={busy} onClick={() => router.back()}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" loading={busy}>
            {isEdit ? t("products.form.save") : t("products.form.create")}
          </Button>
        </div>
      </div>
    </form>
  );
}
