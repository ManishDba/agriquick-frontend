"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, DetailCard, ErrorBanner, SelectField, SkeletonRows, TextAreaField, Thumb, useNotify } from "@/components/ui";
import StickyActionBar from "@/components/mobile/StickyActionBar";
import { useI18n } from "@/i18n";
import { formErrors, formatDate, formatMoney, formatQty } from "@/lib/format";
import { useCreateReturn, useReturnSource } from "../hooks/useReturnQueries";
import { CONDITIONS, SALES_REASONS, newRequestId, returnTotal, settlementFor } from "../config/returnOptions";
import { returnHref } from "../config/navigation";
import { BatchText, Notice, Stepper, SumRow, showFormError } from "./parts";
import SettlementFields, { emptySettlement, settlementBody } from "./SettlementFields";

const keyOf = (i) => `${i.orderItemId}:${i.batchId ?? ""}`;

/** Grahak se wapsi: bill ki har line + batch ki maatra, wajah, haalat -> paisa kaise lautega */
export default function SalesReturnForm({ from, onChangeSource }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const notify = useNotify();
  const { data: source, error, isPending, refetch } = useReturnSource("sales", from);
  const create = useCreateReturn("sales");
  const [requestId] = useState(newRequestId); // dobara submit = wahi wapsi
  const [picks, setPicks] = useState({}); // { "item:batch": { quantity, reason, condition } }
  const [settle, setSettle] = useState(emptySettlement);
  const [note, setNote] = useState("");

  if (isPending) return <SkeletonRows rows={6} />;
  if (error) {
    return (
      <div className="space-y-3">
        <ErrorBanner error={error} onRetry={() => refetch()} />
        <Button variant="secondary" onClick={onChangeSource}>
          {t("returns.sales.change")}
        </Button>
      </div>
    );
  }

  const money = (v) => formatMoney(v, locale);
  const blocked = !source.enabled ? "SALES_RETURN_OFF" : !source.allowed ? "ORDER_NOT_RETURNABLE" : null;
  const pickOf = (i) => picks[keyOf(i)] || { quantity: "", reason: "", condition: i.expired ? "expired" : "sellable" };
  const setPick = (i, changes) => setPicks((p) => ({ ...p, [keyOf(i)]: { ...pickOf(i), ...changes } }));
  const chosen = source.items.map((item) => ({ item, ...pickOf(item) })).filter((c) => Number(c.quantity) > 0);
  const total = returnTotal(chosen.map((c) => ({ line: c.item.line, quantity: Number(c.quantity) })));
  const s = settlementFor(total, source.totals);
  const online = source.totals.online > 0 && source.totals.online + 0.001 >= s.cash;
  const settleValue = { ...settle, ...(settle.method === "ONLINE" && !online ? { method: "CASH" } : {}) };

  const { fields, rest } = formErrors(create.error, t);
  const errorOf = (item, field) => {
    const index = chosen.findIndex((c) => c.item === item);
    return index < 0 ? null : fields[`items.${index}.${field}`];
  };
  const submit = () =>
    create.mutate(
      {
        requestId,
        invoiceId: source.invoice.id,
        items: chosen.map((c) => ({ orderItemId: c.item.orderItemId, batchId: c.item.batchId, quantity: c.quantity, reason: c.reason, condition: c.condition })),
        note,
        expectedTotal: total,
        expectedRefund: s.refund,
        ...(s.cash > 0 ? settlementBody(settleValue) : {}),
      },
      {
        onSuccess: ({ return: r }) => {
          notify.success(t("returns.created", { number: r.number }));
          router.replace(returnHref.details("sales", r.id));
        },
        onError: (err) => {
          showFormError(err, notify);
          if (["RETURN_CHANGED", "RETURN_TOO_MUCH"].includes(err.code)) refetch(); // taaza rakam / bachi maatra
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
          title={<span className="font-mono">{source.invoice.number}</span>}
          icon="fileText"
          action={
            <Button size="sm" variant="ghost" onClick={onChangeSource}>
              {t("returns.sales.change")}
            </Button>
          }
        >
          <p className="font-semibold">{source.order.contactName}</p>
          <p className="text-sm text-muted">
            {[source.order.contactPhone, formatDate(source.invoice.date, locale), `#${source.order.number}`, source.invoice.shop?.name].filter(Boolean).join(" · ")}
          </p>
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
              const on = Number(pick.quantity) > 0;
              return (
                <li key={keyOf(item)} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex items-start gap-3">
                    <Thumb url={item.image} icon="package" size={48} />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold leading-snug">{item.productName}</p>
                      <p className="text-sm text-muted">{item.variantName}</p>
                      <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
                        <span>
                          <BatchText {...item} />
                        </span>
                        {item.expired && <Badge tone="danger">{t("returns.stock.EXPIRED")}</Badge>}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {t("returns.sales.sold", { count: formatQty(item.sold, locale) })}
                        {item.returned > 0 && ` · ${t("returns.form.already", { count: formatQty(item.returned, locale) })}`}
                      </p>
                    </div>
                  </div>
                  {item.remaining <= 0 ? (
                    <p className="mt-2 text-sm font-medium text-muted">{t("returns.form.allReturned")}</p>
                  ) : (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-medium">{t("returns.form.quantity", { max: formatQty(item.remaining, locale) })}</span>
                      <Stepper whole label={t("returns.form.quantityOf", { name: item.productName })} value={pick.quantity} max={item.remaining} onChange={(quantity) => setPick(item, { quantity })} />
                    </div>
                  )}
                  {errorOf(item, "quantity") && <p data-field-error className="mt-1 text-right text-xs text-danger">{errorOf(item, "quantity")}</p>}
                  {on && (
                    <div className="mt-3 grid gap-3 rounded-theme bg-surface-muted/60 p-3 sm:grid-cols-2">
                      <SelectField
                        label={t("returns.form.reason")}
                        required
                        value={pick.reason}
                        placeholder={t("returns.form.chooseReason")}
                        onChange={(e) => setPick(item, { reason: e.target.value })}
                        options={SALES_REASONS.map((r) => ({ value: r, label: t(`returns.reason.${r}`) }))}
                        error={errorOf(item, "reason")}
                      />
                      <SelectField
                        label={t("returns.form.condition")}
                        required
                        value={pick.condition}
                        onChange={(e) => setPick(item, { condition: e.target.value })}
                        options={CONDITIONS.map((c) => ({ value: c, label: t(`returns.condition.${c}`) }))}
                        hint={t(pick.condition !== "sellable" ? "returns.form.notRestocked" : item.expired ? "returns.form.expiredNotRestocked" : "returns.form.restocked")}
                        error={errorOf(item, "condition")}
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
            <SumRow label={t("returns.amount.total")} value={money(total)} />
            {s.due > 0 && <SumRow label={t("returns.amount.due")} value={`− ${money(s.due)}`} />}
            {s.khata > 0 && <SumRow label={t("returns.amount.khata")} value={`− ${money(s.khata)}`} />}
            <SumRow strong label={t("returns.amount.toCustomer")} value={money(s.cash)} />
          </dl>
          {source.totals.grandTotal > 0 && <p className="mt-2 text-xs text-muted">{t("returns.form.deliveryNote")}</p>}
          {s.cash > 0 && (
            <div className="mt-4 border-t border-border pt-4">
              <SettlementFields value={settleValue} onChange={setSettle} canUseKhata={source.canUseKhata} online={online} accounts={source.accounts} fields={fields} />
            </div>
          )}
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
