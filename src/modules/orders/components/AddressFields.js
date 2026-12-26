"use client";

import { TextField } from "@/components/ui";
import { StateField } from "@/modules/shops";
import { useI18n } from "@/i18n";

export const EMPTY_ADDRESS = { name: "", phone: "", address: "", landmark: "", city: "", state: "", pincode: "" };

/** Backend ka pata (ya khaali) -> form */
export const toAddressForm = (a) => Object.fromEntries(Object.keys(EMPTY_ADDRESS).map((k) => [k, a?.[k] || ""]));

/** Pata form: errors backend ke "<prefix>.<field>" se (formErrors ke fields) */
export default function AddressFields({ value, onChange, errors = {}, prefix }) {
  const { t } = useI18n();
  const field = (name, props = {}) => ({
    label: t(`orders.address.${name}`),
    value: value[name],
    onChange: (e) => onChange({ ...value, [name]: e.target.value }),
    error: errors[`${prefix}.${name}`],
    ...props,
  });
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <TextField {...field("name", { required: true, maxLength: 150, autoComplete: "name" })} />
      <TextField {...field("phone", { rule: "phone", required: true, type: "tel", inputMode: "tel", maxLength: 20, autoComplete: "tel" })} />
      <div className="sm:col-span-2">
        <TextField {...field("address", { required: true, maxLength: 255, hint: t("orders.address.addressHint"), autoComplete: "street-address" })} />
      </div>
      <TextField {...field("landmark", { maxLength: 150 })} />
      <TextField {...field("city", { required: true, maxLength: 100, autoComplete: "address-level2" })} />
      <StateField {...field("state", { required: true })} />
      <TextField {...field("pincode", { rule: "pincode", required: true, inputMode: "numeric", maxLength: 6, autoComplete: "postal-code" })} />
    </div>
  );
}
