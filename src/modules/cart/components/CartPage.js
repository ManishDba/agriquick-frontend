"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge, Button, ConfirmDialog, EmptyState, ErrorBanner, Icon, SkeletonRows, Thumb, useNotify, MrpStrike, OffBadge } from "@/components/ui";
import { useI18n } from "@/i18n";
import { useAuth } from "@/modules/auth";
import { OfferHint, OfferRow } from "@/modules/offers";
import { formatMoney, formatQty } from "@/lib/format";
import { useCart, useClearCart, useRemoveCartItem, useUpdateCartItem, useValidateCart, loginHref } from "../hooks/useCartQueries";
import { ISSUE_TONE } from "../config/cartOptions";
import { cartHref } from "../config/navigation";
import ShoppingFrame from "./ShoppingFrame";
import QuantityStepper from "./QuantityStepper";
import StickyActionBar from "@/components/mobile/StickyActionBar";

// Customer ki cart (chuni hui shop): maatra badlo, hatao, dikkat wali lines, totals, checkout se pehle jaanch.
export default function CartPage() {
  const { t } = useI18n();
  return (
    <ShoppingFrame
      title={t("cart.page.title")}
      description={t("cart.page.description")}
      actions={() => (
        <Link
          href={cartHref.catalog}
          className="inline-flex items-center gap-2 rounded-theme border border-border bg-surface px-4 py-2.5 text-sm font-semibold transition-colors hover:border-primary hover:text-primary"
        >
          <Icon name="arrowLeft" />
          {t("cart.continueShopping")}
        </Link>
      )}
    >
      {(shopId) => <CartBody shopId={shopId} />}
    </ShoppingFrame>
  );
}

function CartBody({ shopId }) {
  const { t, locale } = useI18n();
  const notify = useNotify();
  const router = useRouter();
  const isGuest = useAuth().status === "unauthenticated";
  const cart = useCart(shopId);
  const update = useUpdateCartItem();
  const remove = useRemoveCartItem();
  const clear = useClearCart();
  const check = useValidateCart();
  const [confirmClear, setConfirmClear] = useState(false);

  if (cart.isPending) {
    return (
      <div className="rounded-card border border-border bg-surface">
        <SkeletonRows rows={3} />
      </div>
    );
  }
  if (cart.error) return <ErrorBanner error={cart.error} onRetry={() => cart.refetch()} />;

  const { items, summary, ready } = cart.data;
  if (!items.length) {
    return (
      <div className="rounded-card border border-border bg-surface">
        <EmptyState
          icon="cart"
          title={t("cart.page.emptyTitle")}
          message={t("cart.page.emptyMessage")}
          action={
            <Link
              href={cartHref.catalog}
              className="inline-flex items-center gap-2 rounded-theme bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-secondary hover:text-secondary-foreground"
            >
              <Icon name="store" />
              {t("cart.browse")}
            </Link>
          }
        />
      </div>
    );
  }

  const setQty = (line, quantity) => update.mutate({ id: line.id, quantity, shopId }, { onError: (err) => notify.error(err) });
  const removeLine = (line) => remove.mutate({ id: line.id, shopId }, { onSuccess: () => notify.success(t("cart.removed", { name: line.productName || "" })), onError: (err) => notify.error(err) });
  const checkout = () =>
    check.mutate(
      { shopId },
      {
        // Guest: pehle login (OTP) -> cart account mein judti hai -> checkout (pata + details)
        onSuccess: () => router.push(isGuest ? loginHref(cartHref.checkout) : cartHref.checkout), // sab uplabdh: pate + payment (orders module)
        onError: (err) => notify.error(err),
      },
    );
  const busyLine = (line) => (update.isPending && update.variables?.id === line.id) || (remove.isPending && remove.variables?.id === line.id);

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      <section className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface shadow-card lg:col-span-8" aria-label={t("cart.page.itemsLabel")}>
        {items.map((line) => (
          <CartLine key={line.id} line={line} locale={locale} busy={busyLine(line)} onQty={(q) => setQty(line, q)} onRemove={() => removeLine(line)} />
        ))}
        <div className="flex justify-end px-4 py-3">
          <Button size="sm" variant="ghost" icon="trash" onClick={() => setConfirmClear(true)}>
            {t("cart.clear")}
          </Button>
        </div>
      </section>

      <aside className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5 shadow-card lg:sticky lg:top-24 lg:col-span-4">
        <h2 className="font-heading text-lg font-semibold sm:text-xl">{t("cart.summary.title")}</h2>
        <dl className="flex flex-col gap-2 border-b border-border pb-4 text-sm">
          <Row label={t("cart.summary.items", { count: summary.itemCount })} value={t("cart.summary.quantity", { count: formatQty(summary.totalQuantity, locale) })} />
          <Row label={t("cart.summary.subtotal")} value={formatMoney(summary.subtotal, locale)} mono />
          <OfferRow summary={summary} />
          {summary.gstExtra > 0 && <Row label={t("cart.summary.gstExtra")} value={`+ ${formatMoney(summary.gstExtra, locale)}`} mono />}
          {summary.gstIncluded > 0 && <Row label={t("cart.summary.gstIncluded")} value={formatMoney(summary.gstIncluded, locale)} mono muted />}
        </dl>
        <div className="flex items-center justify-between">
          <span className="font-semibold">{t("cart.summary.total")}</span>
          <span className="font-heading text-2xl font-bold tabular-nums">{formatMoney(summary.total, locale)}</span>
        </div>
        <OfferHint summary={summary} />
        {summary.mrpSaved > 0 && <p className="rounded-theme bg-success-container px-3 py-2 text-sm font-semibold text-success">{t("cart.mrpSaved", { amount: formatMoney(summary.mrpSaved, locale) })}</p>}
        {summary.issues > 0 && (
          <p role="status" className="flex items-start gap-2 rounded-theme bg-danger-container px-3 py-2 text-sm text-danger">
            <Icon name="alert" className="mt-0.5" />
            {t("cart.summary.fixIssues", { count: summary.issues })}
          </p>
        )}
        {/* Badi screen: yahan; phone: neeche chipki patti */}
        <span className="hidden lg:contents">
          <Button onClick={checkout} loading={check.isPending} disabled={!ready} className="w-full sm:py-3">
            {isGuest ? t("cart.guest.checkout") : t("cart.checkout")}
            <Icon name="chevronRight" />
          </Button>
        </span>
        <p className="text-center text-xs text-muted">{t("cart.summary.note")}</p>
      </aside>
      <StickyActionBar>
        <span className="min-w-0">
          <span className="block text-xs text-muted">{t("cart.summary.total")}</span>
          <span className="block truncate font-heading text-base font-bold tabular-nums">{formatMoney(summary.total, locale)}</span>
        </span>
        <Button size="bar" onClick={checkout} loading={check.isPending} disabled={!ready} className="flex-1">
          {isGuest ? t("cart.guest.checkout") : t("cart.checkout")}
          <Icon name="chevronRight" size={16} />
        </Button>
      </StickyActionBar>

      <ConfirmDialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        onConfirm={async () => {
          await clear.mutateAsync({ shopId });
          notify.success(t("cart.cleared"));
        }}
        title={t("cart.clearTitle")}
        message={t("cart.clearMessage")}
        confirmLabel={t("cart.clear")}
        danger
      />
    </div>
  );
}

function Row({ label, value, mono = false, muted = false }) {
  return (
    <div className={`flex items-center justify-between gap-3 ${muted ? "text-muted" : ""}`}>
      <dt className={muted ? "" : "text-muted"}>{label}</dt>
      <dd className={`${mono ? "font-mono tabular-nums" : ""}`}>{value}</dd>
    </div>
  );
}

function CartLine({ line, locale, busy, onQty, onRemove }) {
  const { t } = useI18n();
  const meta = [line.brand?.name, line.category?.name].filter(Boolean).join(" · ");
  const gone = line.issue === "unavailable";
  const blocked = gone || line.issue === "out_of_stock";

  return (
    <article className={`flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between ${blocked ? "bg-surface-muted/40" : ""}`} aria-busy={busy || undefined}>
      <div className="flex min-w-0 items-start gap-4">
        <span className={blocked ? "opacity-50 grayscale" : ""}>
          <Thumb url={line.image} icon="package" size={72} />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          {meta && <p className="truncate text-xs font-semibold text-muted">{meta}</p>}
          <h3 className="font-semibold leading-snug">{line.productName || t("cart.state.unavailable")}</h3>
          {line.unitPrice !== null && (
            <p className="text-sm text-muted">
              {t("cart.packEach", { pack: line.variantName, price: formatMoney(line.unitPrice, locale) })}
              {!line.taxInclusive && line.gstRate > 0 && ` · ${t("cart.gstExtraShort", { rate: line.gstRate })}`}
            </p>
          )}
          {line.mrp != null && (
            <p className="flex flex-wrap items-center gap-2">
              <MrpStrike mrp={line.mrp} />
              <OffBadge percent={line.offPercent} />
            </p>
          )}
          {line.priceChanged && <p className="text-xs text-muted">{t("cart.priceChanged", { price: formatMoney(line.addedPrice, locale) })}</p>}
          {line.issue && (
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={ISSUE_TONE[line.issue]}>
                <Icon name="alert" size={12} />
                {line.issue === "low_stock" ? t("cart.state.low_stock", { count: formatQty(line.stock, locale) }) : t(`cart.state.${line.issue}`)}
              </Badge>
              {line.issue === "low_stock" && line.maxQuantity > 0 && (
                <Button size="sm" variant="secondary" disabled={busy} onClick={() => onQty(line.maxQuantity)}>
                  {t("cart.setTo", { count: line.maxQuantity })}
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 sm:justify-end">
        {blocked ? (
          <span className="text-sm text-muted">{t("cart.qtyShort", { count: line.quantity })}</span>
        ) : (
          <QuantityStepper value={line.quantity} max={Math.max(line.quantity, line.maxQuantity)} onChange={onQty} busy={busy} label={t("cart.quantityFor", { name: line.productName })} />
        )}
        <span className={`w-28 text-right font-mono font-semibold tabular-nums ${blocked ? "text-muted line-through" : ""}`}>{formatMoney(line.lineTotal, locale)}</span>
        <Button
          variant="ghost"
          size="icon"
          icon="trash"
          onClick={onRemove}
          disabled={busy}
          aria-label={t("cart.removeItem", { name: line.productName || "" })}
          className="text-danger hover:text-danger"
        />
      </div>
    </article>
  );
}
