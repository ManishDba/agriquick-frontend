"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
import { useShops } from "../hooks/useShopQueries";
import ShopAvatar from "./ShopAvatar";
import ShopDetails from "./ShopDetails";
import ShopFormDialog from "./ShopFormDialog";

const PAGE_SIZE = 20;
const STATUS_TONE = { active: "success", inactive: "neutral", suspended: "danger" };
export const shopDetailsHref = (id) => `/dashboard/shops/details?id=${id}`;

// /dashboard/shops: platform admin -> saari shops ki list; shop admin -> seedha apni shop
export default function ShopsManager() {
  const { user } = useAuth();
  if (user.role.scope !== "platform") return <ShopDetails shopId={user.shopId} />;
  return <ShopsList />;
}

function ShopsList() {
  const { t } = useI18n();
  const { can } = useAuth();
  const router = useRouter();
  const notify = useNotify();
  const canCreate = can("shop.manage");

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(null);

  // Type karte waqt har akshar par request nahi: 350ms ruk kar
  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(id);
  }, [searchInput]);

  const shops = useShops({ search, status, page, limit: PAGE_SIZE });
  const list = shops.data?.shops || [];
  const hasFilters = Boolean(search || status);

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setStatus("");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("shops.list.title")}
        description={t("shops.list.description")}
        actions={
          canCreate && (
            <Button icon="plus" onClick={() => setCreating(true)}>
              {t("shops.list.add")}
            </Button>
          )
        }
      />

      <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        <div className="grid gap-3 border-b border-border bg-surface-muted/60 p-4 sm:grid-cols-[minmax(0,1fr)_200px]">
          <label className="relative">
            <span className="sr-only">{t("common.search")}</span>
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t("shops.list.searchPlaceholder")}
              className={`${controlClass} border-border pl-10`}
            />
          </label>
          <select
            aria-label={t("shops.list.colStatus")}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className={`${controlClass} border-border`}
          >
            <option value="">{t("shops.list.allStatuses")}</option>
            <option value="active">{t("shops.status.active")}</option>
            <option value="inactive">{t("shops.status.inactive")}</option>
            <option value="suspended">{t("shops.status.suspended")}</option>
          </select>
        </div>

        {shops.error && (
          <div className="p-4">
            <ErrorBanner error={shops.error} onRetry={() => shops.refetch()} />
          </div>
        )}

        {shops.isPending ? (
          <SkeletonRows />
        ) : list.length === 0 && !shops.error ? (
          <EmptyState
            icon="store"
            title={t("shops.list.emptyTitle")}
            message={hasFilters ? t("shops.list.emptyMessage") : undefined}
            action={
              hasFilters && (
                <Button size="sm" variant="secondary" onClick={clearFilters}>
                  {t("shops.list.clearFilters")}
                </Button>
              )
            }
          />
        ) : (
          <div className={shops.isPlaceholderData ? "opacity-60 transition-opacity" : ""} aria-busy={shops.isFetching}>
            <ShopsTable shops={list} canEdit={can("shop.update")} onEdit={setEditing} />
            <ShopsCards shops={list} />
          </div>
        )}

        <Pagination pagination={shops.data?.pagination} onPageChange={setPage} disabled={shops.isPlaceholderData} />
      </section>

      <ShopFormDialog
        open={creating || editing !== null}
        shop={editing}
        canEditSlug
        onClose={() => {
          setCreating(false);
          setEditing(null);
        }}
        onSaved={(shop, message) => {
          notify.success(message);
          setEditing(null);
          if (creating) {
            setCreating(false);
            router.push(shopDetailsHref(shop.id)); // nayi shop: aage admin jodna hai
          }
        }}
      />
    </div>
  );
}

function ShopName({ shop }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <ShopAvatar shop={shop} size={40} />
      <div className="min-w-0">
        <p className="truncate font-semibold">{shop.name}</p>
        <p className="truncate font-mono text-xs text-muted">{shop.slug}</p>
      </div>
    </div>
  );
}

const location = (shop) => [shop.city, shop.state].filter(Boolean).join(", ") || "-";

function ShopsTable({ shops, canEdit, onEdit }) {
  const { t } = useI18n();
  const th = "px-4 py-3 text-left text-xs font-semibold text-muted";
  return (
    <div className="hidden overflow-x-auto md:block">
      <table className="w-full border-collapse text-sm">
        <thead className="border-b border-border bg-surface-muted">
          <tr>
            <th scope="col" className={th}>{t("shops.list.colShop")}</th>
            <th scope="col" className={th}>{t("shops.list.colOwner")}</th>
            <th scope="col" className={th}>{t("shops.list.colLocation")}</th>
            <th scope="col" className={`${th} text-right`}>{t("shops.list.colTeam")}</th>
            <th scope="col" className={`${th} hidden text-right lg:table-cell`}>{t("shops.list.colCustomers")}</th>
            <th scope="col" className={th}>{t("shops.list.colStatus")}</th>
            <th scope="col" className={`${th} text-right`}>{t("shops.list.colActions")}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {shops.map((s) => (
            <tr key={s.id} className="transition-colors hover:bg-surface-muted/50">
              <td className="max-w-72 px-4 py-3">
                <ShopName shop={s} />
              </td>
              <td className="px-4 py-3">
                <p className="font-medium">{s.ownerName || "-"}</p>
                {s.phone && <p className="font-mono text-xs text-muted">{s.phone}</p>}
              </td>
              <td className="px-4 py-3">{location(s)}</td>
              <td className="px-4 py-3 text-right font-mono tabular-nums">{s.teamCount}</td>
              <td className="hidden px-4 py-3 text-right font-mono tabular-nums lg:table-cell">{s.customerCount}</td>
              <td className="px-4 py-3">
                <Badge tone={STATUS_TONE[s.status]}>{t(`shops.status.${s.status}`)}</Badge>
              </td>
              <td className="px-4 py-3">
                <div className="flex justify-end gap-1">
                  <Link
                    href={shopDetailsHref(s.id)}
                    className="inline-flex items-center gap-1.5 rounded-theme px-2.5 py-1.5 text-xs font-semibold text-muted transition-colors hover:bg-surface-muted hover:text-text"
                  >
                    <Icon name="eye" size={14} />
                    {t("shops.list.view")}
                  </Link>
                  {canEdit && (
                    <Button size="sm" variant="ghost" icon="edit" onClick={() => onEdit(s)}>
                      {t("shops.list.edit")}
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

function ShopsCards({ shops }) {
  const { t } = useI18n();
  return (
    <ul className="divide-y divide-border md:hidden">
      {shops.map((s) => (
        <li key={s.id}>
          <Link href={shopDetailsHref(s.id)} className="flex flex-col gap-2 px-4 py-3 transition-colors hover:bg-surface-muted/50">
            <ShopName shop={s} />
            <span className="flex flex-wrap items-center gap-2 pl-[52px] text-xs text-muted">
              <Badge tone={STATUS_TONE[s.status]}>{t(`shops.status.${s.status}`)}</Badge>
              <span className="flex items-center gap-1">
                <Icon name="mapPin" size={12} />
                {location(s)}
              </span>
              <span className="flex items-center gap-1">
                <Icon name="users" size={12} />
                {s.teamCount}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
