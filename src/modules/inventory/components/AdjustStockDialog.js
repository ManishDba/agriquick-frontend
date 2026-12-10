"use client";

import { useState } from "react";
import { Button, Dialog, ErrorBanner, SegmentedControl, SelectField, TextAreaField, TextField, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formErrors, formatQty } from "@/lib/format";
import { useRecordMovement, useSetMinStock } from "../hooks/useInventoryQueries";
import { MOVEMENT_REASONS } from "../config/inventoryOptions";

const DEFAULT_REASON = { add: "purchase", remove: "sale", set: "stock_count" };
const todayIso = () => new Date().toISOString().slice(0, 10);

/**
 * Ek pack ka stock badlo: Stock in / Stock out / Count + uska low stock alert level.
 *   item = stock list ki row; shopId = platform admin ki chuni shop ("" shop admin)
 */
export default function AdjustStockDialog({ item, shopId, defaultMin, onClose }) {
  const { t } = useI18n();
  return (
    <Dialog
      open={item != null}
      onClose={onClose}
      title={t("inventory.adjustForm.title")}
      description={item && `${item.product.name} · ${item.variant.name} · ${item.variant.sku}`}
    >
      {item && <AdjustForm key={item.variantId} item={item} shopId={shopId} defaultMin={defaultMin} onClose={onClose} />}
    </Dialog>
  );
}

function AdjustForm({ item, shopId, defaultMin, onClose }) {
  const { t, locale } = useI18n();
  const notify = useNotify();
  const record = useRecordMovement();
  const setMin = useSetMinStock();
  const [form, setForm] = useState({ type: "add", reason: "purchase", quantity: "", movementDate: todayIso(), note: "" });
  const [minStock, setMinStock] = useState(item.minStock == null ? "" : String(item.minStock));
  const { fields, rest } = formErrors(record.error, t);
  const minErrors = formErrors(setMin.error, t);

  const set = (field) => (e) => {
    let value = e?.target ? e.target.value : e;
    if (field === "quantity") value = value.replace(/[^\d.,]/g, "");
    setForm((f) => ({ ...f, [field]: value, ...(field === "type" ? { reason: DEFAULT_REASON[value] } : {}) }));
    if (record.error) record.reset();
  };

  // Save ke baad kitna (sirf dikhane ke liye; asli hisaab backend)
  const n = Number(form.quantity.replace(/,/g, ""));
  const after = !form.quantity || Number.isNaN(n) ? null : form.type === "add" ? item.quantity + n : form.type === "remove" ? item.quantity - n : n;

  const submit = (e) => {
    e.preventDefault();
    record.mutate(
      { variantId: item.variantId, data: { ...form, shopId } },
      {
        onSuccess: () => {
          notify.success(t("inventory.adjustForm.saved"));
          onClose();
        },
      }
    );
  };

  const fmt = (v) => formatQty(v, locale);
  return (
    <div className="space-y-6">
      <form noValidate onSubmit={submit} className="space-y-4">
        <ErrorBanner error={rest} />
        <p className="rounded-theme bg-surface-muted px-3 py-2 text-xs">
          {t("inventory.adjustForm.current", { onHand: fmt(item.quantity), reserved: fmt(item.reserved), available: fmt(item.available) })}
        </p>

        <div className="space-y-1.5">
          <span className="text-xs font-semibold tracking-wide">{t("inventory.adjustForm.typeLabel")}</span>
          <div>
            <SegmentedControl
              label={t("inventory.adjustForm.typeLabel")}
              value={form.type}
              onChange={set("type")}
              options={[
                { value: "add", label: t("inventory.adjustForm.types.add"), icon: "plus" },
                { value: "remove", label: t("inventory.adjustForm.types.remove"), icon: "trash" },
                { value: "set", label: t("inventory.adjustForm.types.set"), icon: "edit" },
              ]}
            />
          </div>
          <p className="text-xs text-muted">{t(`inventory.adjustForm.typeHints.${form.type}`)}</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label={form.type === "set" ? t("inventory.adjustForm.countQuantity") : t("inventory.adjustForm.quantity")}
            required
            autoFocus
            inputMode="decimal"
            placeholder="0"
            value={form.quantity}
            onChange={set("quantity")}
            hint={after !== null ? t("inventory.adjustForm.after", { value: fmt(after) }) : undefined}
            error={fields.quantity}
            className="font-mono"
          />
          <SelectField
            label={t("inventory.adjustForm.reason")}
            value={form.reason}
            onChange={set("reason")}
            options={MOVEMENT_REASONS[form.type].map((r) => ({ value: r, label: t(`inventory.reasons.${r}`) }))}
            error={fields.reason}
          />
          <TextField
            label={t("inventory.adjustForm.date")}
            type="date"
            max={todayIso()}
            value={form.movementDate}
            onChange={set("movementDate")}
            error={fields.movementDate}
          />
          <div className="sm:col-span-2">
            <TextAreaField
              label={t("inventory.adjustForm.note")}
              required={form.reason === "other"}
              rows={2}
              maxLength={500}
              placeholder={t("inventory.adjustForm.notePlaceholder")}
              value={form.note}
              onChange={set("note")}
              hint={form.reason === "other" ? t("inventory.adjustForm.noteRequired") : undefined}
              error={fields.note}
            />
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={record.isPending}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" loading={record.isPending}>
            {t("inventory.adjustForm.save")}
          </Button>
        </div>
      </form>

      {/* Low stock alert level */}
      <form
        noValidate
        className="space-y-3 border-t border-border pt-4"
        onSubmit={(e) => {
          e.preventDefault();
          setMin.mutate(
            { variantId: item.variantId, data: { minStock, shopId } },
            { onSuccess: () => notify.success(t("inventory.adjustForm.minSaved")) }
          );
        }}
      >
        <h3 className="flex items-center gap-2 text-sm font-semibold">{t("inventory.adjustForm.minTitle")}</h3>
        <p className="text-xs text-muted">{t("inventory.adjustForm.minHint", { value: fmt(defaultMin) })}</p>
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <TextField
              label={t("inventory.adjustForm.minLabel")}
              inputMode="decimal"
              placeholder={String(defaultMin)}
              value={minStock}
              onChange={(e) => {
                setMinStock(e.target.value.replace(/[^\d.,]/g, ""));
                if (setMin.error) setMin.reset();
              }}
              error={minErrors.fields.minStock}
              className="font-mono"
            />
          </div>
          <Button type="submit" variant="secondary" loading={setMin.isPending}>
            {t("inventory.adjustForm.minSave")}
          </Button>
        </div>
      </form>
    </div>
  );
}
