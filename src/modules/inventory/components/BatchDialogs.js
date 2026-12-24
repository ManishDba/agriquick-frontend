"use client";

import { useEffect, useState } from "react";
import { Button, Dialog, ErrorBanner, SearchSelect, SegmentedControl, SkeletonRows, TextField, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formErrors, formatQty } from "@/lib/format";
import { useCreateBatch, useStock, useStockItem, useUpdateBatch } from "../hooks/useInventoryQueries";
import AdjustStockDialog from "./AdjustStockDialog";
import BatchFields, { emptyBatch } from "./BatchFields";

const optionOf = (item) => ({ value: item.variantId, label: `${item.product.name} · ${item.variant.name}`, description: item.variant.sku });

/** Batch jodo. variantId = pack pehle se tay (ek pack ke batch dekhte waqt); warna khoj kar chuno */
export function AddBatchDialog({ open, shopId, variantId, onClose }) {
  const { t } = useI18n();
  return (
    <Dialog open={open} onClose={onClose} title={t("inventory.batches.form.addTitle")}>
      {open && <AddForm shopId={shopId} presetId={variantId} onClose={onClose} />}
    </Dialog>
  );
}

function AddForm({ shopId, presetId, onClose }) {
  const { t, locale } = useI18n();
  const notify = useNotify();
  const create = useCreateBatch();
  const [pickedId, setPickedId] = useState(presetId ? Number(presetId) : null);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [batch, setBatch] = useState(emptyBatch);
  const [quantity, setQuantity] = useState("");
  const [modeChoice, setMode] = useState(null);
  const { fields, rest } = formErrors(create.error, t);

  useEffect(() => {
    const id = setTimeout(() => setSearch(query.trim()), 300);
    return () => clearTimeout(id);
  }, [query]);

  const results = useStock({ shopId, search, limit: 20 }, { enabled: pickedId == null });
  const item = useStockItem(pickedId, shopId);
  const unbatched = Math.max(0, item.data?.unbatched ?? 0);
  // Bina batch ka maal pada hai -> aksar usi ko batch dena hota hai
  const mode = modeChoice || (unbatched > 0 ? "existing" : "new");
  const reset = () => create.error && create.reset();

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (pickedId == null) return;
        create.mutate(
          { variantId: pickedId, data: { ...batch, quantity, mode, shopId } },
          {
            onSuccess: () => {
              notify.success(t("inventory.batches.form.saved"));
              onClose();
            },
          },
        );
      }}
    >
      <ErrorBanner error={rest || item.error} />
      <SearchSelect
        label={t("inventory.batches.form.product")}
        required
        query={query}
        onQueryChange={setQuery}
        options={(results.data?.items || []).map(optionOf)}
        loading={results.isFetching}
        selected={pickedId == null ? null : item.data ? optionOf(item.data) : { value: pickedId, label: t("common.loading") }}
        onSelect={(o) => {
          setPickedId(o.value);
          setMode(null);
          reset();
        }}
        onClear={() => setPickedId(null)}
        placeholder={t("inventory.batches.form.productPlaceholder")}
        emptyText={t("inventory.batches.form.productEmpty")}
        disabled={Boolean(presetId)}
      />
      {item.data && (
        <>
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold tracking-wide">{t("inventory.batches.form.mode")}</span>
            <SegmentedControl
              label={t("inventory.batches.form.mode")}
              value={mode}
              onChange={(v) => {
                setMode(v);
                reset();
              }}
              options={["existing", "new"].map((m) => ({ value: m, label: t(`inventory.batches.form.modes.${m}`) }))}
            />
            <p className="text-xs text-muted">{t(`inventory.batches.form.modeHints.${mode}`, { available: formatQty(unbatched, locale) })}</p>
          </div>
          <BatchFields
            value={batch}
            onChange={(next) => {
              setBatch(next);
              reset();
            }}
            errors={fields}
          />
          <TextField
            label={t("inventory.batches.form.quantity")}
            required
            inputMode="decimal"
            value={quantity}
            onChange={(e) => {
              setQuantity(e.target.value.replace(/[^\d.,]/g, ""));
              reset();
            }}
            error={fields.quantity}
            className="font-mono"
          />
        </>
      )}
      <FormButtons busy={create.isPending} disabled={!item.data} onClose={onClose} />
    </form>
  );
}

/** Batch ki jaankari sudhaaro (number, tareekh, daam). Maatra: "Update stock" se */
export function EditBatchDialog({ batch, shopId, onClose }) {
  const { t } = useI18n();
  return (
    <Dialog open={batch != null} onClose={onClose} title={t("inventory.batches.form.editTitle")} description={batch && `${batch.product.name} · ${batch.variant.name}`}>
      {batch && <EditForm key={batch.id} batch={batch} shopId={shopId} onClose={onClose} />}
    </Dialog>
  );
}

function EditForm({ batch, shopId, onClose }) {
  const { t } = useI18n();
  const notify = useNotify();
  const update = useUpdateBatch();
  const [form, setForm] = useState(() => Object.fromEntries(Object.keys(emptyBatch).map((k) => [k, batch[k] == null ? "" : String(batch[k])])));
  const { fields, rest } = formErrors(update.error, t);
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        update.mutate(
          { id: batch.id, data: { ...form, shopId } },
          {
            onSuccess: () => {
              notify.success(t("inventory.batches.form.saved"));
              onClose();
            },
          },
        );
      }}
    >
      <ErrorBanner error={rest} />
      <BatchFields
        value={form}
        onChange={(next) => {
          setForm(next);
          if (update.error) update.reset();
        }}
        errors={fields}
        autoFocus
      />
      <p className="text-xs text-muted">{t("inventory.batches.form.quantityNote")}</p>
      <FormButtons busy={update.isPending} onClose={onClose} />
    </form>
  );
}

function FormButtons({ busy, disabled, onClose }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
      <Button variant="secondary" onClick={onClose} disabled={busy}>
        {t("common.cancel")}
      </Button>
      <Button type="submit" loading={busy} disabled={disabled}>
        {t("inventory.batches.form.save")}
      </Button>
    </div>
  );
}

/** Batch list se stock badlo: pack ki taaza ginti laakar wahi AdjustStockDialog, batch pehle se chuna */
export function AdjustBatchDialog({ batch, shopId, defaultMin, onClose }) {
  const { t } = useI18n();
  const item = useStockItem(batch?.variant.id ?? null, shopId);
  if (!batch) return null;
  if (!item.data)
    return (
      <Dialog open onClose={onClose} title={t("inventory.adjustForm.title")}>
        {item.error ? <ErrorBanner error={item.error} onRetry={() => item.refetch()} /> : <SkeletonRows rows={3} />}
      </Dialog>
    );
  return <AdjustStockDialog item={item.data} batchId={batch.id} preset={batch.status === "expired" ? { reason: "expired", quantity: String(batch.quantity) } : { reason: "damaged" }} shopId={shopId} defaultMin={defaultMin} onClose={onClose} />;
}
