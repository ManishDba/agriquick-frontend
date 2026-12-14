"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Badge,
  Button,
  EmptyState,
  ErrorBanner,
  Icon,
  PageHeader,
  Pagination,
  SkeletonRows,
  controlClass,
  useNotify,
} from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { useI18n } from "@/i18n";
import { useUserFormOptions, useUsers } from "../hooks/useAccessQueries";
import { SCOPE_TONE, STATUS_TONE, formatDate, initials } from "../utils";
import UserFormDialog from "./UserFormDialog";
import UserDetailDialog from "./UserDetailDialog";

const PAGE_SIZE = 20;
const EMPTY_FILTERS = { roleKey: "", status: "", shopId: "" };

// Users ki list: khoj, filter, pagination + jodna/badalna/dekhna.
// Shop admin ko backend sirf apni shop ke users deta hai.
export default function UsersManager() {
  const { t } = useI18n();
  const { user: me, can } = useAuth();
  const canManage = can("user.manage");
  const isPlatform = me.role.scope === "platform";
  const roleFromUrl = useSearchParams().get("role") || ""; // jaise Admin panel > Shop admins

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(() => ({ ...EMPTY_FILTERS, roleKey: roleFromUrl }));
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null); // null | { user?: {...} }
  const [viewId, setViewId] = useState(null);
  const notify = useNotify();

  // Type karte waqt har akshar par request nahi: 350ms ruk kar
  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(id);
  }, [searchInput]);

  const params = { search, ...filters, page, limit: PAGE_SIZE };
  const users = useUsers(params);
  const options = useUserFormOptions();

  const setFilter = (key) => (e) => {
    setFilters((f) => ({ ...f, [key]: e.target.value }));
    setPage(1);
  };

  const hasFilters = search || Object.values(filters).some(Boolean);
  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setFilters(EMPTY_FILTERS);
    setPage(1);
  };

  const onSaved = (user, message) => {
    setForm(null);
    notify.success(message); // list/details TanStack Query apne aap taaza karta hai
    if (viewId === user.id) setViewId(null);
  };

  const list = users.data?.users || [];
  const roles = options.data?.roles || [];
  const shops = options.data?.shops || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("access.users.title")}
        description={t("access.users.description")}
        actions={
          canManage && (
            <Button icon="plus" onClick={() => setForm({})} disabled={!options.data}>
              {t("access.users.add")}
            </Button>
          )
        }
      />

      <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        {/* Filters */}
        <div className="grid gap-3 border-b border-border bg-surface-muted/60 p-4 md:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
          <label className="relative">
            <span className="sr-only">{t("common.search")}</span>
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t("access.users.searchPlaceholder")}
              className={`${controlClass} border-border pl-10`}
            />
          </label>
          <FilterSelect
            label={t("access.users.filterRole")}
            value={filters.roleKey}
            onChange={setFilter("roleKey")}
            allLabel={t("access.users.allRoles")}
            options={roles.map((r) => ({ value: r.key, label: r.name }))}
          />
          <FilterSelect
            label={t("access.users.filterStatus")}
            value={filters.status}
            onChange={setFilter("status")}
            allLabel={t("access.users.allStatuses")}
            options={["active", "inactive", "blocked"].map((s) => ({ value: s, label: t(`access.status.${s}`) }))}
          />
          {isPlatform && (
            <FilterSelect
              label={t("access.users.filterShop")}
              value={filters.shopId}
              onChange={setFilter("shopId")}
              allLabel={t("access.users.allShops")}
              options={shops.map((s) => ({ value: String(s.id), label: s.name }))}
            />
          )}
        </div>

        {users.error && (
          <div className="p-4">
            <ErrorBanner error={users.error} onRetry={() => users.refetch()} />
          </div>
        )}

        {users.isPending ? (
          <SkeletonRows />
        ) : list.length === 0 && !users.error ? (
          <EmptyState
            icon="users"
            title={t("access.users.emptyTitle")}
            message={hasFilters ? t("access.users.emptyMessage") : undefined}
            action={
              hasFilters && (
                <Button variant="secondary" size="sm" onClick={clearFilters}>
                  {t("access.users.clearFilters")}
                </Button>
              )
            }
          />
        ) : (
          <div aria-busy={users.isFetching} className={users.isPlaceholderData ? "opacity-60 transition-opacity" : ""}>
            <UsersTable users={list} me={me} canManage={canManage} onView={setViewId} onEdit={(u) => setForm({ user: u })} />
            <UsersCards users={list} me={me} onView={setViewId} />
          </div>
        )}

        <Pagination pagination={users.data?.pagination} onPageChange={setPage} disabled={users.isPlaceholderData} />
      </section>

      <UserFormDialog
        open={form !== null}
        user={form?.user}
        me={me}
        onClose={() => setForm(null)}
        onSaved={onSaved}
      />

      <UserDetailDialog
        userId={form ? null : viewId}
        me={me}
        canManage={canManage}
        onClose={() => setViewId(null)}
        onEdit={(u) => setForm({ user: u })}
        onChanged={(u, message) => notify.success(message)}
      />
    </div>
  );
}

function FilterSelect({ label, value, onChange, allLabel, options }) {
  return (
    <label>
      <span className="sr-only">{label}</span>
      <select value={value} onChange={onChange} aria-label={label} className={`${controlClass} border-border`}>
        <option value="">{allLabel}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function Avatar({ user }) {
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-tint text-xs font-semibold text-primary">
      {initials(user.name, user.email)}
    </span>
  );
}

function NameCell({ user, me }) {
  const { t } = useI18n();
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar user={user} />
      <div className="min-w-0">
        <p className="flex items-center gap-2 truncate font-semibold">
          <span className="truncate">{user.name || "-"}</span>
          {user.id === me.id && <Badge tone="info">{t("access.users.you")}</Badge>}
        </p>
        <p className="truncate text-xs text-muted">{user.email}</p>
      </div>
    </div>
  );
}

/** Badi screen: table */
function UsersTable({ users, me, canManage, onView, onEdit }) {
  const { t, locale } = useI18n();
  const th = "px-4 py-3 text-left text-xs font-semibold text-muted";
  return (
    <div className="hidden overflow-x-auto md:block">
      <table className="w-full border-collapse text-sm">
        <thead className="border-b border-border bg-surface-muted">
          <tr>
            <th scope="col" className={th}>{t("access.users.colUser")}</th>
            <th scope="col" className={th}>{t("access.users.colMobile")}</th>
            <th scope="col" className={th}>{t("access.users.colRole")}</th>
            <th scope="col" className={th}>{t("access.users.colShop")}</th>
            <th scope="col" className={th}>{t("access.users.colStatus")}</th>
            <th scope="col" className={`${th} hidden xl:table-cell`}>{t("access.users.colLastLogin")}</th>
            <th scope="col" className={`${th} text-right`}>{t("access.users.colActions")}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {users.map((u) => (
            <tr key={u.id} className="transition-colors hover:bg-surface-muted/50">
              <td className="max-w-72 px-4 py-3">
                <NameCell user={u} me={me} />
              </td>
              <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">{u.phone || "-"}</td>
              <td className="px-4 py-3">
                <Badge tone={SCOPE_TONE[u.role.scope]}>{u.role.name}</Badge>
              </td>
              <td className="px-4 py-3">{u.shop?.name || t("access.users.noShop")}</td>
              <td className="px-4 py-3">
                <Badge tone={STATUS_TONE[u.status]}>{t(`access.status.${u.status}`)}</Badge>
              </td>
              <td className="hidden whitespace-nowrap px-4 py-3 text-muted xl:table-cell">
                {formatDate(u.lastLoginAt, locale) || t("access.users.never")}
              </td>
              <td className="px-4 py-3">
                <div className="flex justify-end gap-1">
                  <Button size="sm" variant="ghost" icon="eye" onClick={() => onView(u.id)}>
                    {t("access.users.view")}
                  </Button>
                  {canManage && (
                    <Button size="sm" variant="ghost" icon="edit" onClick={() => onEdit(u)}>
                      {t("access.users.edit")}
                    </Button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Mobile: cards (poora card tap karne par details) */
function UsersCards({ users, me, onView }) {
  const { t } = useI18n();
  return (
    <ul className="divide-y divide-border md:hidden">
      {users.map((u) => (
        <li key={u.id}>
          <button
            type="button"
            onClick={() => onView(u.id)}
            className="flex w-full flex-col gap-2 px-4 py-3 text-left transition-colors hover:bg-surface-muted/50"
          >
            <NameCell user={u} me={me} />
            <span className="flex flex-wrap items-center gap-2 pl-12">
              <Badge tone={SCOPE_TONE[u.role.scope]}>{u.role.name}</Badge>
              <Badge tone={STATUS_TONE[u.status]}>{t(`access.status.${u.status}`)}</Badge>
              {u.shop && <span className="text-xs text-muted">{u.shop.name}</span>}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
