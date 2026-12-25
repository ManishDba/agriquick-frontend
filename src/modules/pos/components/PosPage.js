"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, ConfirmDialog, EmptyState, ErrorBanner, Icon, PageHeader, SkeletonRows, controlClass, useNotify, VoiceSearchButton } from "@/components/ui";
import StickyActionBar from "@/components/mobile/StickyActionBar";
import { useAuth } from "@/modules/auth";
import { ShopFilterSelect } from "@/modules/shops";
import { MockGatewayDialog, useOnlineCheckout } from "@/modules/payments";
import { useI18n } from "@/i18n";
import { formatMoney } from "@/lib/format";
import * as posService from "../services/pos.service";
import { useCreateSale, usePosConfig, usePosProducts, useQuote, useRefreshAll } from "../hooks/usePosQueries";
import { usePosCart } from "../hooks/usePosCart";
import { useUsbScanner } from "../hooks/useUsbScanner";
import { scanFeedback } from "../scanner/feedback";
import CameraScanner from "./CameraScanner";
import CartLines from "./CartLines";
import LinkBarcodeDialog from "./LinkBarcodeDialog";
import OnlineSale from "./OnlineSale";
import PaymentDialog from "./PaymentDialog";
import ProductPicker from "./ProductPicker";
import SaleDone from "./SaleDone";

/** value ko `ms` ruk kar deta hai (har akshar / har + par request nahi) */
const useDebounced = (value, ms) => {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return settled;
};

// Counter billing. Shop admin: apni shop; platform admin: ?shopId= se chuni hui.
export default function PosPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const params = useSearchParams();
  const router = useRouter();
  const isPlatform = user.role.scope === "platform";
  const shopId = isPlatform ? params.get("shopId") || "" : "";
  const ready = !isPlatform || Boolean(shopId);
  return (
    <div className="space-y-4">
      <PageHeader title={t("pos.title")} description={t("pos.description")} />
      {isPlatform && <ShopFilterSelect value={shopId} onChange={(next) => router.replace(next ? `/dashboard/pos?shopId=${next}` : "/dashboard/pos")} />}
      {ready ? (
        <Counter key={shopId} shopId={shopId} owner={`${shopId || user.shopId}:${user.id}`} />
      ) : (
        <div className="rounded-card border border-border bg-surface">
          <EmptyState icon="store" title={t("pos.chooseShop")} />
        </div>
      )}
    </div>
  );
}

function Counter({ shopId, owner }) {
  const { t, tError, locale } = useI18n();
  const { user, can } = useAuth();
  const notify = useNotify();
  const { cart, store } = usePosCart(owner);
  const config = usePosConfig(shopId);
  const createSale = useCreateSale();
  const refreshAll = useRefreshAll();
  const searchRef = useRef(null);
  const [searchInput, setSearchInput] = useState("");
  const search = useDebounced(searchInput.trim(), 250);
  const [camera, setCamera] = useState(false);
  const [lastScan, setLastScan] = useState(null);
  const [unknownCode, setUnknownCode] = useState(null);
  const [paying, setPaying] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [done, setDone] = useState(null); // { sale, change }
  const products = usePosProducts({ shopId, search });
  const billing = !done && !cart.pendingOrderId;

  // Hisaab: backend se. `settled` = jo dikh raha hai wo abhi ki cart ka hi hai (tabhi paisa lo)
  const wanted = JSON.stringify({ shopId: shopId || undefined, items: cart.items.map(({ variantId, batchId, quantity }) => ({ variantId, batchId, quantity })), discount: cart.discount || 0 });
  const asked = useDebounced(wanted, 150);
  const quoteQuery = useQuote(JSON.parse(asked));
  const quote = cart.items.length ? quoteQuery.data : undefined;
  const settled = asked === wanted && !quoteQuery.isPlaceholderData && !quoteQuery.isFetching && !quoteQuery.error;
  const canPay = settled && Boolean(quote?.ready) && Boolean(config.data);
  const total = quote?.totals.grandTotal;
  const count = cart.items.reduce((s, i) => s + i.quantity, 0);
  const money = (v) => (v === undefined ? "-" : formatMoney(v, locale));

  const onPaid = useCallback(() => refreshAll(), [refreshAll]);
  const onPayFailed = useCallback((err) => notify.error(err || t("pos.online.notDone")), [notify, t]);
  const checkout = useOnlineCheckout({ shopName: user.shop?.name, onSuccess: onPaid, onFailure: onPayFailed });

  // ---------- jodna ----------
  const report = (ok, text, action) => {
    scanFeedback(ok);
    setLastScan({ id: Date.now(), ok, text, action });
    if (!camera && !ok) notify.error(text);
  };
  const addProduct = (product) => {
    const res = store.add(product);
    const name = `${product.name} · ${product.pack}`;
    if (res.ok) report(true, t("pos.added", { name, quantity: res.quantity }));
    else report(false, product.available <= 0 ? `${name}: ${t(product.expired > 0 ? "errors.STOCK_EXPIRED" : "pos.outOfStock")}` : `${name}: ${t("errors.STOCK_INSUFFICIENT", { available: product.available })}`);
  };
  const askLink = (code) => {
    setCamera(false);
    setUnknownCode(code);
  };

  // Scan ek ke baad ek (kram na bigde, ginti na chhoote)
  const queue = useRef(Promise.resolve());
  const onScan = (code) => {
    if (!billing || paying || unknownCode) {
      scanFeedback(false);
      notify.error(t("pos.scanBlocked"));
      return;
    }
    queue.current = queue.current.then(async () => {
      try {
        addProduct((await posService.lookup({ shopId, code })).product);
      } catch (err) {
        const canLink = err.code === "BARCODE_NOT_FOUND" && can("product.update") && /^[0-9A-Za-z-]{4,64}$/.test(code);
        report(false, err.code === "BARCODE_NOT_FOUND" ? t("errors.BARCODE_NOT_FOUND", { code }) : tError(err), canLink ? { label: t("pos.link.action"), run: () => askLink(code) } : undefined);
        if (canLink && !camera) setUnknownCode(code);
      }
    });
  };
  useUsbScanner(onScan);

  /** Khoj mein Enter: poora barcode likha ho to scan jaisa; ek hi nateeja ho to wahi jodo */
  const onSearchSubmit = (e) => {
    e.preventDefault();
    const text = searchInput.trim();
    if (!text) return;
    if (/^\d{8,14}$/.test(text)) onScan(text);
    else if (search === text && !products.isPlaceholderData && products.data?.length === 1) addProduct(products.data[0]);
    else return;
    setSearchInput("");
  };

  // ---------- bill ----------
  const submitSale = (payment, { change }) => {
    if (!canPay) return;
    createSale.mutate(
      { ...JSON.parse(wanted), requestId: cart.requestId, expectedTotal: total, ...payment },
      {
        onSuccess: (sale) => {
          setPaying(false);
          if (sale.order.status === "PENDING") {
            store.startOnline(sale.order.id);
            checkout.start(sale.order.id);
          } else {
            store.clear();
            setDone({ sale, change: sale.duplicate ? 0 : change });
          }
          setSearchInput("");
          setLastScan(null);
        },
      },
    );
  };
  const openPayment = () => {
    createSale.reset();
    setPaying(true);
  };

  if (!store) return <SkeletonRows rows={6} />;
  if (cart.pendingOrderId)
    return (
      <>
        <OnlineSale key={cart.pendingOrderId} orderId={cart.pendingOrderId} checkout={checkout} canCash={Boolean(config.data?.methods.includes("CASH"))} onFinish={() => store.clear()} />
        {checkout.mock && <MockGatewayDialog amount={checkout.mock.amount} busy={checkout.busy} onResult={checkout.finishMock} onClose={checkout.closeMock} />}
      </>
    );
  if (done) return <SaleDone sale={done.sale} change={done.change} onNew={() => setDone(null)} />;

  const billIssue = quote?.issues.find((x) => x.index === null);
  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(360px,420px)]">
      {/* Phone: scan + khoj, phir cart, phir product. Badi screen: product baayen, cart daayen */}
      <div className="contents lg:block lg:space-y-4">
        <div className="order-1 flex flex-col gap-3 sm:flex-row">
          <Button icon="scan" onClick={() => setCamera(true)} className="min-h-11 text-sm sm:min-h-12 sm:shrink-0 sm:text-base">
            {t("pos.scan")}
          </Button>
          <form onSubmit={onSearchSubmit} className="relative min-w-0 flex-1" role="search">
            <label htmlFor="pos-search" className="sr-only">
              {t("pos.search")}
            </label>
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              ref={searchRef}
              id="pos-search"
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t("pos.search")}
              className={`${controlClass} min-h-11 border-border pl-10 pr-11 sm:min-h-12`}
            />
            <VoiceSearchButton onResult={setSearchInput} />
          </form>
        </div>
        <p className="order-1 hidden items-center gap-2 text-xs text-muted lg:flex">
          <Icon name="scan" size={14} />
          {t("pos.usbHint")}
        </p>
        <section className={`${searchInput.trim() ? "order-2" : "order-3"} space-y-2 lg:order-none`} aria-labelledby="pos-products">
          <h2 id="pos-products" className="text-sm font-semibold text-muted">
            {t(search ? "pos.results" : "pos.popular")}
          </h2>
          <ProductPicker query={products} searching={Boolean(search)} inCart={(id) => cart.items.reduce((s, i) => (i.variantId === id ? s + i.quantity : s), 0)} onPick={addProduct} />
        </section>
      </div>

      <section className={`${searchInput.trim() ? "order-3" : "order-2"} overflow-hidden rounded-card border border-border bg-surface shadow-card lg:sticky lg:top-24 lg:order-none`} aria-labelledby="pos-bill">
        <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <h2 id="pos-bill" className="flex items-center gap-2 font-heading text-lg font-semibold">
            <Icon name="receipt" className="text-primary" />
            {t("pos.bill")}
            {count > 0 && <span className="text-sm font-normal text-muted">{t("pos.itemCount", { count })}</span>}
          </h2>
          {count > 0 && (
            <Button size="sm" variant="ghost" icon="trash" onClick={() => setClearing(true)}>
              {t("pos.clear")}
            </Button>
          )}
        </header>
        {!cart.items.length ? (
          <EmptyState icon="scan" title={t("pos.emptyTitle")} message={t("pos.emptyMessage")} />
        ) : (
          <>
            <div className="lg:max-h-[45dvh] lg:overflow-y-auto">
              {/* Purane hisaab ki galtiyan nayi cart par na dikhen: quote usi cart ka ho tabhi */}
              <CartLines items={cart.items} quote={asked === wanted && !quoteQuery.isPlaceholderData ? quote : undefined} store={store} />
            </div>
            <div className="space-y-3 border-t border-border p-4">
              <ErrorBanner error={quoteQuery.error} onRetry={() => quoteQuery.refetch()} />
              <ErrorBanner error={config.error} onRetry={() => config.refetch()} />
              <label className="flex items-center justify-between gap-3 text-sm">
                <span className="text-muted">{t("pos.discount")}</span>
                <input inputMode="decimal" autoComplete="off" placeholder="0" value={cart.discount} onChange={(e) => store.setDiscount(e.target.value.replace(/[^\d.]/g, "").slice(0, 10))} className={`${controlClass} max-w-32 border-border text-right font-mono`} />
              </label>
              {billIssue && (
                <p role="alert" className="text-sm font-semibold text-danger">
                  {t(`errors.${billIssue.code}`, billIssue.params)}
                </p>
              )}
              {quote && (
                <dl className={`space-y-1 text-sm ${settled ? "" : "opacity-60"}`}>
                  <Row label={t("orders.totals.subtotal")} value={money(quote.totals.subtotal)} />
                  {quote.totals.discountTotal > 0 && <Row label={t("orders.totals.discount")} value={`− ${money(quote.totals.discountTotal)}`} />}
                  <Row label={t("orders.totals.gst")} value={money(quote.totals.gstTotal)} />
                  <div className="flex items-center justify-between border-t border-border pt-2">
                    <dt className="font-semibold">{t("orders.totals.grand")}</dt>
                    <dd className="font-heading text-2xl font-bold tabular-nums">{money(total)}</dd>
                  </div>
                </dl>
              )}
              {/* Phone par yahi kaam neeche chipki patti karti hai */}
              <div className="hidden lg:block">
                <Button icon="wallet" disabled={!canPay} onClick={openPayment} className="w-full lg:min-h-14 lg:text-base">
                  {t("pos.collect", { amount: money(total) })}
                </Button>
              </div>
            </div>
          </>
        )}
      </section>

      {cart.items.length > 0 && (
        <div className="order-last lg:hidden">
          <StickyActionBar>
            <span className="min-w-0">
              <span className="block text-xs text-muted">{t("pos.itemCount", { count })}</span>
              <span className={`block font-heading text-lg font-bold tabular-nums ${settled ? "" : "opacity-60"}`}>{money(total)}</span>
            </span>
            <Button size="bar" icon="wallet" disabled={!canPay} onClick={openPayment} className="flex-1 sm:min-h-12 sm:text-base">
              {t("pos.collectShort")}
            </Button>
          </StickyActionBar>
        </div>
      )}

      {camera && <CameraScanner onCode={onScan} last={lastScan} summary={t("pos.itemCount", { count })} onClose={() => setCamera(false)} />}
      {unknownCode && (
        <LinkBarcodeDialog
          code={unknownCode}
          shopId={shopId}
          onClose={() => setUnknownCode(null)}
          onLinked={(product) => {
            setUnknownCode(null);
            addProduct(product);
            notify.success(t("pos.link.saved"));
          }}
        />
      )}
      {paying && quote && config.data && (
        <PaymentDialog total={total} config={config.data} shopId={shopId} busy={createSale.isPending} error={createSale.error} onSubmit={submitSale} onClose={() => setPaying(false)} />
      )}
      <ConfirmDialog open={clearing} onClose={() => setClearing(false)} onConfirm={async () => store.clear()} danger title={t("pos.clear")} message={t("pos.clearMessage")} confirmLabel={t("pos.clear")} />
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-muted">{label}</dt>
      <dd className="font-mono tabular-nums">{value}</dd>
    </div>
  );
}
