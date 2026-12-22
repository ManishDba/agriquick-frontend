"use client";

import { useEffect, useState } from "react";
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  Icon,
  OwnerBadge,
  PageHeader,
  Pagination,
  SkeletonRows,
  StatusBadge,
  Thumb,
  controlClass,
  useNotify,
} from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { ShopScopeFilter } from "@/modules/shops";
import { useI18n } from "@/i18n";
import { useBrands, useDeleteBrand, useSetBrandStatus } from "../hooks/useBrandQueries";
import BrandFormDialog from "./BrandFormDialog";

const PAGE_SIZE = 24;

// Brands: card grid (reference "Categories & Brands" jaisa), khoj, filter, pagination.
// Shop admin ko backend global + apne hi deta hai; global par badalne ka button nahi.
export default function BrandsManager() {
  const { t } = useI18n();
  const { user: me } = useAuth();
  const notify = useNotify();
  const isPlatform = me.role.scope === "platform";

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [scope, setScope] = useState("all");
  const [shopId, setShopId] = useState("");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null); // null | { brand? }
  const [deleting, setDeleting] = useState(null);

  // Type karte waqt har akshar par request nahi: 350ms ruk kar
  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(id);
  }, [searchInput]);

  const brands = useBrands({
    search,
    status,
    scope,
    shopId: isPlatform && scope === "shop" ? shopId : "",
    page,
    limit: PAGE_SIZE,
  });
  const setBrandStatus = useSetBrandStatus();
  const deleteBrand = useDeleteBrand();

  const list = brands.data?.brands || [];
  const hasFilters = Boolean(search || status || scope !== "all");
  const filter = (setter) => (value) => {
    setter(value);
    setPage(1);
  };
  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setStatus("");
    setScope("all");
    setShopId("");
    setPage(1);
  };

  const toggleStatus = (b) =>
    setBrandStatus.mutate(
      { id: b.id, status: b.status === "active" ? "inactive" : "active" },
      { onSuccess: () => notify.success(t("brands.statusChanged")), onError: notify.error }
    );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("brands.title")}
        description={isPlatform ? t("brands.platformDescription") : t("brands.shopDescription")}
        actions={
          <Button icon="plus" onClick={() => setForm({})}>
            {t("brands.add")}
          </Button>
        }
      />

      <div className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4 shadow-card lg:flex-row lg:flex-wrap lg:items-center">
        <label className="relative min-w-0 flex-1 lg:min-w-64">
          <span className="sr-only">{t("common.search")}</span>
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={t("brands.searchPlaceholder")}
            className={`${controlClass} border-border pl-10`}
          />
        </label>
        <ShopScopeFilter
          scope={scope}
          onScopeChange={filter(setScope)}
          shopId={shopId}
          onShopChange={filter(setShopId)}
          isPlatform={isPlatform}
        />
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
      </div>

      {brands.error && <ErrorBanner error={brands.error} onRetry={() => brands.refetch()} />}

      {brands.isPending ? (
        <div className="rounded-card border border-border bg-surface">
          <SkeletonRows rows={4} />
        </div>
      ) : list.length === 0 && !brands.error ? (
        <div className="rounded-card border border-border bg-surface">
          <EmptyState
            icon="badgeCheck"
            title={t("brands.emptyTitle")}
            message={hasFilters ? t("brands.emptyMessage") : t("brands.emptyStart")}
            action={
              hasFilters && (
                <Button size="sm" variant="secondary" onClick={clearFilters}>
                  {t("brands.clearFilters")}
                </Button>
              )
            }
          />
        </div>
      ) : (
        <ul
          aria-busy={brands.isFetching}
          className={`grid gap-4 sm:grid-cols-2 xl:grid-cols-3 ${brands.isPlaceholderData ? "opacity-60 transition-opacity" : ""}`}
        >
          {list.map((b) => (
            <BrandCard
              key={b.id}
              brand={b}
              onEdit={() => setForm({ brand: b })}
              onToggle={() => toggleStatus(b)}
              onDelete={() => setDeleting(b)}
              toggling={setBrandStatus.isPending && setBrandStatus.variables?.id === b.id}
            />
          ))}
        </ul>
      )}

      <div className="overflow-hidden rounded-card border border-border bg-surface empty:hidden">
        <Pagination pagination={brands.data?.pagination} onPageChange={setPage} disabled={brands.isPlaceholderData} />
      </div>

      <BrandFormDialog
        open={form !== null}
        brand={form?.brand}
        me={me}
        onClose={() => setForm(null)}
        onSaved={(saved, message) => {
          setForm(null);
          notify.success(message);
        }}
      />

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        danger
        title={t("brands.confirmDeleteTitle")}
        message={t("brands.confirmDelete", { name: deleting?.name })}
        confirmLabel={t("brands.delete")}
        onConfirm={async () => {
          await deleteBrand.mutateAsync(deleting.id);
          notify.success(t("brands.deleted"));
        }}
      />
    </div>
  );
}

function BrandCard({ brand: b, onEdit, onToggle, onDelete, toggling }) {
  const { t } = useI18n();
  return (
    <li className={`flex flex-col rounded-card border border-border bg-surface p-4 shadow-card ${b.status === "inactive" ? "opacity-75" : ""}`}>
      <div className="flex items-start gap-3">
        <Thumb url={b.logoUrl} icon="badgeCheck" size={56} fit="contain" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-heading text-lg font-semibold sm:text-base">{b.name}</h2>
          <div className="mt-1 flex flex-wrap gap-1.5">
            <OwnerBadge record={b} />
            <StatusBadge status={b.status} />
          </div>
        </div>
      </div>
      {b.description && <p className="mt-3 line-clamp-2 text-sm text-muted">{b.description}</p>}

      <div className="mt-auto flex flex-wrap items-center gap-1 pt-3">
        {b.canEdit ? (
          <>
            <Button size="sm" variant="ghost" icon="edit" onClick={onEdit}>
              {t("brands.edit")}
            </Button>
            <Button size="sm" variant="ghost" icon="power" loading={toggling} onClick={onToggle}>
              {b.status === "active" ? t("brands.deactivate") : t("brands.activate")}
            </Button>
            <Button size="sm" variant="ghost" icon="trash" className="text-danger hover:text-danger" onClick={onDelete}>
              {t("brands.delete")}
            </Button>
          </>
        ) : (
          <span className="flex items-center gap-1 text-xs text-muted">
            <Icon name="lock" size={12} />
            {t("common.readOnly")}
          </span>
        )}
      </div>
    </li>
  );
}
