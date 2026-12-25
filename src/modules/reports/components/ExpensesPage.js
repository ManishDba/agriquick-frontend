"use client";

import { useState } from "react";
import Link from "next/link";
import { Badge, Button, ConfirmDialog, Dialog, EmptyState, ErrorBanner, Icon, PageHeader, Pagination, SelectField, SkeletonRows, TextField, controlClass, useNotify } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { ShopFilterSelect } from "@/modules/shops";
import { useI18n } from "@/i18n";
import { formatDate, formatMoney, formErrors } from "@/lib/format";
import { useCreateExpense, useDeleteExpense, useExpenses, useUpdateExpense } from "../hooks/useReports";
import { EXPENSE_CATEGORIES, EXPENSE_METHODS } from "../config/reportOptions";
import { reportsHref } from "../config/navigation";

const PAGE_SIZE = 20;
const todayIst = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

// Shop ke kharche (kiraya, tankhwah, bijli...): profit & loss mein ghatte hain. Darj / badlo / hatao.
// Super admin: shop chun kar. Shop admin: apni shop.
export default function ExpensesPage() {
  const { t, locale } = useI18n();
  const { user } = useAuth();
  const notify = useNotify();
  const isPlatform = user.role.scope === "platform";
  const [filters, setFilters] = useState({ category: "", from: "", to: "", shopId: "" });
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null); // {} naya | expense
  const [removing, setRemoving] = useState(null);
  const list = useExpenses({ ...filters, page, limit: PAGE_SIZE });
  const del = useDeleteExpense();
  const rows = list.data?.expenses || [];

  const setFilter = (k) => (v) => {
    setFilters((f) => ({ ...f, [k]: v }));
    setPage(1);
  };
  const confirmDelete = () =>
    del.mutate(removing.id, {
      onSuccess: () => {
        setRemoving(null);
        notify.success(t("reports.expenses.deleted"));
      },
      onError: (err) => notify.error(err),
    });

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("reports.expenses.title")}
        description={t("reports.expenses.description")}
        actions={
          <Button size="sm" icon="plus" onClick={() => setForm({})}>
            {t("reports.expenses.add")}
          </Button>
        }
      />
      <Link href={reportsHref.tab("profit")} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
        <Icon name="chart" size={16} />
        {t("reports.expenses.seeProfit")}
      </Link>

      <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        <div className="flex flex-col gap-3 border-b border-border bg-surface-muted/60 p-4 lg:flex-row lg:flex-wrap lg:items-end">
          {isPlatform && <ShopFilterSelect value={filters.shopId} onChange={setFilter("shopId")} />}
          <select aria-label={t("reports.expenses.category")} value={filters.category} onChange={(e) => setFilter("category")(e.target.value)} className={`${controlClass} border-border lg:w-48`}>
            <option value="">{t("reports.expenses.allCategories")}</option>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {t(`reports.value.category.${c}`)}
              </option>
            ))}
          </select>
          {["from", "to"].map((k) => (
            <label key={k} className="aq-field">
              <span className="aq-field-label">{t(`reports.filters.${k}`)}</span>
              <input type="date" max={todayIst()} value={filters[k]} onChange={(e) => setFilter(k)(e.target.value)} className={`${controlClass} border-border`} />
            </label>
          ))}
          {list.data && (
            <p className="text-sm lg:ml-auto">
              {t("reports.expenses.total")}: <span className="font-mono font-semibold">{formatMoney(list.data.total, locale)}</span>
            </p>
          )}
        </div>
        {list.error && (
          <div className="p-4">
            <ErrorBanner error={list.error} onRetry={() => list.refetch()} />
          </div>
        )}
        {list.isPending ? (
          <SkeletonRows />
        ) : !rows.length ? (
          <EmptyState icon="wallet" title={t("reports.expenses.emptyTitle")} message={t("reports.expenses.emptyMessage")} />
        ) : (
          <ul className={`divide-y divide-border ${list.isPlaceholderData ? "opacity-60" : ""}`}>
            {rows.map((e) => (
              <li key={e.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:gap-4">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{e.description}</span>
                    <Badge tone="info">{t(`reports.value.category.${e.category}`)}</Badge>
                    <Badge>{t(`reports.value.method.${e.method}`)}</Badge>
                  </p>
                  <p className="truncate text-xs text-muted">
                    {formatDate(e.expenseDate, locale)}
                    {isPlatform && e.shop && <> · {e.shop.name}</>}
                    {e.reference && <span className="font-mono"> · {e.reference}</span>}
                    {e.note && <> · {e.note}</>}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2 sm:justify-end">
                  <span className="font-mono font-semibold tabular-nums">{formatMoney(e.amount, locale)}</span>
                  <span className="flex gap-1">
                    <Button size="icon" variant="ghost" icon="edit" aria-label={t("reports.expenses.edit")} title={t("reports.expenses.edit")} onClick={() => setForm(e)} />
                    <Button size="icon" variant="ghost" icon="trash" aria-label={t("reports.expenses.delete")} title={t("reports.expenses.delete")} onClick={() => setRemoving(e)} />
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
        <Pagination pagination={list.data?.pagination} onPageChange={setPage} disabled={list.isPlaceholderData} />
      </section>

      {form && <ExpenseDialog expense={form.id ? form : null} isPlatform={isPlatform} onClose={() => setForm(null)} />}
      <ConfirmDialog open={Boolean(removing)} onClose={() => setRemoving(null)} onConfirm={confirmDelete} danger title={t("reports.expenses.deleteTitle")} message={t("reports.expenses.deleteMessage")} confirmLabel={t("reports.expenses.delete")} />
    </div>
  );
}

function ExpenseDialog({ expense, isPlatform, onClose }) {
  const { t } = useI18n();
  const notify = useNotify();
  const create = useCreateExpense();
  const update = useUpdateExpense();
  const mutation = expense ? update : create;
  const [v, setV] = useState({
    expenseDate: expense?.expenseDate || todayIst(),
    category: expense?.category || "",
    amount: expense ? String(expense.amount) : "",
    method: expense?.method || "CASH",
    description: expense?.description || "",
    reference: expense?.reference || "",
    note: expense?.note || "",
    shopId: "",
  });
  const { fields, rest } = formErrors(mutation.error, t, { SHOP_REQUIRED: "shopId" });
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }));
  const submit = (e) => {
    e.preventDefault();
    const { shopId, ...body } = v;
    const done = {
      onSuccess: () => {
        notify.success(t(expense ? "reports.expenses.updated" : "reports.expenses.created"));
        onClose();
      },
      onError: (err) => !err.errors && err.code !== "SHOP_REQUIRED" && notify.error(err),
    };
    if (expense) update.mutate({ id: expense.id, ...body }, done);
    else create.mutate({ ...body, ...(isPlatform ? { shopId } : {}) }, done);
  };
  return (
    <Dialog
      open
      onClose={onClose}
      title={t(expense ? "reports.expenses.editTitle" : "reports.expenses.addTitle")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form="expense-form" icon="badgeCheck" loading={mutation.isPending}>
            {t("reports.expenses.save")}
          </Button>
        </>
      }
    >
      <form id="expense-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
        {rest && (
          <div className="sm:col-span-2">
            <ErrorBanner error={rest} />
          </div>
        )}
        {isPlatform && !expense && (
          <div className="sm:col-span-2">
            <p className="mb-1.5 text-sm font-semibold">{t("common.shop")}</p>
            <ShopFilterSelect value={v.shopId} onChange={(id) => setV((x) => ({ ...x, shopId: id }))} />
            {fields.shopId && <p className="mt-1 text-xs font-semibold text-danger">{fields.shopId}</p>}
          </div>
        )}
        <div className="sm:col-span-2">
          <TextField label={t("reports.expenses.description")} required value={v.description} maxLength={200} error={fields.description} onChange={set("description")} />
        </div>
        <TextField label={t("reports.expenses.amount")} required inputMode="decimal" value={v.amount} error={fields.amount} onChange={set("amount")} />
        <TextField label={t("reports.expenses.date")} required type="date" max={todayIst()} value={v.expenseDate} error={fields.expenseDate} onChange={set("expenseDate")} />
        <SelectField label={t("reports.expenses.category")} required placeholder={t("reports.expenses.chooseCategory")} value={v.category} error={fields.category} onChange={set("category")} options={EXPENSE_CATEGORIES.map((c) => ({ value: c, label: t(`reports.value.category.${c}`) }))} />
        <SelectField label={t("reports.expenses.method")} value={v.method} error={fields.method} onChange={set("method")} options={EXPENSE_METHODS.map((m) => ({ value: m, label: t(`reports.value.method.${m}`) }))} />
        <TextField label={t("reports.expenses.reference")} value={v.reference} maxLength={100} error={fields.reference} onChange={set("reference")} />
        <TextField label={t("reports.expenses.note")} value={v.note} maxLength={500} error={fields.note} onChange={set("note")} />
      </form>
    </Dialog>
  );
}
