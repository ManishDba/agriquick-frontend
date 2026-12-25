"use client";

import { useEffect, useState } from "react";
import { Button, Icon, controlClass, VoiceSearchButton } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formatMoney } from "@/lib/format";
import { GST_RATES } from "@/modules/products/config/productOptions";
import { useVariantLookup } from "../hooks/usePurchaseQueries";
import { calcLine, LIMITS } from "../config/purchaseOptions";

/** Saved PO item -> form row */
export const itemToRow = (i) => ({
  key: `i${i.id}`,
  variantId: i.variantId,
  label: `${i.product.name} · ${i.variant.name}`,
  sku: i.variant.sku,
  quantity: String(i.quantity),
  unitPrice: String(i.unitPrice),
  discount: i.discount ? String(i.discount) : "",
  gstRate: String(i.gstRate),
});

/**
 * PO ke items: upar khoj kar pack jodo, neeche har line ki maatra/daam/discount/GST.
 *   shopId: kis shop ke pack (platform admin ki chuni shop; shop admin "")
 *   errors: { "items.1.quantity": "message" } (backend path)
 */
export default function PurchaseItemsEditor({ rows, onChange, shopId, shopReady, errors, readOnly }) {
  const { t, locale } = useI18n();
  const update = (i, field, value) => onChange(rows.map((r, j) => (j === i ? { ...r, [field]: value } : r)));
  const addVariant = (v) => {
    if (rows.some((r) => r.variantId === v.variantId)) return;
    onChange([
      ...rows,
      {
        key: `v${v.variantId}`,
        variantId: v.variantId,
        label: `${v.productName} · ${v.variantName}`,
        sku: v.sku,
        quantity: "",
        unitPrice: v.purchasePrice ? String(v.purchasePrice) : "",
        discount: "",
        gstRate: String(v.gstRate),
      },
    ]);
  };

  const input = (i, field, props = {}) => {
    const error = errors[`items.${i}.${field}`];
    return (
      <div className="min-w-0">
        <input
          aria-label={t(`purchases.form.${{ quantity: "colQty", unitPrice: "colPrice", discount: "colDiscount" }[field]}`)}
          aria-invalid={Boolean(error)}
          inputMode="decimal"
          disabled={readOnly}
          value={rows[i][field]}
          onChange={(e) => update(i, field, e.target.value.replace(/[^\d.,]/g, ""))}
          className={`${controlClass} ${error ? "border-danger" : "border-border"} px-2.5 py-2 text-right font-mono`}
          {...props}
        />
        {error && <p className="mt-1 text-[11px] leading-tight text-danger">{error}</p>}
      </div>
    );
  };

  const head = "text-[11px] font-semibold uppercase tracking-wide text-muted";
  const grid = "lg:grid-cols-[minmax(0,2.2fr)_100px_130px_110px_90px_120px_36px]";

  return (
    <div className="space-y-3">
      {!readOnly && <VariantSearch shopId={shopId} enabled={shopReady} onPick={addVariant} disabled={rows.length >= LIMITS.items} />}
      {errors.items && <p className="text-xs text-danger">{errors.items}</p>}
      {rows.length === 0 ? (
        <p className="rounded-theme border border-dashed border-border px-4 py-6 text-center text-sm text-muted">{t("purchases.form.itemsEmpty")}</p>
      ) : (
        <>
          <div className={`hidden gap-2 px-1 lg:grid ${grid}`}>
            <span className={head}>{t("purchases.form.colItem")}</span>
            <span className={`${head} text-right`}>{t("purchases.form.colQty")}</span>
            <span className={`${head} text-right`}>{t("purchases.form.colPrice")}</span>
            <span className={`${head} text-right`}>{t("purchases.form.colDiscount")}</span>
            <span className={head}>{t("purchases.form.colGst")}</span>
            <span className={`${head} text-right`}>{t("purchases.form.colLineTotal")}</span>
            <span />
          </div>
          <ol className="space-y-3 lg:space-y-2">
            {rows.map((r, i) => (
              <li key={r.key} className={`grid grid-cols-2 gap-2 rounded-theme border border-border p-3 lg:items-start lg:border-0 lg:p-0 ${grid}`}>
                <div className="col-span-2 min-w-0 lg:col-span-1 lg:py-2">
                  <p className="truncate text-sm font-semibold">{r.label}</p>
                  <p className="font-mono text-[11px] text-muted">{r.sku}</p>
                  {errors[`items.${i}.variantId`] && <p className="text-[11px] text-danger">{errors[`items.${i}.variantId`]}</p>}
                </div>
                {input(i, "quantity", { placeholder: "0" })}
                {input(i, "unitPrice", { placeholder: "0.00" })}
                {input(i, "discount", { placeholder: "0" })}
                <select
                  aria-label={t("purchases.form.colGst")}
                  disabled={readOnly}
                  value={r.gstRate}
                  onChange={(e) => update(i, "gstRate", e.target.value)}
                  className={`${controlClass} border-border px-2 py-2`}
                >
                  {GST_RATES.map((g) => (
                    <option key={g} value={String(g)}>
                      {g}%
                    </option>
                  ))}
                </select>
                <p className="py-2 text-right font-mono text-sm font-semibold tabular-nums">{formatMoney(calcLine(r).total, locale)}</p>
                {!readOnly && (
                  <Button
                    size="icon"
                    variant="ghost"
                    icon="trash"
                    aria-label={t("purchases.form.removeItem")}
                    className="justify-self-end text-danger"
                    onClick={() => onChange(rows.filter((_, j) => j !== i))}
                  />
                )}
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}

/** Naam/SKU se pack khojo -> click se list mein */
function VariantSearch({ shopId, enabled, onPick, disabled }) {
  const { t, locale } = useI18n();
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setSearch(input.trim()), 300);
    return () => clearTimeout(id);
  }, [input]);

  const results = useVariantLookup({ shopId, search }, { enabled: enabled && open && search.length > 0 });

  if (!enabled) return <p className="text-xs text-muted">{t("purchases.form.chooseShopFirst")}</p>;
  return (
    <div className="relative">
      <Icon name="search" className="pointer-events-none absolute left-3 top-3 text-muted" />
      <input
        type="search"
        value={input}
        disabled={disabled}
        onChange={(e) => {
          setInput(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)} // click hone de
        placeholder={t("purchases.form.searchProducts")}
        aria-label={t("purchases.form.addItem")}
        className={`${controlClass} border-border pl-10 pr-11`}
      />
      <VoiceSearchButton
        onResult={(text) => {
          setInput(text);
          setOpen(true);
        }}
      />
      {open && search && (
        <ul className="absolute z-10 mt-1 max-h-72 w-full overflow-y-auto rounded-theme border border-border bg-surface shadow-raised">
          {(results.data || []).length === 0 ? (
            <li className="px-3 py-2 text-sm text-muted">{results.isFetching ? t("common.loading") : t("purchases.form.noResults")}</li>
          ) : (
            results.data.map((v) => (
              <li key={v.variantId}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()} // input ka blur pehle na ho
                  onClick={() => {
                    onPick(v);
                    setInput("");
                    setSearch("");
                  }}
                  className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-surface-muted"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">
                      {v.productName} · {v.variantName}
                    </span>
                    <span className="block font-mono text-[11px] text-muted">{v.sku}</span>
                  </span>
                  <span className="shrink-0 font-mono text-xs text-muted">{formatMoney(v.purchasePrice, locale)}</span>
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
