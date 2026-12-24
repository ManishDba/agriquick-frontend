"use client";

import { TextField } from "@/components/ui";
import { useI18n } from "@/i18n";

export const emptyBatch = { batchNumber: "", mfgDate: "", expiryDate: "", purchasePrice: "", sellingPrice: "" };
const todayIso = () => new Date().toISOString().slice(0, 10);

/** Batch ki jaankari ke khaane: naya batch, batch sudhaar, stock badlaav, purchase receive - sab mein yahi (purchase: kharid daam PO se) */
export default function BatchFields({ value, onChange, errors = {}, autoFocus = false, showPurchasePrice = true }) {
  const { t } = useI18n();
  const set = (field) => (e) => onChange({ ...value, [field]: field.endsWith("Price") ? e.target.value.replace(/[^\d.,]/g, "") : e.target.value });
  const label = (field) => t(`inventory.batches.form.${field}`);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <TextField label={label("batchNumber")} required autoFocus={autoFocus} maxLength={50} autoComplete="off" value={value.batchNumber} onChange={set("batchNumber")} error={errors.batchNumber} className="font-mono" />
      </div>
      <TextField label={label("mfgDate")} type="date" max={todayIso()} value={value.mfgDate} onChange={set("mfgDate")} error={errors.mfgDate} />
      <TextField label={label("expiryDate")} type="date" min={value.mfgDate || undefined} value={value.expiryDate} onChange={set("expiryDate")} error={errors.expiryDate} />
      {showPurchasePrice && <TextField label={label("purchasePrice")} inputMode="decimal" value={value.purchasePrice} onChange={set("purchasePrice")} error={errors.purchasePrice} className="font-mono" />}
      <TextField label={label("sellingPrice")} inputMode="decimal" value={value.sellingPrice} onChange={set("sellingPrice")} hint={label("sellingHint")} error={errors.sellingPrice} className="font-mono" />
    </div>
  );
}
