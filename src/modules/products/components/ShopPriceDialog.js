"use client";

import { useState } from "react";
import { Button, Dialog, ErrorBanner, OffBadge, TextField, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formErrors, formatMoney, offPercentOf } from "@/lib/format";
import { useClearShopPrice, useSetShopPrice } from "../hooks/useProductQueries";

/** Shop admin: global product ke ek pack size ka apni shop ka daam / bikta hai ya nahi */
export default function ShopPriceDialog({ product, variant, onClose }) {
  const { t } = useI18n();
  return (
    <Dialog
      open={variant != null}
      onClose={onClose}
      size="sm"
      title={t("products.shopPrice.title")}
      description={variant && t("products.shopPrice.description", { product: product.name, pack: variant.name })}
    >
      {variant && <PriceForm key={variant.id} product={product} variant={variant} onClose={onClose} />}
    </Dialog>
  );
}

function PriceForm({ product, variant, onClose }) {
  const { t, locale } = useI18n();
  const notify = useNotify();
  const save = useSetShopPrice();
  const clear = useClearShopPrice();
  const own = variant.hasShopPrice;
  const [form, setForm] = useState({
    sellingPrice: own && variant.sellingPrice !== variant.catalogPrice.sellingPrice ? String(variant.sellingPrice) : "",
    mrp: own && variant.mrp !== variant.catalogPrice.mrp ? String(variant.mrp) : "",
    purchasePrice: own && variant.purchasePrice !== variant.catalogPrice.purchasePrice ? String(variant.purchasePrice) : "",
    isAvailable: variant.available,
  });
  const { fields, rest } = formErrors(save.error || clear.error, t);

  const set = (field) => (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value.replace(/[^\d.,]/g, "");
    setForm((f) => ({ ...f, [field]: value }));
    if (save.error) save.reset();
  };

  const submit = (e) => {
    e.preventDefault();
    save.mutate(
      { id: product.id, variantId: variant.id, data: form },
      {
        onSuccess: () => {
          notify.success(t("products.shopPrice.saved"));
          onClose();
        },
      }
    );
  };

  return (
    <form noValidate onSubmit={submit} className="space-y-4">
      <ErrorBanner error={rest} />
      <TextField
        label={t("products.form.mrp")}
        inputMode="decimal"
        placeholder={variant.catalogPrice.mrp == null ? "" : String(variant.catalogPrice.mrp)}
        value={form.mrp}
        onChange={set("mrp")}
        hint={variant.catalogPrice.mrp == null ? t("products.shopPrice.mrpHint") : t("products.shopPrice.catalogMrp", { price: formatMoney(variant.catalogPrice.mrp, locale) })}
        error={fields.mrp}
        className="font-mono"
      />
      <TextField
        label={t("products.shopPrice.sellingPrice")}
        inputMode="decimal"
        autoFocus
        placeholder={variant.catalogPrice.sellingPrice === null ? "" : String(variant.catalogPrice.sellingPrice)}
        required={variant.catalogPrice.sellingPrice === null}
        value={form.sellingPrice}
        onChange={set("sellingPrice")}
        hint={variant.catalogPrice.sellingPrice === null ? t("products.shopPrice.noCatalogPrice") : t("products.shopPrice.catalog", { price: formatMoney(variant.catalogPrice.sellingPrice, locale) })}
        error={fields.sellingPrice}
        className="font-mono"
      />
      <OffBadge percent={offPercentOf(form.mrp || variant.catalogPrice.mrp, form.sellingPrice || variant.catalogPrice.sellingPrice, product)} />
      <TextField
        label={t("products.shopPrice.purchasePrice")}
        inputMode="decimal"
        placeholder={variant.catalogPrice.purchasePrice === null ? "" : String(variant.catalogPrice.purchasePrice)}
        value={form.purchasePrice}
        onChange={set("purchasePrice")}
        hint={t("products.shopPrice.catalog", { price: formatMoney(variant.catalogPrice.purchasePrice, locale) })}
        error={fields.purchasePrice}
        className="font-mono"
      />
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" checked={form.isAvailable} onChange={set("isAvailable")} className="h-4 w-4 accent-primary" />
        {t("products.shopPrice.available")}
      </label>

      <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-between">
        {own ? (
          <Button
            variant="ghost"
            loading={clear.isPending}
            onClick={() =>
              clear.mutate(
                { id: product.id, variantId: variant.id },
                {
                  onSuccess: () => {
                    notify.success(t("products.shopPrice.resetDone"));
                    onClose();
                  },
                }
              )
            }
          >
            {t("products.shopPrice.reset")}
          </Button>
        ) : (
          <span />
        )}
        <Button type="submit" loading={save.isPending}>
          {t("products.shopPrice.save")}
        </Button>
      </div>
    </form>
  );
}
