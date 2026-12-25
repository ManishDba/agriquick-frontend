"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CollapsibleFilters, Badge, Button, EmptyState, ErrorBanner, Icon, PageHeader, Pagination, SkeletonRows, controlClass, useNotify } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { ShopFilterSelect } from "@/modules/shops";
import { useI18n } from "@/i18n";
import { formatDate } from "@/lib/format";
import { useAuditLogs, useExportAudit } from "../hooks/useAudit";
import { ACTIONS, ACTION_ICON, ACTION_TONE, MODULES, auditHref } from "../config/auditOptions";

const PAGE_SIZE = 25;
const EMPTY = { action: "", module: "", from: "", to: "", shopId: "" };
const todayIst = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

// Activity / audit log: kisne, kab, kya badla (sirf padhna). Khoj, action / module / tareekh / shop filter, pages,
// CSV / PDF. Shop admin: apni shop; super admin: sab ya ek shop.
export default function AuditLogPage() {
  const { t, locale } = useI18n();
  const { user } = useAuth();
  const notify = useNotify();
  const isPlatform = user.role.scope === "platform";
  const [filters, setFilters] = useState(EMPTY);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const exporter = useExportAudit();

  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(id);
  }, [searchInput]);

  const params = { ...filters, search };
  const logs = useAuditLogs({ ...params, page, limit: PAGE_SIZE });
  const list = logs.data?.logs || [];
  const hasFilters = Boolean(search || Object.values(filters).some(Boolean));
  const badRange = filters.from && filters.to && filters.from > filters.to;

  const setFilter = (k) => (v) => {
    setFilters((f) => ({ ...f, [k]: v }));
    setPage(1);
  };
  const clear = () => {
    setFilters(EMPTY);
    setSearchInput("");
    setSearch("");
    setPage(1);
  };
  const select = (k, label, options) => (
    <select aria-label={label} value={filters[k]} onChange={(e) => setFilter(k)(e.target.value)} className={`${controlClass} border-border lg:w-40`}>
      <option value="">{label}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
  const doExport = (format) => exporter.mutate({ params, format }, { onError: (err) => notify.error(err) });

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("audit.title")}
        description={t(isPlatform ? "audit.descriptionPlatform" : "audit.description")}
        actions={
          <>
            <Button size="sm" variant="secondary" icon="download" disabled={badRange} loading={exporter.isPending && exporter.variables?.format === "csv"} onClick={() => doExport("csv")}>
              CSV
            </Button>
            <Button size="sm" icon="printer" disabled={badRange} loading={exporter.isPending && exporter.variables?.format === "pdf"} onClick={() => doExport("pdf")}>
              PDF
            </Button>
          </>
        }
      />
      <p className="flex items-center gap-2 text-xs text-muted">
        <Icon name="lock" size={14} />
        {t("audit.readOnly")}
      </p>

      <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        <div className="flex flex-col gap-3 border-b border-border bg-surface-muted/60 p-4 lg:flex-row lg:flex-wrap lg:items-end">
          <label className="relative min-w-0 flex-1 lg:min-w-56">
            <span className="sr-only">{t("common.search")}</span>
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input type="search" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder={t("audit.search")} className={`${controlClass} border-border pl-10`} />
          </label>
          <CollapsibleFilters>
          {isPlatform && <ShopFilterSelect value={filters.shopId} onChange={setFilter("shopId")} />}
          {select("action", t("audit.allActions"), ACTIONS.map((a) => ({ value: a, label: t(`audit.action.${a}`) })))}
          {select("module", t("audit.allModules"), MODULES.map((m) => ({ value: m, label: t(`audit.module.${m}`) })))}
          {["from", "to"].map((k) => (
            <label key={k} className="aq-field">
              <span className="aq-field-label">{t(`audit.${k}`)}</span>
              <input type="date" max={todayIst()} value={filters[k]} onChange={(e) => setFilter(k)(e.target.value)} className={`${controlClass} border-border`} />
            </label>
          ))}
          {hasFilters && (
            <Button size="sm" variant="ghost" onClick={clear}>
              {t("audit.clear")}
            </Button>
          )}
          </CollapsibleFilters>
        </div>
        {badRange && <p className="px-4 pt-3 text-xs font-semibold text-danger">{t("errors.RANGE_INVALID")}</p>}

        {logs.error && (
          <div className="p-4">
            <ErrorBanner error={logs.error} onRetry={() => logs.refetch()} />
          </div>
        )}
        {logs.isPending ? (
          <SkeletonRows />
        ) : !list.length && !logs.error ? (
          <EmptyState icon="history" title={t("audit.emptyTitle")} message={t(hasFilters ? "audit.emptyFiltered" : "audit.emptyMessage")} />
        ) : (
          <ul aria-busy={logs.isFetching} className={`divide-y divide-border ${logs.isPlaceholderData ? "opacity-60 transition-opacity" : ""}`}>
            {list.map((l) => (
              <li key={l.id}>
                <Link href={auditHref.details(l.id)} className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-surface-muted/60">
                  <span aria-hidden className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-muted text-muted">
                    <Icon name={ACTION_ICON[l.action] || "history"} size={16} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <Badge tone={ACTION_TONE[l.action]}>{t(`audit.action.${l.action}`)}</Badge>
                      <Badge tone="neutral">{t(`audit.module.${l.module}`)}</Badge>
                      {l.entity && (
                        <span className="font-mono text-xs text-muted">
                          {l.entity}
                          {l.recordId && ` #${l.recordId}`}
                        </span>
                      )}
                    </span>
                    <span className="mt-1 block truncate text-sm">{l.summary}</span>
                    <span className="block truncate text-xs text-muted">
                      {formatDate(l.createdAt, locale, true)} · {l.user ? `${l.user.name || `#${l.user.id}`}${l.user.role ? ` (${t(`dashboard.role.${l.user.role}`)})` : ""}` : t("audit.system")}
                      {isPlatform && l.shopId && ` · ${t("audit.shop", { id: l.shopId })}`}
                      {l.ip && <span className="font-mono"> · {l.ip}</span>}
                    </span>
                  </span>
                  <Icon name="chevronRight" size={16} className="mt-2 shrink-0 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Pagination pagination={logs.data?.pagination} onPageChange={setPage} disabled={logs.isPlaceholderData} />
      </section>
    </div>
  );
}
