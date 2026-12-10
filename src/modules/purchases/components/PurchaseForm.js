"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Button,
  EmptyState,
  ErrorBanner,
  FormSection,
  Icon,
  PageHeader,
  SelectField,
  SkeletonRows,
  TextAreaField,
  TextField,
  useNotify,
} from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { OwnerSelect } from "@/modules/shops";
import { useSuppliers } from "@/modules/suppliers";
import { useI18n } from "@/i18n";
import { formErrors, formatMoney } from "@/lib/format";
import { usePurchase, useSavePurchase } from "../hooks/usePurchaseQueries";
import { calcLine } from "../config/purchaseOptions";
import { purchaseHref } from "../config/navigation";
import PurchaseItemsEditor, { itemToRow } from "./PurchaseItemsEditor";

const CODE_FIELDS = { SUPPLIER_INVALID: "supplierId", SUPPLIER_INACTIVE: "supplierId", SHOP_REQUIRED: "shopId", SHOP_NOT_FOUND: "shopId" };
const todayIso = () => new Date().toISOString().slice(0, 10);

export function PurchaseCreatePage() {
  return <PurchaseForm />;
}

/** /dashboard/purchases/edit?id=5 (useSearchParams -> page Suspense mein) */
export function PurchaseEditPage() {
  const { t } = useI18n();
  const id = Number(useSearchParams().get("id"));
  const valid = Number.isInteger(id) && id > 0;
  const { data: po, error, isPending, refetch } = usePurchase(valid ? id : null);
  if (!valid) return <EmptyState icon="cart" title={t("errors.PURCHASE_NOT_FOUND")} />;
  if (isPending) return <SkeletonRows rows={6} />;
  if (error) return <ErrorBanner error={error} onRetry={() => refetch()} />;
  if (!po.can.editDetails) return <EmptyState icon="lock" title={t("errors.PURCHASE_LOCKED")} />;
  return <PurchaseForm key={po.id} po={po} />;
}

/** PO banana / badalna. Ordered ke baad sirf bill details (items lock). */
function PurchaseForm({ po }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const notify = useNotify();
  const { user: me } = useAuth();
  const isEdit = Boolean(po);
  const isPlatform = me.role.scope === "platform";
  const itemsLocked = isEdit && !po.can.editItems;

  const [form, setForm] = useState({
    shopId: "",
    supplierId: String(po?.supplier?.id ?? ""),
    purchaseDate: po?.purchaseDate || todayIso(),
    expectedDate: po?.expectedDate || "",
    supplierInvoiceNo: po?.supplierInvoiceNo || "",
    supplierInvoiceDate: po?.supplierInvoiceDate || "",
    notes: po?.notes || "",
  });
  const [rows, setRows] = useState(() => (po ? po.items.map(itemToRow) : []));

  // Kis shop ke supplier/pack: edit mein PO ki; platform naye mein chuni hui; shop admin apni ("")
  const shopId = isEdit ? (isPlatform ? String(po.shopId) : "") : isPlatform ? form.shopId : "";
  const shopReady = !isPlatform || Boolean(shopId);
  const suppliers = useSuppliers({ status: "active", limit: 100, shopId }, { enabled: shopReady });
  const save = useSavePurchase();
  const { fields, rest } = formErrors(save.error, t, CODE_FIELDS);

  const set = (field) => (e) => {
    const value = e.target.value;
    setForm((f) => ({ ...f, [field]: value, ...(field === "shopId" ? { supplierId: "" } : {}) }));
    if (field === "shopId") setRows([]); // doosri shop ke pack alag
    if (save.error) save.reset();
  };

  const lines = rows.map(calcLine);
  const sum = (k) => lines.reduce((s, l) => s + l[k], 0);
  const totals = { subtotal: sum("lineSubtotal"), discount: sum("discount"), taxable: sum("taxable"), gst: sum("gst"), total: sum("total") };

  const submit = async (status) => {
    const details = {
      purchaseDate: form.purchaseDate,
      expectedDate: form.expectedDate,
      supplierInvoiceNo: form.supplierInvoiceNo,
      supplierInvoiceDate: form.supplierInvoiceDate,
      notes: form.notes,
    };
    const items = rows.map(({ variantId, quantity, unitPrice, discount, gstRate }) => ({ variantId, quantity, unitPrice, discount, gstRate }));
    const data = itemsLocked
      ? details
      : { ...details, supplierId: form.supplierId ? Number(form.supplierId) : null, items, ...(isEdit ? {} : { status }) };
    if (!isEdit && isPlatform) data.shopId = form.shopId ? Number(form.shopId) : null;

    try {
      const { purchase } = await save.mutateAsync({ id: po?.id, data });
      notify.success(isEdit ? t("purchases.form.updated") : status === "ORDERED" ? t("purchases.form.ordered") : t("purchases.form.created"));
      router.push(purchaseHref.details(purchase.id));
    } catch {
      /* galti form mein */
    }
  };

  const today = todayIso();
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit("DRAFT");
      }}
      className="space-y-6 pb-24"
    >
      <Link href={isEdit ? purchaseHref.details(po.id) : purchaseHref.list} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
        <Icon name="arrowLeft" size={16} />
        {t("purchases.form.back")}
      </Link>
      <PageHeader title={isEdit ? t("purchases.form.editTitle") : t("purchases.form.createTitle")} description={po?.poNumber} />
      <ErrorBanner error={rest} />
      {itemsLocked && <p className="rounded-theme bg-surface-muted px-4 py-2.5 text-sm text-muted">{t("purchases.form.lockedHint")}</p>}

      <div className="space-y-6 rounded-card border border-border bg-surface p-5 shadow-card">
        <FormSection title={t("purchases.form.sectionSupplier")}>
          {isPlatform && !isEdit && (
            <OwnerSelect label={t("purchases.form.shop")} placeholder={t("purchases.form.shopPlaceholder")} value={form.shopId} onChange={set("shopId")} error={fields.shopId} />
          )}
          <SelectField
            label={t("purchases.form.supplier")}
            required
            disabled={itemsLocked || !shopReady}
            value={form.supplierId}
            onChange={set("supplierId")}
            placeholder={t("purchases.form.supplierPlaceholder")}
            options={(suppliers.data?.suppliers || []).map((s) => ({ value: String(s.id), label: s.name }))}
            hint={shopReady && suppliers.data && !suppliers.data.suppliers.length ? t("purchases.form.noSuppliers") : undefined}
            error={fields.supplierId}
          />
          <TextField label={t("purchases.form.purchaseDate")} type="date" max={today} value={form.purchaseDate} onChange={set("purchaseDate")} error={fields.purchaseDate} />
          <TextField label={t("purchases.form.expectedDate")} type="date" value={form.expectedDate} onChange={set("expectedDate")} error={fields.expectedDate} />
        </FormSection>

        <FormSection title={t("purchases.form.sectionItems")}>
          <div className="sm:col-span-2">
            <PurchaseItemsEditor rows={rows} onChange={setRows} shopId={shopId} shopReady={shopReady} errors={fields} readOnly={itemsLocked} />
          </div>
          {rows.length > 0 && (
            <dl className="grid gap-1 text-sm sm:col-span-2 sm:ml-auto sm:w-72">
              {[
                ["subtotal", totals.subtotal],
                ["discount", -totals.discount],
                ["taxable", totals.taxable],
                ["gst", totals.gst],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between text-muted">
                  <dt>{t(`purchases.form.${k}`)}</dt>
                  <dd className="font-mono tabular-nums">{formatMoney(v, locale)}</dd>
                </div>
              ))}
              <div className="mt-1 flex justify-between border-t border-border pt-2 text-base font-bold">
                <dt>{t("purchases.form.grandTotal")}</dt>
                <dd className="font-mono tabular-nums">{formatMoney(totals.total, locale)}</dd>
              </div>
            </dl>
          )}
        </FormSection>

        <FormSection title={t("purchases.form.sectionBill")}>
          <TextField
            label={t("purchases.form.invoiceNo")}
            maxLength={50}
            value={form.supplierInvoiceNo}
            onChange={set("supplierInvoiceNo")}
            error={fields.supplierInvoiceNo}
            className="font-mono"
          />
          <TextField label={t("purchases.form.invoiceDate")} type="date" max={today} value={form.supplierInvoiceDate} onChange={set("supplierInvoiceDate")} error={fields.supplierInvoiceDate} />
          <div className="sm:col-span-2">
            <TextAreaField
              label={t("purchases.form.notes")}
              rows={2}
              maxLength={2000}
              placeholder={t("purchases.form.notesPlaceholder")}
              value={form.notes}
              onChange={set("notes")}
              error={fields.notes}
            />
          </div>
        </FormSection>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-surface/95 shadow-raised backdrop-blur">
        <div className="mx-auto flex max-w-(--aq-content-width) flex-wrap items-center justify-end gap-2 px-4 py-3 sm:px-6">
          <span className="mr-auto font-mono text-sm font-semibold">{formatMoney(totals.total, locale)}</span>
          <Button variant="secondary" disabled={save.isPending} onClick={() => router.back()}>
            {t("common.cancel")}
          </Button>
          {isEdit ? (
            <Button type="submit" loading={save.isPending}>
              {t("purchases.form.save")}
            </Button>
          ) : (
            <>
              <Button type="submit" variant="secondary" loading={save.isPending && save.variables?.data?.status === "DRAFT"}>
                {t("purchases.form.saveDraft")}
              </Button>
              <Button icon="send" loading={save.isPending && save.variables?.data?.status === "ORDERED"} onClick={() => submit("ORDERED")}>
                {t("purchases.form.saveAndOrder")}
              </Button>
            </>
          )}
        </div>
      </div>
    </form>
  );
}
