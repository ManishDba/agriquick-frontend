"use client";

import { Button, OffBadge, controlClass } from "@/components/ui";
import { useI18n } from "@/i18n";
import { offPercentOf } from "@/lib/format";
import { LIMITS } from "../config/productOptions";

// Naye row ki pehchaan (React key): saved rows "v<id>", naye "n<number>"
let rowSeq = 0;
export const emptyVariant = () => ({ key: `n${(rowSeq += 1)}`, packSize: "", name: "", sku: "", barcode: "", purchasePrice: "", mrp: "", sellingPrice: "", status: "active" });

/** Saved variant -> form row */
export const variantToRow = (v) => ({
  key: `v${v.id}`,
  id: v.id,
  packSize: String(v.packSize),
  name: v.customName || "",
  sku: v.sku || "",
  barcode: v.barcode || "",
  purchasePrice: String(v.catalogPrice?.purchasePrice ?? v.purchasePrice ?? ""),
  mrp: String(v.catalogPrice?.mrp ?? v.mrp ?? ""),
  sellingPrice: String(v.catalogPrice?.sellingPrice ?? v.sellingPrice ?? ""),
  status: v.status,
});

/**
 * Pack sizes ki table: har row = ek variant (45 kg, 5 kg...).
 *   tax: { gstRate, taxInclusive } - "% OFF" ki jhalak ke liye (MRP mein GST shamil hota hai)
 *   errors: { "variants.1.sku": "message" } (backend ke path jaise)
 * Badi screen par table, mobile par har row ek card.
 */
export default function VariantsEditor({ rows, onChange, unitLabel, errors, tax }) {
  const { t } = useI18n();
  const update = (i, field, value) => onChange(rows.map((r, j) => (j === i ? { ...r, [field]: value } : r)));

  const cell = (i, field, props = {}) => {
    const error = errors[`variants.${i}.${field}`];
    const label = t(`products.form.${field === "name" ? "variantName" : field}`);
    return (
      <div className="aq-field">
        {/* Phone par upar ki heading nahi hoti: naam box ki border mein */}
        <span aria-hidden="true" className="aq-field-label lg:hidden">
          {field === "packSize" ? `${label} (${unitLabel})` : label}
        </span>
        <input
          aria-label={label}
          aria-invalid={Boolean(error)}
          value={rows[i][field]}
          onChange={(e) => {
            let v = e.target.value;
            if (field === "sku") v = v.toUpperCase();
            if (["packSize", "purchasePrice", "mrp", "sellingPrice"].includes(field)) v = v.replace(/[^\d.,]/g, "");
            update(i, field, v);
          }}
          className={`${controlClass} ${error ? "border-danger" : "border-border"} px-2.5 py-2`}
          {...props}
        />
        {error && <p className="mt-1 text-[11px] leading-tight text-danger">{error}</p>}
      </div>
    );
  };

  const head = "text-[11px] font-semibold uppercase tracking-wide text-muted";
  return (
    <div className="space-y-3">
      <p className="text-xs text-muted">{t("products.form.variantsHint")}</p>
      {errors.variants && <p className="text-xs text-danger">{errors.variants}</p>}

      <div className="hidden grid-cols-[100px_minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1.2fr)_100px_100px_120px_70px_36px] gap-2 px-1 lg:grid">
        <span className={head}>
          {t("products.form.packSize")} ({unitLabel})
        </span>
        <span className={head}>{t("products.form.variantName")}</span>
        <span className={head}>{t("products.form.sku")}</span>
        <span className={head}>{t("products.form.barcode")}</span>
        <span className={head}>{t("products.form.purchasePrice")}</span>
        <span className={head}>{t("products.form.mrp")}</span>
        <span className={head}>{t("products.form.sellingPrice")}</span>
        <span className={head}>{t("products.form.active")}</span>
        <span />
      </div>

      <ol className="space-y-3 lg:space-y-2">
        {rows.map((r, i) => (
          <li
            key={r.key}
            className="grid grid-cols-2 gap-x-2 gap-y-3.5 rounded-theme border border-border p-3 pt-4 lg:gap-2 lg:grid-cols-[100px_minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1.2fr)_100px_100px_120px_70px_36px] lg:items-start lg:border-0 lg:p-0"
          >
            {cell(i, "packSize", { inputMode: "decimal", placeholder: "45" })}
            {cell(i, "name", { maxLength: 60, placeholder: t("products.form.variantNamePlaceholder") })}
            {cell(i, "sku", { maxLength: 50, placeholder: t("products.form.skuPlaceholder") })}
            {cell(i, "barcode", { maxLength: 64, inputMode: "numeric", placeholder: "8901234560011" })}
            {cell(i, "purchasePrice", { inputMode: "decimal", placeholder: "0.00" })}
            {cell(i, "mrp", { inputMode: "decimal", placeholder: "0.00" })}
            <div className="min-w-0">
              {cell(i, "sellingPrice", { inputMode: "decimal", placeholder: "0.00" })}
              <OffBadge percent={offPercentOf(r.mrp, r.sellingPrice, tax)} className="mt-1" />
            </div>
            <label className="flex items-center gap-2 py-2 text-xs font-semibold lg:justify-center">
              <input
                type="checkbox"
                checked={r.status === "active"}
                onChange={(e) => update(i, "status", e.target.checked ? "active" : "inactive")}
                className="h-4 w-4 accent-primary"
              />
              <span className="lg:sr-only">{t("products.form.active")}</span>
            </label>
            <Button
              size="icon"
              variant="ghost"
              icon="trash"
              aria-label={t("products.form.removeVariant")}
              disabled={rows.length === 1}
              onClick={() => onChange(rows.filter((_, j) => j !== i))}
              className="justify-self-end text-danger"
            />
          </li>
        ))}
      </ol>

      {rows.length < LIMITS.variants && (
        <Button size="sm" variant="secondary" icon="plus" onClick={() => onChange([...rows, emptyVariant()])}>
          {t("products.form.addVariant")}
        </Button>
      )}
    </div>
  );
}
