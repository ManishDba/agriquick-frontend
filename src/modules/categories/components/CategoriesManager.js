"use client";

import { useEffect, useState } from "react";
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  Icon,
  PageHeader,
  Pagination,
  SegmentedControl,
  SkeletonRows,
  controlClass,
  useNotify,
} from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { useShops } from "@/modules/shops";
import { useI18n } from "@/i18n";
import { useCategories, useDeleteCategory, useSetCategoryStatus } from "../hooks/useCategoryQueries";
import CategoryFormDialog from "./CategoryFormDialog";
import CategoryDetailDialog from "./CategoryDetailDialog";
import { CategoryThumb, StatusBadge, TypeBadge } from "./CategoryBadges";

const PAGE_SIZE = 20;

// Categories list: khoj, filter (global/shop, status, upar wali), pagination + banana/badalna/dekhna.
// Shop admin ko backend global + apni hi deta hai; global par sirf "dekhna" aur "andar subcategory".
export default function CategoriesManager() {
  const { t } = useI18n();
  const { user: me } = useAuth();
  const notify = useNotify();
  const isPlatform = me.role.scope === "platform";

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [scope, setScope] = useState("all");
  const [shopId, setShopId] = useState("");
  const [rootOnly, setRootOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null); // null | { category? , defaults? }
  const [viewId, setViewId] = useState(null);
  const [deleting, setDeleting] = useState(null);

  // Type karte waqt har akshar par request nahi: 350ms ruk kar
  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(id);
  }, [searchInput]);

  const params = {
    search,
    status,
    scope,
    shopId: isPlatform && scope === "shop" ? shopId : "",
    parentId: rootOnly ? "root" : "",
    page,
    limit: PAGE_SIZE,
  };
  const categories = useCategories(params);
  const shops = useShops({ status: "active", limit: 100 }, { enabled: isPlatform });
  const setCategoryStatus = useSetCategoryStatus();
  const deleteCategory = useDeleteCategory();

  const list = categories.data?.categories || [];
  const hasFilters = Boolean(search || status || scope !== "all" || rootOnly);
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
    setRootOnly(false);
    setPage(1);
  };

  const toggleStatus = (c) =>
    setCategoryStatus.mutate(
      { id: c.id, status: c.status === "active" ? "inactive" : "active" },
      { onSuccess: () => notify.success(t("categories.statusChanged")), onError: notify.error }
    );

  const addSub = (parent) => {
    setViewId(null);
    setForm({ defaults: { parentId: parent.id, parentName: parent.name, shopId: parent.isGlobal ? "" : parent.shopId } });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("categories.title")}
        description={isPlatform ? t("categories.platformDescription") : t("categories.shopDescription")}
        actions={
          <Button icon="plus" onClick={() => setForm({})}>
            {t("categories.add")}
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
              placeholder={t("categories.searchPlaceholder")}
              className={`${controlClass} border-border pl-10`}
            />
          </label>
          <SegmentedControl
            label={t("categories.colType")}
            value={scope}
            onChange={filter(setScope)}
            options={[
              { value: "all", label: t("categories.scopeAll") },
              { value: "global", label: t("categories.scopeGlobal"), icon: "globe" },
              { value: "shop", label: isPlatform ? t("categories.scopeShop") : t("categories.scopeMine"), icon: "store" },
            ]}
          />
          {isPlatform && scope === "shop" && (
            <select
              aria-label={t("categories.scopeShop")}
              value={shopId}
              onChange={(e) => filter(setShopId)(e.target.value)}
              className={`${controlClass} border-border lg:w-48`}
            >
              <option value="">{t("categories.allShops")}</option>
              {(shops.data?.shops || []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}
          <select
            aria-label={t("categories.colStatus")}
            value={status}
            onChange={(e) => filter(setStatus)(e.target.value)}
            className={`${controlClass} border-border lg:w-44`}
          >
            <option value="">{t("categories.allStatuses")}</option>
            <option value="active">{t("categories.status.active")}</option>
            <option value="inactive">{t("categories.status.inactive")}</option>
          </select>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              checked={rootOnly}
              onChange={(e) => filter(setRootOnly)(e.target.checked)}
              className="h-4 w-4 accent-primary"
            />
            {t("categories.topLevelOnly")}
          </label>
        </div>

        {categories.error && (
          <div className="p-4">
            <ErrorBanner error={categories.error} onRetry={() => categories.refetch()} />
          </div>
        )}

        {categories.isPending ? (
          <SkeletonRows />
        ) : list.length === 0 && !categories.error ? (
          <EmptyState
            icon="folderTree"
            title={t("categories.emptyTitle")}
            message={hasFilters ? t("categories.emptyMessage") : t("categories.emptyStart")}
            action={
              hasFilters && (
                <Button size="sm" variant="secondary" onClick={clearFilters}>
                  {t("categories.clearFilters")}
                </Button>
              )
            }
          />
        ) : (
          <ul
            aria-busy={categories.isFetching}
            className={`divide-y divide-border ${categories.isPlaceholderData ? "opacity-60 transition-opacity" : ""}`}
          >
            {list.map((c) => (
              <CategoryRow
                key={c.id}
                category={c}
                onView={() => setViewId(c.id)}
                onEdit={() => setForm({ category: c })}
                onToggle={() => toggleStatus(c)}
                onDelete={() => setDeleting(c)}
                toggling={setCategoryStatus.isPending && setCategoryStatus.variables?.id === c.id}
              />
            ))}
          </ul>
        )}

        <Pagination pagination={categories.data?.pagination} onPageChange={setPage} disabled={categories.isPlaceholderData} />
      </section>

      <CategoryFormDialog
        open={form !== null}
        category={form?.category}
        defaults={form?.defaults}
        me={me}
        onClose={() => setForm(null)}
        onSaved={(saved, message) => {
          setForm(null);
          notify.success(message);
        }}
      />

      <CategoryDetailDialog
        categoryId={form ? null : viewId}
        onClose={() => setViewId(null)}
        onOpen={setViewId}
        onEdit={(c) => setForm({ category: c })}
        onAddSub={addSub}
      />

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        danger
        title={t("categories.confirmDeleteTitle")}
        message={t("categories.confirmDelete", { name: deleting?.name })}
        confirmLabel={t("categories.delete")}
        onConfirm={async () => {
          await deleteCategory.mutateAsync(deleting.id);
          notify.success(t("categories.deleted"));
        }}
      />
    </div>
  );
}

/** Ek row: badi screen par ek line, mobile par card jaisa (wrap hota hai) */
function CategoryRow({ category: c, onView, onEdit, onToggle, onDelete, toggling }) {
  const { t } = useI18n();
  const parents = c.path.slice(0, -1);
  return (
    <li className="flex flex-col gap-3 px-4 py-3 transition-colors hover:bg-surface-muted/40 md:flex-row md:items-center">
      <button type="button" onClick={onView} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <CategoryThumb category={c} />
        <span className="min-w-0">
          {parents.length > 0 && <span className="block truncate text-xs text-muted">{parents.join(" › ")} ›</span>}
          <span className="block truncate font-semibold">{c.name}</span>
          {c.childCount > 0 && (
            <span className="text-xs text-muted">{t("categories.subCount", { count: c.childCount })}</span>
          )}
        </span>
      </button>

      <div className="flex flex-wrap items-center gap-2 pl-[52px] md:pl-0">
        <TypeBadge category={c} />
        <StatusBadge status={c.status} />
        {!c.canEdit && <span className="text-xs text-muted">{t("categories.readOnly")}</span>}
      </div>

      <div className="flex flex-wrap gap-1 pl-[52px] md:justify-end md:pl-0">
        <Button size="sm" variant="ghost" icon="eye" onClick={onView}>
          {t("categories.view")}
        </Button>
        {c.canEdit && (
          <>
            <Button size="sm" variant="ghost" icon="edit" onClick={onEdit}>
              {t("categories.edit")}
            </Button>
            <Button size="sm" variant="ghost" icon="power" loading={toggling} onClick={onToggle}>
              {c.status === "active" ? t("categories.deactivate") : t("categories.activate")}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              icon="trash"
              className="text-danger hover:text-danger"
              onClick={onDelete}
              disabled={c.childCount > 0}
              title={c.childCount > 0 ? t("errors.CATEGORY_HAS_CHILDREN", { count: c.childCount }) : undefined}
            >
              {t("categories.delete")}
            </Button>
          </>
        )}
      </div>
    </li>
  );
}
