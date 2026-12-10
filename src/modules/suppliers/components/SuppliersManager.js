"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Button,
  EmptyState,
  ErrorBanner,
  Icon,
  PageHeader,
  Pagination,
  SkeletonRows,
  StatusBadge,
  controlClass,
  useNotify,
} from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { ShopFilterSelect } from "@/modules/shops";
import { useI18n } from "@/i18n";
import { formatMoney } from "@/lib/format";
import { useSuppliers } from "../hooks/useSupplierQueries";
import SupplierFormDialog from "./SupplierFormDialog";
import SupplierStatusButton from "./SupplierStatusButton";

const PAGE_SIZE = 20;
export const supplierDetailsHref = (id) => `/dashboard/suppliers/details?id=${id}`;

// Suppliers list: khoj, status/shop/"baaki wale" filter, pagination, banana/badalna.
// Shop admin ko backend sirf apni shop ke deta hai.
export default function SuppliersManager() {
  const { t, locale } = useI18n();
  const { user: me } = useAuth();
  const notify = useNotify();
  const isPlatform = me.role.scope === "platform";

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [shopId, setShopId] = useState("");
  const [outstanding, setOutstanding] = useState(false);
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null); // null | { supplier? }

  // Type karte waqt har akshar par request nahi: 350ms ruk kar
  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(id);
  }, [searchInput]);

  const suppliers = useSuppliers({ search, status, shopId: isPlatform ? shopId : "", outstanding, page, limit: PAGE_SIZE });
  const list = suppliers.data?.suppliers || [];
  const hasFilters = Boolean(search || status || shopId || outstanding);
  const filter = (setter) => (value) => {
    setter(value);
    setPage(1);
  };
  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setStatus("");
    setShopId("");
    setOutstanding(false);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("suppliers.title")}
        description={isPlatform ? t("suppliers.platformDescription") : t("suppliers.shopDescription")}
        actions={
          <Button icon="plus" onClick={() => setForm({})}>
            {t("suppliers.add")}
          </Button>
        }
      />

      <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        <div className="flex flex-col gap-3 border-b border-border bg-surface-muted/60 p-4 lg:flex-row lg:flex-wrap lg:items-center">
          <label className="relative min-w-0 flex-1 lg:min-w-64">
            <span className="sr-only">{t("common.search")}</span>
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t("suppliers.searchPlaceholder")}
              className={`${controlClass} border-border pl-10`}
            />
          </label>
          {isPlatform && <ShopFilterSelect value={shopId} onChange={filter(setShopId)} />}
          <select
            aria-label={t("common.allStatuses")}
            value={status}
            onChange={(e) => filter(setStatus)(e.target.value)}
            className={`${controlClass} border-border lg:w-44`}
          >
            <option value="">{t("common.allStatuses")}</option>
            <option value="active">{t("common.active")}</option>
            <option value="inactive">{t("common.inactive")}</option>
          </select>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              checked={outstanding}
              onChange={(e) => filter(setOutstanding)(e.target.checked)}
              className="h-4 w-4 accent-primary"
            />
            {t("suppliers.outstandingOnly")}
          </label>
        </div>

        {suppliers.error && (
          <div className="p-4">
            <ErrorBanner error={suppliers.error} onRetry={() => suppliers.refetch()} />
          </div>
        )}

        {suppliers.isPending ? (
          <SkeletonRows />
        ) : list.length === 0 && !suppliers.error ? (
          <EmptyState
            icon="truck"
            title={t("suppliers.emptyTitle")}
            message={hasFilters ? t("suppliers.emptyMessage") : t("suppliers.emptyStart")}
            action={
              hasFilters && (
                <Button size="sm" variant="secondary" onClick={clearFilters}>
                  {t("suppliers.clearFilters")}
                </Button>
              )
            }
          />
        ) : (
          <div className={suppliers.isPlaceholderData ? "opacity-60 transition-opacity" : ""} aria-busy={suppliers.isFetching}>
            {/* Badi screen: table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-sm">
                <thead className="border-b border-border bg-surface-muted">
                  <tr>
                    {["colSupplier", "colMobile", "colCity", "colOutstanding", "colStatus", "colActions"].map((k) => (
                      <th
                        key={k}
                        scope="col"
                        className={`px-4 py-3 text-xs font-semibold text-muted ${
                          k === "colOutstanding" || k === "colActions" ? "text-right" : "text-left"
                        }`}
                      >
                        {t(`suppliers.${k}`)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {list.map((s) => (
                    <tr key={s.id} className="transition-colors hover:bg-surface-muted/50">
                      <td className="max-w-72 px-4 py-3">
                        <Link href={supplierDetailsHref(s.id)} className="block truncate font-semibold hover:text-primary">
                          {s.name}
                        </Link>
                        <p className="truncate text-xs text-muted">
                          {[s.contactPerson, isPlatform && s.shop?.name].filter(Boolean).join(" · ") || "-"}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">{s.phone}</td>
                      <td className="px-4 py-3">{s.city || "-"}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Outstanding value={s.balance.outstanding} locale={locale} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={s.status} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <Link
                            href={supplierDetailsHref(s.id)}
                            className="inline-flex items-center gap-1.5 rounded-theme px-2.5 py-1.5 text-xs font-semibold text-muted transition-colors hover:bg-surface-muted hover:text-text"
                          >
                            <Icon name="eye" size={14} />
                            {t("suppliers.view")}
                          </Link>
                          <Button size="sm" variant="ghost" icon="edit" onClick={() => setForm({ supplier: s })}>
                            {t("suppliers.edit")}
                          </Button>
                          <SupplierStatusButton supplier={s} size="sm" variant="ghost" />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile: cards */}
            <ul className="divide-y divide-border md:hidden">
              {list.map((s) => (
                <li key={s.id}>
                  <Link href={supplierDetailsHref(s.id)} className="flex items-start justify-between gap-3 px-4 py-3 hover:bg-surface-muted/50">
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{s.name}</span>
                      <span className="block truncate text-xs text-muted">
                        <span className="font-mono">{s.phone}</span>
                        {s.city && ` · ${s.city}`}
                      </span>
                      <span className="mt-1 inline-block">
                        <StatusBadge status={s.status} />
                      </span>
                    </span>
                    <Outstanding value={s.balance.outstanding} locale={locale} />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        <Pagination pagination={suppliers.data?.pagination} onPageChange={setPage} disabled={suppliers.isPlaceholderData} />
      </section>

      <SupplierFormDialog
        open={form !== null}
        supplier={form?.supplier}
        me={me}
        onClose={() => setForm(null)}
        onSaved={(saved, message) => {
          setForm(null);
          notify.success(message);
        }}
      />
    </div>
  );
}

/** Baaki rakam: > 0 laal (dena hai), 0 halka */
export function Outstanding({ value, locale, className = "" }) {
  return (
    <span className={`font-mono text-sm font-semibold tabular-nums ${value > 0 ? "text-danger" : "text-muted"} ${className}`}>
      {formatMoney(value, locale)}
    </span>
  );
}
