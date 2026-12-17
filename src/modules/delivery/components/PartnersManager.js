"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CollapsibleFilters, Badge, Button, EmptyState, ErrorBanner, Icon, PageHeader, Pagination, SkeletonRows, controlClass } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { ShopFilterSelect } from "@/modules/shops";
import { useI18n } from "@/i18n";
import { initials } from "@/lib/format";
import { usePartners } from "../hooks/useDeliveryQueries";
import { ACCOUNT_STATUSES, ACCOUNT_TONE, AVAILABILITY, AVAILABILITY_TONE, VERIFICATION, VERIFICATION_TONE } from "../config/deliveryOptions";
import { deliveryHref } from "../config/navigation";

const PAGE_SIZE = 20;
const EMPTY = { status: "", availability: "", verification: "", shopId: "" };

/** Partner ki photo ya naam ke akshar */
export function PartnerAvatar({ partner, size = 44 }) {
  const style = { width: size, height: size };
  return partner.photoUrl ? (
    // eslint-disable-next-line @next/next/no-img-element -- upload ki hui photo (storage URL)
    <img src={partner.photoUrl} alt="" width={size} height={size} style={style} className="shrink-0 rounded-full border border-border object-cover" />
  ) : (
    <span aria-hidden style={style} className="flex shrink-0 items-center justify-center rounded-full bg-surface-tint text-sm font-semibold text-primary">
      {initials(partner.name, partner.email)}
    </span>
  );
}

// Delivery partners: shop admin apni shop ke, platform sab (shop chun kar). Khoj (naam, mobile, email, gaadi),
// account / availability / verification filter, availability ki ginti.
export default function PartnersManager() {
  const { t } = useI18n();
  const { user: me } = useAuth();
  const isPlatform = me.role.scope === "platform";
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(EMPTY);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(id);
  }, [searchInput]);

  const partners = usePartners({ search, ...filters, page, limit: PAGE_SIZE });
  const list = partners.data?.partners || [];
  const counts = partners.data?.availability;
  const hasFilters = Boolean(search || Object.values(filters).some(Boolean));
  const setFilter = (key) => (value) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };
  const clear = () => {
    setSearchInput("");
    setSearch("");
    setFilters(EMPTY);
    setPage(1);
  };
  const select = (key, allLabel, options) => (
    <select aria-label={allLabel} value={filters[key]} onChange={(e) => setFilter(key)(e.target.value)} className={`${controlClass} border-border lg:w-40`}>
      <option value="">{allLabel}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("delivery.title")}
        description={t("delivery.description")}
        actions={
          <Link href={deliveryHref.create} className="inline-flex items-center gap-1.5 rounded-theme bg-primary px-2.5 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-secondary hover:text-secondary-foreground">
            <Icon name="userPlus" size={14} />
            {t("delivery.add")}
          </Link>
        }
      />

      {counts && (
        <div className="flex flex-wrap gap-2" aria-label={t("delivery.availabilityCounts")}>
          {AVAILABILITY.map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => setFilter("availability")(filters.availability === a ? "" : a)}
              aria-pressed={filters.availability === a}
              className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-semibold ${filters.availability === a ? "border-primary bg-surface-tint" : "border-border bg-surface"}`}
            >
              <Badge tone={AVAILABILITY_TONE[a]}>{t(`delivery.availability.${a}`)}</Badge>
              <span className="font-mono tabular-nums">{counts[a]}</span>
            </button>
          ))}
        </div>
      )}

      <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        <div className="flex flex-col gap-3 border-b border-border bg-surface-muted/60 p-4 lg:flex-row lg:flex-wrap lg:items-center">
          <label className="relative min-w-0 flex-1 lg:min-w-56">
            <span className="sr-only">{t("common.search")}</span>
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input type="search" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder={t("delivery.search")} className={`${controlClass} border-border pl-10`} />
          </label>
          <CollapsibleFilters>
          {isPlatform && <ShopFilterSelect value={filters.shopId} onChange={setFilter("shopId")} />}
          {select("verification", t("delivery.allVerification"), VERIFICATION.map((v) => ({ value: v, label: t(`delivery.verification.${v}`) })))}
          {select("status", t("delivery.allStatuses"), ACCOUNT_STATUSES.map((v) => ({ value: v, label: t(`delivery.account.${v}`) })))}
          </CollapsibleFilters>
        </div>
        {partners.error && (
          <div className="p-4">
            <ErrorBanner error={partners.error} onRetry={() => partners.refetch()} />
          </div>
        )}
        {partners.isPending ? (
          <SkeletonRows />
        ) : list.length === 0 && !partners.error ? (
          <EmptyState
            icon="truck"
            title={t("delivery.emptyTitle")}
            message={hasFilters ? t("delivery.emptyFiltered") : t("delivery.emptyMessage")}
            action={hasFilters && <Button size="sm" variant="secondary" onClick={clear}>{t("delivery.clearFilters")}</Button>}
          />
        ) : (
          <ul aria-busy={partners.isFetching} className={`divide-y divide-border ${partners.isPlaceholderData ? "opacity-60 transition-opacity" : ""}`}>
            {list.map((p) => (
              <li key={p.id}>
                <Link href={deliveryHref.details(p.id)} className="flex flex-col gap-2 px-4 py-3 transition-colors hover:bg-surface-muted/40 sm:flex-row sm:items-center sm:gap-4">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <PartnerAvatar partner={p} />
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-semibold">{p.name}</span>
                        <Badge tone={AVAILABILITY_TONE[p.availability]}>{t(`delivery.availability.${p.availability}`)}</Badge>
                        <Badge tone={VERIFICATION_TONE[p.verificationStatus]}>{t(`delivery.verification.${p.verificationStatus}`)}</Badge>
                        {p.status !== "active" && <Badge tone={ACCOUNT_TONE[p.status]}>{t(`delivery.account.${p.status}`)}</Badge>}
                      </p>
                      <p className="truncate text-xs text-muted">
                        <span className="font-mono">{p.phone || "-"}</span>
                        {p.vehicleNumber && <span> · {t(`delivery.vehicle.${p.vehicleType || "other"}`)} <span className="font-mono">{p.vehicleNumber}</span></span>}
                        {isPlatform && p.shop && <span> · {p.shop.name}</span>}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-4 text-xs text-muted sm:text-right">
                    <span>
                      <span className="block font-mono text-sm font-semibold text-text tabular-nums">{p.stats.active}</span>
                      {t("delivery.stats.active")}
                    </span>
                    <span>
                      <span className="block font-mono text-sm font-semibold text-text tabular-nums">{p.stats.delivered}</span>
                      {t("delivery.stats.delivered")}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Pagination pagination={partners.data?.pagination} onPageChange={setPage} disabled={partners.isPlaceholderData} />
      </section>
    </div>
  );
}
