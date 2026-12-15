"use client";

import { SegmentedControl, SelectField, TextField, controlClass } from "@/components/ui";
import { useI18n } from "@/i18n";
import { useShops } from "../hooks/useShopQueries";
import { INDIAN_STATES } from "../config/indianStates";

// Shop se jude records (categories, brands, suppliers, aage products) ke list/form ke shared controls.

/** List filter: shop chuno ("" = sab shops). Sirf platform admin ke liye. */
export function ShopFilterSelect({ value, onChange, enabled = true }) {
  const { t } = useI18n();
  const shops = useShops({ status: "active", limit: 100 }, { enabled });
  return (
    <select
      aria-label={t("common.shop")}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`${controlClass} border-border lg:w-48`}
    >
      <option value="">{t("common.allShops")}</option>
      {(shops.data?.shops || []).map((s) => (
        <option key={s.id} value={s.id}>
          {s.name}
        </option>
      ))}
    </select>
  );
}

/**
 * Global/shop records ka list filter: Sab / Global / Shop (+ platform admin ke liye shop chunna)
 *   scope: "all" | "global" | "shop";  shopId: "" | "5"
 */
/** extraOptions: list ke kuch screens ke apne (jaise products: "meri shop mein") */
export function ShopScopeFilter({ scope, onScopeChange, shopId, onShopChange, isPlatform, extraOptions = [] }) {
  const { t } = useI18n();
  return (
    <>
      <SegmentedControl
        label={t("common.shop")}
        value={scope}
        onChange={onScopeChange}
        options={[
          { value: "all", label: t("common.scopeAll") },
          { value: "global", label: t("common.global"), icon: "globe" },
          { value: "shop", label: isPlatform ? t("common.shop") : t("common.scopeMine"), icon: "store" },
          ...extraOptions,
        ]}
      />
      {isPlatform && scope === "shop" && <ShopFilterSelect value={shopId} onChange={onShopChange} />}
    </>
  );
}

/**
 * Naya record kis shop ka. Sirf platform admin ko dikhta hai.
 *   globalLabel diya -> khaali = Global (sab shops); na diya -> shop chunna zaroori
 */
export function OwnerSelect({ label, globalLabel, placeholder, value, onChange, error }) {
  const shops = useShops({ status: "active", limit: 100 });
  return (
    <SelectField
      label={label}
      required={!globalLabel}
      value={value}
      onChange={onChange}
      placeholder={globalLabel || placeholder}
      options={(shops.data?.shops || []).map((s) => ({ value: String(s.id), label: s.name }))}
      error={error}
    />
  );
}

/** Rajya (state) likhne ka field, bharat ke rajyon ke sujhav ke saath */
export function StateField(props) {
  return (
    <>
      <TextField maxLength={100} list="aq-indian-states" {...props} />
      <datalist id="aq-indian-states">
        {INDIAN_STATES.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
    </>
  );
}