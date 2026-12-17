"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CollapsibleFilters, Badge, Button, Dialog, EmptyState, ErrorBanner, Icon, PageHeader, Pagination, SelectField, SkeletonRows, TextAreaField, TextField, controlClass, useNotify } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { ShopFilterSelect } from "@/modules/shops";
import { useI18n } from "@/i18n";
import { formatDate, formErrors } from "@/lib/format";
import { useComplaints, useCreateComplaint, useMyOrders } from "../api";
import { CATEGORIES, PRIORITIES, PRIORITY_TONE, STATUSES, STATUS_TONE, complaintsHref } from "../config/options";

// Shikayatein: customer apni (nayi bhi), shop admin apni shop ki, super admin sab. Haalat ki tabs, filters, pages.
export default function ComplaintsPage() {
  const { t, locale } = useI18n();
  const { user, can } = useAuth();
  const isCustomer = user.role.scope === "self";
  const isPlatform = user.role.scope === "platform";
  const [filters, setFilters] = useState({ status: "", category: "", priority: "", shopId: "" });
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const list = useComplaints({ ...filters, search, page, limit: 20 });
  const rows = list.data?.complaints || [];
  const counts = list.data?.counts;

  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(id);
  }, [searchInput]);
  const setFilter = (k) => (v) => {
    setFilters((f) => ({ ...f, [k]: v }));
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t(isCustomer ? "complaints.titleMine" : "complaints.title")}
        description={t(isCustomer ? "complaints.descriptionMine" : isPlatform ? "complaints.descriptionPlatform" : "complaints.description")}
        actions={
          isCustomer &&
          can("complaint.create") && (
            <Button size="sm" icon="plus" onClick={() => setCreating(true)}>
              {t("complaints.new")}
            </Button>
          )
        }
      />
      {counts && (
        <div role="tablist" className="flex flex-wrap gap-2">
          {["", ...STATUSES].map((s) => (
            <button
              key={s || "all"}
              type="button"
              role="tab"
              aria-selected={filters.status === s}
              onClick={() => setFilter("status")(s)}
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${filters.status === s ? "border-primary bg-surface-tint text-primary" : "border-border bg-surface hover:border-primary"}`}
            >
              {s ? t(`complaints.status.${s}`) : t("complaints.all")}
              <span className="font-mono">{s ? counts[s] : Object.values(counts).reduce((a, b) => a + b, 0)}</span>
            </button>
          ))}
        </div>
      )}
      <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        <div className="flex flex-col gap-3 border-b border-border bg-surface-muted/60 p-4 lg:flex-row lg:flex-wrap lg:items-center">
          <label className="relative min-w-0 flex-1 lg:min-w-56">
            <span className="sr-only">{t("common.search")}</span>
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input type="search" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder={t("complaints.search")} className={`${controlClass} border-border pl-10`} />
          </label>
          <CollapsibleFilters>
          <select aria-label={t("complaints.category.label")} value={filters.category} onChange={(e) => setFilter("category")(e.target.value)} className={`${controlClass} border-border lg:w-40`}>
            <option value="">{t("complaints.category.all")}</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {t(`complaints.category.${c}`)}
              </option>
            ))}
          </select>
          {!isCustomer && (
            <select aria-label={t("complaints.priority.label")} value={filters.priority} onChange={(e) => setFilter("priority")(e.target.value)} className={`${controlClass} border-border lg:w-36`}>
              <option value="">{t("complaints.priority.all")}</option>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {t(`complaints.priority.${p}`)}
                </option>
              ))}
            </select>
          )}
          {isPlatform && <ShopFilterSelect value={filters.shopId} onChange={setFilter("shopId")} />}
          </CollapsibleFilters>
        </div>
        {list.error && (
          <div className="p-4">
            <ErrorBanner error={list.error} onRetry={() => list.refetch()} />
          </div>
        )}
        {list.isPending ? (
          <SkeletonRows />
        ) : !rows.length ? (
          <EmptyState icon="alert" title={t("complaints.emptyTitle")} message={t(isCustomer ? "complaints.emptyMine" : "complaints.emptyMessage")} />
        ) : (
          <ul className={`divide-y divide-border ${list.isPlaceholderData ? "opacity-60" : ""}`}>
            {rows.map((c) => (
              <li key={c.id}>
                <Link href={complaintsHref.details(c.id)} className="flex items-start gap-3 px-4 py-3 hover:bg-surface-muted/60">
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-muted">{c.number}</span>
                      <Badge tone={STATUS_TONE[c.status]}>{t(`complaints.status.${c.status}`)}</Badge>
                      {!isCustomer && <Badge tone={PRIORITY_TONE[c.priority]}>{t(`complaints.priority.${c.priority}`)}</Badge>}
                      <Badge tone="neutral">{t(`complaints.category.${c.category}`)}</Badge>
                    </span>
                    <span className="mt-1 block truncate font-semibold">{c.subject}</span>
                    <span className="block truncate text-xs text-muted">
                      {!isCustomer && c.customer && `${c.customer.name || ""} · `}
                      {(isPlatform || isCustomer) && c.shop?.name && `${c.shop.name} · `}
                      {c.order && `#${c.order.orderNumber} · `}
                      {formatDate(c.lastActivityAt || c.createdAt, locale, true)}
                    </span>
                  </span>
                  <Icon name="chevronRight" size={16} className="mt-2 shrink-0 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Pagination pagination={list.data?.pagination} onPageChange={setPage} disabled={list.isPlaceholderData} />
      </section>
      {creating && <NewComplaintDialog onClose={() => setCreating(false)} />}
    </div>
  );
}

function NewComplaintDialog({ onClose }) {
  const { t } = useI18n();
  const notify = useNotify();
  const create = useCreateComplaint();
  const orders = useMyOrders({ enabled: true });
  const [v, setV] = useState({ category: "ORDER", orderId: "", subject: "", description: "" });
  const { fields, rest } = formErrors(create.error, t, { ORDER_NOT_FOUND: "orderId", SHOP_REQUIRED: "orderId" });
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }));
  const submit = (e) => {
    e.preventDefault();
    create.mutate({ ...v, orderId: v.orderId || null }, { onSuccess: () => { notify.success(t("complaints.created")); onClose(); }, onError: (err) => !err.errors && !["ORDER_NOT_FOUND", "SHOP_REQUIRED"].includes(err.code) && notify.error(err) });
  };
  return (
    <Dialog
      open
      onClose={onClose}
      size="lg"
      title={t("complaints.newTitle")}
      description={t("complaints.newHint")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form="complaint-form" icon="send" loading={create.isPending}>
            {t("complaints.submit")}
          </Button>
        </>
      }
    >
      <form id="complaint-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
        {rest && <div className="sm:col-span-2"><ErrorBanner error={rest} /></div>}
        <SelectField label={t("complaints.f.category")} value={v.category} error={fields.category} onChange={set("category")} options={CATEGORIES.map((c) => ({ value: c, label: t(`complaints.category.${c}`) }))} />
        <SelectField
          label={t("complaints.f.order")}
          placeholder={t("complaints.f.noOrder")}
          value={v.orderId}
          error={fields.orderId}
          onChange={set("orderId")}
          options={(orders.data || []).map((o) => ({ value: String(o.id), label: `#${o.orderNumber} · ${o.shop?.name || ""}` }))}
        />
        <div className="sm:col-span-2">
          <TextField label={t("complaints.f.subject")} required value={v.subject} maxLength={150} error={fields.subject} onChange={set("subject")} />
        </div>
        <div className="sm:col-span-2">
          <TextAreaField label={t("complaints.f.description")} required rows={5} value={v.description} maxLength={2000} error={fields.description} onChange={set("description")} />
        </div>
      </form>
    </Dialog>
  );
}
