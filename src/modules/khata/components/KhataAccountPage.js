"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BackLink, Badge, Button, EmptyState, ErrorBanner, Icon, Pagination, SkeletonRows, controlClass, useNotify } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { orderHref } from "@/modules/orders/config/navigation";
import { useI18n } from "@/i18n";
import { formatDate, formatMoney, initials } from "@/lib/format";
import PayDuesButton from "@/modules/collections/components/PayDuesButton";
import { useKhataAccount, useKhataEntries, useKhataStatement } from "../hooks/useKhataQueries";
import { khataHref } from "../config/navigation";
import { AccountFormDialog, EntryDialog, ReverseDialog } from "./KhataDialogs";
import { BalanceBadge } from "./KhataDashboard";

/** /dashboard/khata/account?id=5 (useSearchParams -> page Suspense mein) */
export default function KhataAccountPage() {
  const { t } = useI18n();
  const id = Number(useSearchParams().get("id"));
  if (!Number.isInteger(id) || id < 1) return <EmptyState icon="book" title={t("errors.KHATA_NOT_FOUND")} />;
  return <AccountLedger key={id} accountId={id} />;
}

function AccountLedger({ accountId }) {
  const { t, locale } = useI18n();
  const { user: me, can } = useAuth();
  const { data: account, error, isPending, refetch } = useKhataAccount(accountId);
  const [dialog, setDialog] = useState(null); // { type: "entry", kind } | { type: "edit" } | { type: "reverse", entry }

  if (isPending) return <SkeletonRows rows={6} />;
  if (error) return <ErrorBanner error={error} onRetry={() => refetch()} />;

  const manage = can("khata.manage");
  const isCustomer = me.role.scope === "self";
  const b = account.balance;
  const money = (v) => formatMoney(v, locale);

  return (
    <div className="space-y-6">
      <BackLink href={khataHref.list}>{t(isCustomer ? "khata.titleMine" : "khata.title")}</BackLink>

      <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <h1 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">{t(isCustomer ? "khata.account.myLedger" : "khata.account.ledgerTitle")}</h1>
        {manage && (
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon="plus" disabled={account.status !== "active"} onClick={() => setDialog({ type: "entry", kind: "udhar" })}>
              {t("khata.actions.udhar")}
            </Button>
            <Button icon="wallet" onClick={() => setDialog({ type: "entry", kind: "payment" })}>
              {t("khata.actions.payment")}
            </Button>
            <Button variant="secondary" icon="edit" onClick={() => setDialog({ type: "entry", kind: "adjustment" })}>
              {t("khata.actions.adjustment")}
            </Button>
            <Button variant="ghost" icon="settings" aria-label={t("khata.actions.edit")} onClick={() => setDialog({ type: "edit" })}>
              <span className="hidden xl:inline">{t("khata.actions.edit")}</span>
            </Button>
          </div>
        )}
      </header>

      {/* Stitch (khata ledger): baayen customer, daayen hisaab */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="rounded-card border border-border bg-surface p-5 shadow-card lg:col-span-5">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary font-heading text-xl font-bold text-primary-foreground">
              {initials(account.name)}
            </span>
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 font-heading text-lg font-semibold sm:text-xl">
                <span className="truncate">{account.name}</span>
                <BalanceBadge balance={b} />
                {account.status === "inactive" && <Badge>{t("khata.closed")}</Badge>}
              </p>
              {account.phone && <p className="font-mono text-sm text-muted">{account.phone}</p>}
            </div>
          </div>
          <dl className="mt-4 space-y-1.5 border-t border-border pt-4 text-sm">
            {account.village && <Fact label={t("khata.account.village")} value={account.village} />}
            {account.address && <Fact label={t("khata.account.address")} value={account.address} />}
            {isCustomer && account.shop?.name && <Fact label={t("khata.account.shop")} value={account.shop.name} />}
            <Fact label={t("khata.account.customerSince")} value={formatDate(account.createdAt, locale)} />
            <Fact label={t("khata.account.creditDaysLabel")} value={t("khata.account.creditDays", { days: account.creditDays })} />
          </dl>
          {account.customer && !isCustomer && (
            <p className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary">
              <Icon name="badgeCheck" size={14} />
              {t("khata.account.appCustomer")}
            </p>
          )}
        </section>

        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
          <Card label={t("khata.balance.totalUdhar")} value={money(b.totalDebit)} />
          <Card label={t("khata.balance.totalPaid")} value={money(b.totalCredit)} tone="text-success" sub={b.lastPaymentDate ? t("khata.list.lastPaid", { date: formatDate(b.lastPaymentDate, locale) }) : null} />
          <Card
            label={t(b.advance > 0 ? "khata.balance.advance" : "khata.balance.outstanding")}
            value={money(b.advance > 0 ? b.advance : b.outstanding)}
            tone={b.outstanding > 0 ? "text-danger" : "text-success"}
            highlight={b.outstanding > 0}
            action={isCustomer && b.outstanding > 0 && <PayDuesButton accountId={account.id} />}
            sub={b.nextDueDate ? t("khata.balance.nextDue", { date: formatDate(b.nextDueDate, locale) }) : null}
          />
          <Card
            label={t("khata.balance.overdue")}
            value={money(b.overdue)}
            tone={b.overdue > 0 ? "text-danger" : ""}
            sub={b.overdue > 0 ? t("khata.balance.overdueSince", { date: formatDate(b.overdueSince, locale), days: b.overdueDays }) : t("khata.balance.noOverdue")}
          />
        </dl>
      </div>

      <Ledger account={account} manage={manage} onReverse={(entry) => setDialog({ type: "reverse", entry })} />

      {dialog?.type === "entry" && <EntryDialog account={account} kind={dialog.kind} onClose={() => setDialog(null)} />}
      {dialog?.type === "edit" && <AccountFormDialog account={account} onClose={() => setDialog(null)} />}
      {dialog?.type === "reverse" && <ReverseDialog entry={dialog.entry} onClose={() => setDialog(null)} />}
    </div>
  );
}

function Fact({ label, value }) {
  return (
    <div>
      <dt className="inline font-semibold">{label}: </dt>
      <dd className="inline text-muted">{value}</dd>
    </div>
  );
}

function Card({ label, value, sub, tone = "", highlight = false, action }) {
  return (
    <div className={`flex flex-col justify-between gap-3 rounded-card border p-5 shadow-card ${highlight ? "border-accent/60 bg-accent/15" : "border-border bg-surface"}`}>
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt>
      <dd className={`font-heading text-2xl font-bold tabular-nums ${tone}`}>{value}</dd>
      {sub && <dd className="text-xs text-muted">{sub}</dd>}
      {action && <dd>{action}</dd>}
    </div>
  );
}

/** Ledger: tareekh filter, statement PDF, naya pehle, har entry ke baad ka balance */
function Ledger({ account, manage, onReverse }) {
  const { t, locale } = useI18n();
  const notify = useNotify();
  const [range, setRange] = useState({ from: "", to: "" });
  const [page, setPage] = useState(1);
  const entries = useKhataEntries(account.id, { ...range, page, limit: 50 });
  const statement = useKhataStatement();
  const money = (v) => formatMoney(v, locale);
  const balanceText = (v) => (v < 0 ? t("khata.balance.advanceOf", { amount: money(-v) }) : money(v));
  const period = entries.data?.period;
  const pdf = (mode) => statement.mutate({ account, ...range, mode }, { onError: (err) => notify.error(err) });

  return (
    <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card" aria-labelledby="ledger-title">
      <div className="flex flex-col gap-3 border-b border-border p-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 id="ledger-title" className="font-heading text-lg font-semibold sm:text-base">
            {t("khata.ledger.title")}
          </h2>
          {period && (
            <p className="text-xs text-muted">
              {t("khata.ledger.period", { opening: balanceText(period.openingBalance), debit: money(period.debit), credit: money(period.credit), closing: balanceText(period.closingBalance) })}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-end gap-2">
          {["from", "to"].map((k) => (
            <label key={k} className="aq-field">
              <span className="aq-field-label">{t(`khata.ledger.${k}`)}</span>
              <input
                type="date"
                value={range[k]}
                onChange={(e) => {
                  setRange((r) => ({ ...r, [k]: e.target.value }));
                  setPage(1);
                }}
                className={`${controlClass} border-border`}
              />
            </label>
          ))}
          <Button variant="secondary" icon="printer" loading={statement.isPending && statement.variables?.mode === "print"} disabled={statement.isPending} onClick={() => pdf("print")}>
            {t("khata.statement.print")}
          </Button>
          <Button icon="download" loading={statement.isPending && statement.variables?.mode === "download"} disabled={statement.isPending} onClick={() => pdf("download")}>
            {t("khata.statement.download")}
          </Button>
        </div>
      </div>

      {entries.error && (
        <div className="p-4">
          <ErrorBanner error={entries.error} onRetry={() => entries.refetch()} />
        </div>
      )}
      {entries.isPending ? (
        <SkeletonRows />
      ) : entries.data?.entries.length === 0 ? (
        <EmptyState icon="book" title={t("khata.ledger.emptyTitle")} message={t("khata.ledger.emptyMessage")} />
      ) : (
        <>
          {/* Mobile: cards */}
          <ul className="divide-y divide-border md:hidden">
            {entries.data.entries.map((e) => (
              <li key={e.id} className="space-y-1 p-4 text-sm">
                <div className="flex justify-between gap-3">
                  <EntryText entry={e} />
                  <span className={`shrink-0 font-mono font-semibold tabular-nums ${e.type === "debit" ? "text-danger" : "text-success"}`}>
                    {e.type === "debit" ? "+ " : "− "}
                    {money(e.amount)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-xs text-muted">
                  <span>{formatDate(e.entryDate, locale)}</span>
                  <span>
                    {t("khata.ledger.balance")}: <span className="font-mono">{balanceText(e.balance)}</span>
                  </span>
                </div>
                {manage && <ReverseButton entry={e} onReverse={onReverse} />}
              </li>
            ))}
          </ul>
          {/* Badi screen: table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead className="bg-surface-muted text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-3 py-2 text-left">{t("khata.ledger.date")}</th>
                  <th className="px-3 py-2 text-left">{t("khata.ledger.description")}</th>
                  <th className="px-3 py-2 text-left">{t("khata.ledger.type")}</th>
                  <th className="px-3 py-2 text-left">{t("khata.ledger.due")}</th>
                  <th className="px-3 py-2 text-right">{t("khata.ledger.debit")}</th>
                  <th className="px-3 py-2 text-right">{t("khata.ledger.credit")}</th>
                  <th className="px-3 py-2 text-right">{t("khata.ledger.balance")}</th>
                  {manage && <th className="px-3 py-2" aria-label={t("khata.ledger.actions")} />}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {entries.data.entries.map((e) => (
                  <tr key={e.id} className={`align-top ${e.reversed ? "text-muted" : ""}`}>
                    <td className="whitespace-nowrap px-3 py-2">{formatDate(e.entryDate, locale)}</td>
                    <td className="px-3 py-2">
                      <EntryText entry={e} />
                    </td>
                    <td className="px-3 py-2">
                      <Badge tone={e.type === "debit" ? "warning" : "success"}>{t(`khata.ledger.typeBadge.${e.type}`)}</Badge>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-xs text-muted">{e.dueDate ? formatDate(e.dueDate, locale) : ""}</td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-danger">{e.type === "debit" ? money(e.amount) : ""}</td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-success">{e.type === "credit" ? money(e.amount) : ""}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-right font-mono font-semibold tabular-nums">{balanceText(e.balance)}</td>
                    {manage && (
                      <td className="px-3 py-2 text-right">
                        <ReverseButton entry={e} onReverse={onReverse} />
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <Pagination pagination={entries.data?.pagination} onPageChange={setPage} disabled={entries.isPlaceholderData} />
    </section>
  );
}

function EntryText({ entry: e }) {
  const { t } = useI18n();
  return (
    <div className="min-w-0">
      <p className="font-medium">
        {e.description}
        {e.reversed && (
          <Badge tone="neutral" className="ml-2">
            {t("khata.ledger.reversed")}
          </Badge>
        )}
      </p>
      <p className="text-xs text-muted">
        {t(`khata.kind.${e.kind}`)}
        {e.method && ` · ${t(`khata.method.${e.method}`)}`}
        {e.transactionId && <span className="font-mono"> · {e.transactionId}</span>}
        {e.order && (
          <>
            {" · "}
            <Link href={orderHref.details(e.order.id)} className="font-semibold text-primary hover:underline">
              #{e.order.orderNumber}
            </Link>
          </>
        )}
      </p>
      {e.note && <p className="text-xs text-muted">{e.note}</p>}
    </div>
  );
}

/** Ulti entry: sirf haath wali, abhi tak ulti nahi hui, khud reversal nahi */
function ReverseButton({ entry, onReverse }) {
  const { t } = useI18n();
  if (entry.paymentId || entry.kind === "reversal" || entry.reversed) return null;
  return (
    <Button size="sm" variant="ghost" onClick={() => onReverse(entry)}>
      {t("khata.reverse.action")}
    </Button>
  );
}
