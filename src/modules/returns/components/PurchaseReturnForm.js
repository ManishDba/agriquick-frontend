"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, DetailCard, ErrorBanner, SelectField, SkeletonRows, TextAreaField, useNotify } from "@/components/ui";
import StickyActionBar from "@/components/mobile/StickyActionBar";
import { useI18n } from "@/i18n";
import { formErrors, formatDate, formatMoney, formatQty } from "@/lib/format";
import { useCreateReturn, useReturnSource } from "../hooks/useReturnQueries";
import { PURCHASE_REASONS, newRequestId, returnTotal } from "../config/returnOptions";
import { returnHref } from "../config/navigation";
import { BatchText, Notice, Stepper, SumRow, showFormError } from "./parts";

/** Supplier ko wapsi: aayi hui har entry (batch) ki maatra + wajah. Rakam supplier ke baaki se ghatti hai. */
export default function PurchaseReturnForm({ from, onChangeSource }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const notify = useNotify();
  const { data: source, error, isPending, refetch } = useReturnSource("purchases", from);
  const create = useCreateReturn("purchases");
  const [requestId] = useState(newRequestId);
  const [picks, setPicks] = useState({}); // { receiptItemId: { quantity, reason, batch (index) } }
  const [note, setNote] = useState("");

  if (isPending) return <SkeletonRows rows={6} />;
  if (error) {
    return (
      <div className="space-y-3">
        <ErrorBanner error={error} onRetry={() => refetch()} />
        <Button variant="secondary" onClick={onChangeSource}>
          {t("returns.purchases.change")}
        </Button>
      </div>
    );
  }

  const money = (v) => formatMoney(v, locale);
  const { purchase } = source;
  const blocked = !source.enabled ? "PURCHASE_RETURN_OFF" : !source.allowed ? "PURCHASE_NOT_RETURNABLE" : null;
  const firstWithStock = (i) => Math.max(0, i.batches.findIndex((b) => b.available > 0));
  const pickOf = (i) => picks[i.receiptItemId] || { quantity: "", reason: "", batch: firstWithStock(i) };
  const setPick = (i, changes) => setPicks((p) => ({ ...p, [i.receiptItemId]: { ...pickOf(i), ...changes } }));
  const chosen = source.items.map((item) => ({ item, ...pickOf(item) })).filter((c) => Number(c.quantity) > 0);
  const total = returnTotal(chosen.map((c) => ({ line: c.item.line, quantity: Number(c.quantity) })));

  const { fields, rest } = formErrors(create.error, t);
  const errorOf = (item, field) => {
    const index = chosen.findIndex((c) => c.item === item);
    return index < 0 ? null : fields[`items.${index}.${field}`];
  };
  const submit = () =>
    create.mutate(
      { requestId, purchaseId: purchase.id, note, items: chosen.map((c) => ({ receiptItemId: c.item.receiptItemId, batchId: c.item.batches[c.batch]?.batchId ?? null, quantity: c.quantity, reason: c.reason })) },
      {
        onSuccess: ({ return: r }) => {
          notify.success(t("returns.created", { number: r.number }));
          router.replace(returnHref.details("purchases", r.id));
        },
        onError: (err) => {
          showFormError(err, notify);
          if (["STOCK_INSUFFICIENT", "RETURN_TOO_MUCH"].includes(err.code)) refetch();
        },
      }
    );
  const button = (size) => (
    <Button size={size} icon="undo" className="w-full" loading={create.isPending} disabled={!chosen.length || Boolean(blocked)} onClick={submit}>
      {t("returns.form.save")}
    </Button>
  );

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(320px,380px)]">
      <div className="space-y-6">
        <DetailCard
          title={<span className="font-mono">{purchase.number}</span>}
          icon="cart"
          action={
            <Button size="sm" variant="ghost" onClick={onChangeSource}>
              {t("returns.purchases.change")}
            </Button>
          }
        >
          <p className="font-semibold">{purchase.supplier.name}</p>
          <p className="text-sm text-muted">{[purchase.supplier.phone, formatDate(purchase.date, locale), purchase.billNo, purchase.shop?.name].filter(Boolean).join(" · ")}</p>
        </DetailCard>
        {blocked && <Notice tone="warning">{t(`errors.${blocked}`)}</Notice>}
        {rest && <ErrorBanner error={rest} />}
        {fields.items && (
          <div data-field-error>
            <Notice tone="danger">{fields.items}</Notice>
          </div>
        )}

        <DetailCard title={t("returns.form.items")} icon="package">
          <ul className="divide-y divide-border">
            {source.items.map((item) => {
              const pick = pickOf(item);
              const batch = item.batches[pick.batch];
              const max = Math.min(item.remaining, batch?.available ?? 0);
              return (
                <li key={item.receiptItemId} className="py-4 first:pt-0 last:pb-0">
                  <p className="font-semibold leading-snug">{item.productName}</p>
                  <p className="text-sm text-muted">
                    {item.variantName}
                    {item.sku && <span className="font-mono"> · {item.sku}</span>}
                  </p>
                  {item.batches.length > 1 ? (
                    <div className="mt-2 max-w-sm">
                      <SelectField
                        label={t("returns.purchases.fromBatch")}
                        value={String(pick.batch)}
                        onChange={(e) => setPick(item, { batch: Number(e.target.value), quantity: "" })}
                        options={item.batches.map((b, i) => ({ value: String(i), label: `${b.batchNumber || t("returns.noBatch")} (${formatQty(b.available, locale)})` }))}
                      />
                    </div>
                  ) : (
                    <p className="text-xs text-muted">
                      <BatchText {...batch} />
                    </p>
                  )}
                  <p className="mt-0.5 text-xs text-muted">
                    {t("returns.purchases.received", { count: formatQty(item.received, locale), date: formatDate(item.receivedDate, locale) })}
                    {item.returned > 0 && ` · ${t("returns.form.already", { count: formatQty(item.returned, locale) })}`}
                    {` · ${t("returns.purchases.inStock", { count: formatQty(batch?.available ?? 0, locale) })}`}
                  </p>
                  {item.remaining <= 0 ? (
                    <p className="mt-2 text-sm font-medium text-muted">{t("returns.form.allReturned")}</p>
                  ) : max <= 0 ? (
                    <p className="mt-2 text-sm font-medium text-muted">{t("returns.purchases.noStock")}</p>
                  ) : (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-medium">{t("returns.form.quantity", { max: formatQty(max, locale) })}</span>
                      <Stepper label={t("returns.form.quantityOf", { name: item.productName })} value={pick.quantity} max={max} onChange={(quantity) => setPick(item, { quantity })} />
                    </div>
                  )}
                  {(errorOf(item, "quantity") || errorOf(item, "batchId")) && <p data-field-error className="mt-1 text-right text-xs text-danger">{errorOf(item, "quantity") || errorOf(item, "batchId")}</p>}
                  {Number(pick.quantity) > 0 && (
                    <div className="mt-3 rounded-theme bg-surface-muted/60 p-3">
                      <SelectField
                        label={t("returns.form.reason")}
                        required
                        value={pick.reason}
                        placeholder={t("returns.form.chooseReason")}
                        onChange={(e) => setPick(item, { reason: e.target.value })}
                        options={PURCHASE_REASONS.map((r) => ({ value: r, label: t(`returns.reason.${r}`) }))}
                        error={errorOf(item, "reason")}
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </DetailCard>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-20">
        <DetailCard title={t("returns.form.summary")} icon="rupee">
          <dl className="space-y-1.5">
            <SumRow label={t("returns.purchases.receivedValue")} value={money(purchase.totals.received)} />
            {purchase.totals.returned > 0 && <SumRow label={t("returns.purchases.earlier")} value={`− ${money(purchase.totals.returned)}`} />}
            <SumRow label={t("returns.purchases.paid")} value={money(purchase.totals.paid)} />
            <SumRow strong label={t("returns.amount.total")} value={money(total)} />
          </dl>
          <p className="mt-2 text-xs text-muted">{t("returns.purchases.settleHint")}</p>
          <div className="mt-4">
            <TextAreaField label={t("returns.form.note")} rows={2} maxLength={500} required={chosen.some((c) => c.reason === "other")} value={note} onChange={(e) => setNote(e.target.value)} error={fields.note} />
          </div>
          <div className="mt-4 hidden lg:block">{button("md")}</div>
        </DetailCard>
      </aside>
      <div className="order-last lg:hidden">
        <StickyActionBar>
          <span className="min-w-0">
            <span className="block text-xs text-muted">{t("returns.amount.total")}</span>
            <span className="block font-mono text-base font-bold tabular-nums">{money(total)}</span>
          </span>
          <span className="flex-1">{button("bar")}</span>
        </StickyActionBar>
      </div>
    </div>
  );
}
