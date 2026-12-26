"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { BackLink, Badge,
  Button,
  DetailCard as Card,
  EmptyState,
  ErrorBanner,
  Icon,
  Pagination,
  SegmentedControl,
  SkeletonRows,
  StatusBadge,
  DetailItem as Item,
  useNotify, } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { useI18n } from "@/i18n";
import { formatDate, formatMoney } from "@/lib/format";
import { useSupplier, useSupplierTransactions } from "../hooks/useSupplierQueries";
import PaySupplierDialog from "./PaySupplierDialog";
import { BankRows, CopyRow } from "./PayToDetails";
import SupplierFormDialog from "./SupplierFormDialog";
import SupplierStatusButton from "./SupplierStatusButton";
import { Outstanding } from "./SuppliersManager";

const TYPE_TONE = { purchase: "warning", payment: "success", return: "info", adjustment: "neutral" };

/** /dashboard/suppliers/details?id=5  (URL ki id: useSearchParams, isliye page Suspense mein) */
export default function SupplierDetailsPage() {
  const { t } = useI18n();
  const id = Number(useSearchParams().get("id"));
  if (!Number.isInteger(id) || id < 1) return <EmptyState icon="truck" title={t("errors.SUPPLIER_NOT_FOUND")} />;
  return <SupplierDetails key={id} supplierId={id} />;
}

function SupplierDetails({ supplierId }) {
  const { t, locale } = useI18n();
  const { user: me } = useAuth();
  const notify = useNotify();
  const { data: s, error, isPending, refetch } = useSupplier(supplierId);
  const [editing, setEditing] = useState(false);
  const [paying, setPaying] = useState(false);

  if (isPending) {
    return (
      <div className="rounded-card border border-border bg-surface">
        <SkeletonRows rows={5} />
      </div>
    );
  }
  if (error) return <ErrorBanner error={error} onRetry={() => refetch()} />;

  const b = s.balance;
  return (
    <div className="space-y-6">
      <BackLink href="/dashboard/suppliers">{t("suppliers.detail.back")}</BackLink>

      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="flex flex-wrap items-center gap-2 font-heading text-2xl font-bold tracking-tight sm:text-3xl">
            <span className="truncate">{s.name}</span>
            <StatusBadge status={s.status} />
          </h1>
          <p className="text-sm text-muted">{[s.contactPerson, s.shop?.name].filter(Boolean).join(" · ")}</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button icon="wallet" onClick={() => setPaying(true)}>
            {t("suppliers.pay.action")}
          </Button>
          <Button variant="secondary" icon="edit" onClick={() => setEditing(true)}>
            {t("suppliers.detail.edit")}
          </Button>
          <SupplierStatusButton supplier={s} />
        </div>
      </header>

      {s.status === "inactive" && (
        <p role="status" className="rounded-theme bg-accent/25 px-4 py-2.5 text-sm font-medium">
          {t("suppliers.detail.inactiveBanner")}
        </p>
      )}

      {/* Hisaab */}
      <section className="rounded-card border border-border bg-surface p-5 shadow-card">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <h2 className="flex items-center gap-2 font-heading text-lg font-semibold sm:text-base">
            <Icon name="rupee" className="text-primary" />
            {t("suppliers.detail.accounts")}
          </h2>
          <p className="text-xs text-muted">
            {b.lastPurchaseDate
              ? t("suppliers.detail.lastPurchase", { date: formatDate(b.lastPurchaseDate, locale) })
              : t("suppliers.detail.noPurchase")}
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          <Amount label={t("suppliers.detail.opening")} value={b.openingBalance} locale={locale} />
          <Amount label={t("suppliers.detail.purchases")} value={b.totalPurchases} locale={locale} />
          <Amount label={t("suppliers.detail.payments")} value={b.totalPayments} locale={locale} />
          <Amount label={t("suppliers.detail.returns")} value={b.totalReturns} locale={locale} />
          <Amount label={t("suppliers.detail.adjustments")} value={b.totalAdjustments} locale={locale} />
          <div className={`rounded-theme px-3 py-2.5 ${b.outstanding > 0 ? "bg-danger-container" : "bg-success-container"}`}>
            <dt className="text-xs font-semibold uppercase tracking-wide">{t("suppliers.detail.outstanding")}</dt>
            <dd className="mt-0.5">
              {b.outstanding > 0 ? (
                <Outstanding value={b.outstanding} locale={locale} className="text-base" />
              ) : (
                <span className="text-sm font-semibold text-success">{t("suppliers.detail.settled")}</span>
              )}
            </dd>
          </div>
        </dl>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={t("suppliers.detail.contact")} icon="phone">
          <dl className="grid gap-3 sm:grid-cols-2">
            <Item label={t("suppliers.form.phone")} value={s.phone} mono emptyText={t("suppliers.detail.notSet")} />
            <Item label={t("suppliers.form.email")} value={s.email} emptyText={t("suppliers.detail.notSet")} />
            <Item label={t("suppliers.form.gst")} value={s.gstNumber} mono emptyText={t("suppliers.detail.notSet")} />
            <Item label={t("suppliers.form.contactPerson")} value={s.contactPerson} emptyText={t("suppliers.detail.notSet")} />
          </dl>
        </Card>
        <Card title={t("suppliers.detail.address")} icon="mapPin">
          {s.address || s.city || s.state ? (
            <address className="text-sm not-italic leading-6">
              {s.address && <span className="block">{s.address}</span>}
              <span className="block">
                {[s.city, s.state].filter(Boolean).join(", ")}
                {s.pincode && <span className="font-mono"> - {s.pincode}</span>}
              </span>
            </address>
          ) : (
            <p className="text-sm text-muted">{t("suppliers.detail.notSet")}</p>
          )}
          {s.notes && (
            <div className="mt-4 border-t border-border pt-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">{t("suppliers.detail.notes")}</p>
              <p className="mt-1 whitespace-pre-line text-sm">{s.notes}</p>
            </div>
          )}
        </Card>
      </div>

      <Card title={t("suppliers.payTo.title")} icon="wallet">
        {s.upiId || s.accountNumber ? (
          <div className="grid gap-x-8 sm:grid-cols-2">
            {s.upiId && (
              <dl>
                <CopyRow label={t("suppliers.form.upiId")} value={s.upiId} />
              </dl>
            )}
            {s.accountNumber && <BankRows supplier={s} />}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">{t("suppliers.payTo.empty")}</p>
            <Button size="sm" variant="secondary" icon="plus" onClick={() => setEditing(true)}>
              {t("suppliers.pay.addDetails")}
            </Button>
          </div>
        )}
      </Card>

      <TransactionHistory supplierId={s.id} />

      {paying && (
        <PaySupplierDialog
          supplier={s}
          onClose={() => setPaying(false)}
          onEdit={() => {
            setPaying(false);
            setEditing(true);
          }}
        />
      )}

      <SupplierFormDialog
        open={editing}
        supplier={s}
        me={me}
        onClose={() => setEditing(false)}
        onSaved={(saved, message) => {
          setEditing(false);
          notify.success(message);
        }}
      />
    </div>
  );
}

/** Kharid/payment ka itihaas (purchases module isme entry daalega) */
function TransactionHistory({ supplierId }) {
  const { t, locale } = useI18n();
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);
  const tx = useSupplierTransactions(supplierId, { type, page, limit: 20 });
  const list = tx.data?.transactions || [];

  return (
    <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
        <h2 className="font-heading text-lg font-semibold sm:text-base">{t("suppliers.detail.history")}</h2>
        <SegmentedControl
          label={t("suppliers.detail.colType")}
          value={type}
          onChange={(v) => {
            setType(v);
            setPage(1);
          }}
          options={[
            { value: "", label: t("suppliers.detail.allTypes") },
            ...["purchase", "payment", "return", "adjustment"].map((k) => ({ value: k, label: t(`suppliers.type.${k}`) })),
          ]}
        />
      </div>

      {tx.error && (
        <div className="p-4">
          <ErrorBanner error={tx.error} onRetry={() => tx.refetch()} />
        </div>
      )}
      {tx.isPending ? (
        <SkeletonRows rows={3} />
      ) : list.length === 0 ? (
        <EmptyState icon="rupee" title={t("suppliers.detail.historyEmpty")} message={t("suppliers.detail.historyEmptyHint")} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead className="border-b border-border bg-surface-muted">
              <tr>
                {["colDate", "colType", "colReference", "colNote", "colAmount"].map((k) => (
                  <th key={k} scope="col" className={`px-4 py-3 text-xs font-semibold text-muted ${k === "colAmount" ? "text-right" : "text-left"}`}>
                    {t(`suppliers.detail.${k}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {list.map((e) => (
                <tr key={e.id}>
                  <td className="whitespace-nowrap px-4 py-3">{formatDate(e.entryDate, locale)}</td>
                  <td className="px-4 py-3">
                    <Badge tone={TYPE_TONE[e.type]}>{t(`suppliers.type.${e.type}`)}</Badge>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{e.referenceNo || "-"}</td>
                  <td className="max-w-64 truncate px-4 py-3 text-muted">{e.note || "-"}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-semibold tabular-nums">
                    {formatMoney(e.amount, locale)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination pagination={tx.data?.pagination} onPageChange={setPage} disabled={tx.isPlaceholderData} />
    </section>
  );
}

function Amount({ label, value, locale }) {
  return (
    <div className="rounded-theme bg-surface-muted px-3 py-2.5">
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums">{formatMoney(value, locale)}</dd>
    </div>
  );
}
