"use client";

import { Fragment, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge, Button, EmptyState, ErrorBanner, Icon, PageHeader, SegmentedControl, SkeletonRows, TextAreaField, Thumb, useNotify } from "@/components/ui";
import { useCart, useShoppingShop, cartHref } from "@/modules/cart";
import { useI18n } from "@/i18n";
import { formErrors, formatMoney } from "@/lib/format";
import { useCheckoutInfo, usePlaceOrder, useSaveAddress } from "../hooks/useOrderQueries";
import { useAuth } from "@/modules/auth";
import { OfferRow } from "@/modules/offers";
import { MockGatewayDialog, useOnlineCheckout, usePaymentConfig } from "@/modules/payments";
import { isFeatureEnabled } from "@/config/features";
import { orderHref } from "../config/navigation";
import AddressFields, { toAddressForm } from "./AddressFields";

// Cart / stock se judi galtiyan: form ke upar dikhao + cart dekhne ka link
const CART_PROBLEMS = ["CART_EMPTY", "CART_NOT_READY", "STOCK_INSUFFICIENT", "OUT_OF_STOCK", "PRODUCT_UNAVAILABLE", "OFFER_CHANGED"];

/** Ek checkout = ek requestId: dobara click / retry par backend wahi order lautata hai */
const newRequestId = () => (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `req-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`);

export default function CheckoutPage() {
  const { t } = useI18n();
  const { shopId, shop, isPending, error, refetch } = useShoppingShop();
  return (
    <div className="space-y-6">
      <Link href={cartHref.cart} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
        <Icon name="arrowLeft" size={16} />
        {t("orders.checkout.backToCart")}
      </Link>
      <PageHeader title={t("orders.checkout.title")} description={shop ? t("orders.checkout.description", { shop: shop.name }) : null} />
      {isPending ? (
        <SkeletonRows rows={4} />
      ) : error ? (
        <ErrorBanner error={error} onRetry={() => refetch()} />
      ) : !shopId ? (
        <EmptyState icon="store" title={t("cart.shop.noneTitle")} />
      ) : (
        <CheckoutLoader key={shopId} shopId={shopId} shopName={shop?.name} />
      )}
    </div>
  );
}

function CheckoutLoader({ shopId, shopName }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const notify = useNotify();
  const cart = useCart(shopId);
  const info = useCheckoutInfo(shopId);
  // Online order: yahin Razorpay khulta hai (cart khaali ho jaati hai, isliye ye hissa upar - form hat jaye to bhi chale)
  const [paying, setPaying] = useState(null); // order (advanceDue > 0: COD ka pehla hissa)
  const payingRef = useRef(null);
  const online = useOnlineCheckout({
    shopName,
    onSuccess: () => {
      notify.success(t("payments.online.success"));
      router.replace(orderHref.details(payingRef.current.id, { placed: true }));
    },
    // Band kiya / fail: isi screen par "abhi bharein" - dobara koshish
    onFailure: (err) => notify.error(err || t("payments.online.failed")),
  });
  const target = (order) => (order.advanceDue > 0 ? { orderId: order.id, part: "advance" } : order.id);
  const payNow = (order) => {
    payingRef.current = order;
    setPaying(order);
    online.start(target(order));
  };

  if (paying) {
    const advance = paying.advanceDue > 0;
    const amount = formatMoney(advance ? paying.advanceDue : paying.amountDue, locale);
    return (
      <div className="mx-auto max-w-lg space-y-4 rounded-card border border-border bg-surface p-5 text-center shadow-card sm:p-8">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-surface-tint text-primary">
          <Icon name="shieldCheck" size={28} />
        </span>
        <h2 className="font-heading text-lg font-semibold">{t("orders.checkout.payTitle")}</h2>
        <p className="text-sm text-muted">{t(advance ? "orders.checkout.advanceText" : "orders.checkout.payText", { number: paying.orderNumber, amount, rest: formatMoney(paying.amountDue - paying.advanceDue, locale) })}</p>
        <Button icon="shieldCheck" loading={online.busy} onClick={() => online.start(target(paying))} className="w-full py-3">
          {t("orders.checkout.payNow", { amount })}
        </Button>
        <Link href={orderHref.details(paying.id, { placed: true })} className="inline-flex min-h-11 items-center text-sm font-semibold text-primary hover:underline">
          {t("orders.checkout.payLater")}
        </Link>
        {online.mock && <MockGatewayDialog amount={online.mock.amount} busy={online.busy} onResult={online.finishMock} onClose={online.closeMock} />}
      </div>
    );
  }

  if (cart.isPending || info.isPending) return <SkeletonRows rows={6} />;
  if (cart.error || info.error) {
    return (
      <ErrorBanner
        error={cart.error || info.error}
        onRetry={() => {
          cart.refetch();
          info.refetch();
        }}
      />
    );
  }
  if (!cart.data.items.length) {
    return (
      <div className="rounded-card border border-border bg-surface">
        <EmptyState
          icon="cart"
          title={t("cart.page.emptyTitle")}
          message={t("orders.checkout.emptyCart")}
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
  return <CheckoutForm shopId={shopId} cart={cart.data} info={info.data} onPlacedOnline={payNow} />;
}

function CheckoutForm({ shopId, cart, info, onPlacedOnline }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const notify = useNotify();
  const place = usePlaceOrder();
  const [requestId] = useState(newRequestId);
  const [howChoice, setFulfillment] = useState("pickup");
  const pickupEnabled = info.pickupEnabled !== false; // shop ne band kiya ho to sirf ghar delivery
  const fulfillment = pickupEnabled ? howChoice : "delivery";
  const { user, saveProfile } = useAuth();
  // Pehli baar: naam / mobile profile se pehle se bhare (badal sakte hain)
  const withProfile = (a) => ({ ...a, name: a.name || user?.name || "", phone: a.phone || user?.phone || "" });
  const [delivery, setDelivery] = useState(() => withProfile(toAddressForm(info.deliveryAddress)));
  const [billing, setBilling] = useState(() => withProfile(toAddressForm(info.billingAddress)));
  const [sameAsDelivery, setSameAsDelivery] = useState(true);
  const [note, setNote] = useState("");
  const [advanceChoice, setAdvanceChoice] = useState(null); // COD advance %; null = shop ka kam se kam
  const [paymentMethod, setPaymentMethod] = useState(null); // null = shop ka pehla (online ho to online)
  // Shop ke chalu tareeke (Super Admin > shop > Payment methods): COD / online, aur shop ka UPI
  const paymentConfig = usePaymentConfig(shopId);
  const onlineEnabled = isFeatureEnabled("payments") && Boolean(paymentConfig.data?.online.enabled);
  // Ghar delivery + COD: shop ne advance rakha ho to pehle itna % online (online band ho to COD nahi)
  const codAdvance = fulfillment === "delivery" ? paymentConfig.data?.codAdvance || null : null;
  const codEnabled = paymentConfig.data?.cod !== false && (!codAdvance || onlineEnabled);
  const methods = [...(codEnabled ? ["cod"] : []), ...(onlineEnabled ? ["online"] : [])];
  const chosenMethod = methods.includes(paymentMethod) ? paymentMethod : methods.includes("online") ? "online" : methods[0] || "cod";

  const { fields, rest } = formErrors(place.error, t);
  const cartProblem = CART_PROBLEMS.includes(place.error?.code) ? place.error : null;
  const isDelivery = fulfillment === "delivery";
  const charge = isDelivery ? info.deliveryCharge : 0;
  const money = (v) => formatMoney(v, locale);
  const total = cart.summary.total + charge;
  const advancePercent = chosenMethod === "cod" && codAdvance ? (codAdvance.options.includes(advanceChoice) ? advanceChoice : codAdvance.min) : 0;
  const advanceOf = (percent) => Math.min(total, Math.ceil(Math.round(total * percent) / 100)); // backend jaisa: poora rupaya
  const advance = advancePercent ? advanceOf(advancePercent) : 0;
  const pickup = info.pickupAddress;
  const showBilling = !isDelivery || !sameAsDelivery;
  // Sections ke number (1, 2, 3...): jo dikh rahe hain unhi ke
  const steps = {};
  for (const key of ["how", ...(isDelivery ? ["delivery"] : []), ...(showBilling ? ["billing"] : []), "payment", "note"]) steps[key] = Object.keys(steps).length + 1;

  const saveAddress = useSaveAddress();
  /** Pehla order: profile mein naam / mobile na ho to checkout wala bhar do; koi saved pata na ho to ye pata default */
  const rememberDetails = () => {
    const source = isDelivery ? delivery : billing;
    const changes = { ...(!user?.name && source.name ? { name: source.name } : {}), ...(!user?.phone && source.phone ? { phone: source.phone } : {}) };
    if (Object.keys(changes).length) saveProfile(changes).catch(() => {}); // mobile kisi aur ka ho to chhod do
    if (isDelivery && !info.addresses?.length) saveAddress.mutate({ ...delivery, label: t("orders.addressBook.firstLabel"), isDefault: true });
  };

  const submit = (e) => {
    e.preventDefault();
    place.mutate(
      {
        shopId,
        requestId,
        fulfillment,
        paymentMethod: chosenMethod,
        codAdvancePercent: advancePercent || undefined,
        offerDiscount: cart.summary.offer?.discount, // jo chhoot dikhi; badal gayi ho to server batata hai
        deliveryAddress: isDelivery ? delivery : undefined,
        billingSameAsDelivery: isDelivery ? sameAsDelivery : undefined,
        billingAddress: !isDelivery || !sameAsDelivery ? billing : undefined,
        note,
      },
      {
        onSuccess: (data) => {
          notify.success(t("orders.checkout.placed", { number: data.order.orderNumber }));
          rememberDetails();
          // Online chuna ya COD ka advance: yahin Razorpay khulta hai (CheckoutLoader); sirf COD: order page
          if (data.order.paymentMethod === "online" || data.order.advanceDue > 0) onPlacedOnline(data.order);
          else router.replace(orderHref.details(data.order.id, { placed: true }));
        },
        onError: (err) => {
          if (CART_PROBLEMS.includes(err.code)) notify.error(err);
        },
      },
    );
  };

  return (
    <form noValidate onSubmit={submit} className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-8">
        {(cartProblem || rest) && (
          <div className="space-y-2">
            <ErrorBanner error={cartProblem || rest} />
            {cartProblem && (
              <Link href={cartHref.cart} className="text-sm font-semibold text-primary hover:underline">
                {t("orders.checkout.reviewCart")}
              </Link>
            )}
          </div>
        )}

        <Section step={steps.how} title={t("orders.checkout.howTitle")} description={t(pickupEnabled ? "orders.checkout.howHint" : "orders.checkout.deliveryOnly")}>
          <SegmentedControl
            label={t("orders.checkout.howTitle")}
            value={fulfillment}
            onChange={setFulfillment}
            options={[
              ...(pickupEnabled ? [{ value: "pickup", label: t("orders.fulfillment.pickup"), icon: "store" }] : []),
              { value: "delivery", label: t("orders.fulfillment.delivery"), icon: "truck" },
            ]}
          />
          {fields.fulfillment && <p className="mt-2 text-xs text-danger">{fields.fulfillment}</p>}
          {isDelivery ? (
            <p className="mt-3 text-sm text-muted">{charge > 0 ? t("orders.checkout.deliveryCharge", { amount: money(charge) }) : t("orders.checkout.deliveryFree")}</p>
          ) : (
            <div className="mt-4 flex items-start gap-3 rounded-theme bg-surface-tint p-3 text-sm">
              <Icon name="mapPin" className="mt-0.5 text-primary" />
              <div>
                <p className="font-semibold">{t("orders.checkout.pickupFrom", { shop: pickup.name })}</p>
                <p className="text-muted">{[pickup.address, pickup.city, pickup.state, pickup.pincode].filter(Boolean).join(", ") || "-"}</p>
                {pickup.phone && <p className="font-mono text-xs text-muted">{pickup.phone}</p>}
              </div>
            </div>
          )}
        </Section>

        {isDelivery && (
          <Section step={steps.delivery} title={t("orders.checkout.deliveryTitle")} description={t("orders.checkout.deliveryHint")}>
            <SavedAddressPicker addresses={info.addresses || []} onPick={(a) => setDelivery(toAddressForm(a))} />
            <AddressFields value={delivery} onChange={setDelivery} errors={fields} prefix="deliveryAddress" />
            <label className="mt-4 flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={sameAsDelivery} onChange={(e) => setSameAsDelivery(e.target.checked)} className="h-4 w-4 accent-primary" />
              {t("orders.checkout.billingSame")}
            </label>
          </Section>
        )}

        {showBilling && (
          <Section step={steps.billing} title={t("orders.checkout.billingTitle")} description={t("orders.checkout.billingHint")}>
            <SavedAddressPicker addresses={info.addresses || []} onPick={(a) => setBilling(toAddressForm(a))} />
            <AddressFields value={billing} onChange={setBilling} errors={fields} prefix="billingAddress" />
          </Section>
        )}

        <Section step={steps.payment} title={t("orders.checkout.paymentTitle")} description={t("orders.checkout.paymentHint")}>
          <div role="radiogroup" aria-label={t("orders.checkout.paymentTitle")} className="flex flex-col gap-3">
            {methods.map((m) => {
              const active = chosenMethod === m;
              return (
                <Fragment key={m}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setPaymentMethod(m)}
                  className={`flex items-center gap-4 rounded-theme border bg-surface p-4 text-left transition-colors ${active ? "border-2 border-primary bg-surface-tint/40" : "border-border hover:border-primary/50"}`}
                >
                  <span
                    aria-hidden
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${active ? "border-primary" : "border-muted"}`}
                  >
                    {active && <span className="h-2.5 w-2.5 rounded-full bg-primary" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2 font-semibold">
                      {t(`orders.paymentMethod.${m}.${fulfillment}`)}
                      <Badge tone={m === "online" ? "success" : "warning"}>{t(`orders.checkout.methodBadge.${m}.${fulfillment}`)}</Badge>
                    </span>
                    <span className="mt-0.5 block text-sm text-muted">{m === "cod" && codAdvance ? t("orders.checkout.advanceHint", { percent: codAdvance.min }) : t(`orders.paymentMethod.${m === "online" ? "onlineHint" : "codHint"}.${fulfillment}`)}</span>
                  </span>
                  <Icon name={m === "online" ? "smartphone" : "wallet"} size={22} className="shrink-0 text-primary" />
                </button>
                {m === "cod" && advancePercent > 0 && (
                  <div className="space-y-3 rounded-theme bg-surface-tint p-3">
                    <p id="cod-advance" className="text-sm font-semibold">{t("orders.checkout.advanceTitle")}</p>
                    <div role="radiogroup" aria-labelledby="cod-advance" className="grid grid-cols-3 gap-2">
                      {codAdvance.options.map((p) => {
                        const active = p === advancePercent;
                        return (
                          <button
                            key={p}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => setAdvanceChoice(p)}
                            className={`rounded-theme border px-2 py-2 text-center transition-colors ${active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface hover:border-primary"}`}
                          >
                            <span className="block text-sm font-bold">{p}%</span>
                            <span className="block text-xs tabular-nums">{money(advanceOf(p))}</span>
                          </button>
                        );
                      })}
                    </div>
                    {fields.codAdvancePercent && <p className="text-xs text-danger">{fields.codAdvancePercent}</p>}
                  </div>
                )}
                </Fragment>
              );
            })}
          </div>
          {fields.paymentMethod && <p className="mt-2 text-xs text-danger">{fields.paymentMethod}</p>}
          {paymentConfig.data?.upi && (
            <p className="mt-3 flex flex-wrap items-center gap-2 rounded-theme bg-surface-tint px-3 py-2 text-sm">
              <Icon name="wallet" size={16} className="text-primary" />
              {t("orders.checkout.shopUpi")} <strong className="font-mono">{paymentConfig.data.upi.id}</strong>
              {paymentConfig.data.upi.name && <span className="text-muted">({paymentConfig.data.upi.name})</span>}
            </p>
          )}
        </Section>

        <Section step={steps.note} title={t("orders.checkout.noteTitle")}>
          <TextAreaField label={t("orders.checkout.noteLabel")} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} error={fields.note} />
        </Section>
      </div>

      <aside className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5 shadow-card lg:sticky lg:top-24 lg:col-span-4">
        <h2 className="font-heading text-lg font-semibold sm:text-xl">{t("cart.summary.title")}</h2>
        <ul className="divide-y divide-border">
          {cart.items.map((l) => (
            <li key={l.id} className="flex items-center gap-3 py-2">
              <Thumb url={l.image} icon="package" size={40} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{l.productName}</p>
                <p className="text-xs text-muted">
                  {l.variantName} × {l.quantity}
                </p>
              </div>
              <span className="font-mono text-sm tabular-nums">{money(l.lineTotal)}</span>
            </li>
          ))}
        </ul>
        <dl className="flex flex-col gap-2 border-t border-border pt-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">{t("cart.summary.subtotal")}</dt>
            <dd className="font-mono tabular-nums">{money(cart.summary.subtotal)}</dd>
          </div>
          <OfferRow summary={cart.summary} />
          {cart.summary.gstExtra > 0 && (
            <div className="flex justify-between">
              <dt className="text-muted">{t("cart.summary.gstExtra")}</dt>
              <dd className="font-mono tabular-nums">+ {money(cart.summary.gstExtra)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-muted">{t(isDelivery ? "orders.totals.deliveryCharge" : "orders.totals.pickupCharge")}</dt>
            <dd className="font-mono tabular-nums">{charge > 0 ? money(charge) : t("orders.totals.free")}</dd>
          </div>
        </dl>
        <div className="flex items-center justify-between border-t border-border pt-3">
          <span className="font-semibold">{t("orders.totals.payable")}</span>
          <span className="font-heading text-2xl font-bold tabular-nums">{money(total)}</span>
        </div>
        {advance > 0 && (
          <dl className="space-y-1.5 rounded-theme bg-surface-tint px-3 py-2 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="font-semibold">{t("orders.checkout.advanceNow")}</dt>
              <dd className="font-mono font-semibold tabular-nums">{money(advance)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">{t("orders.checkout.advanceRest")}</dt>
              <dd className="font-mono tabular-nums">{money(total - advance)}</dd>
            </div>
          </dl>
        )}
        {cart.summary.mrpSaved > 0 && <p className="rounded-theme bg-success-container px-3 py-2 text-sm font-semibold text-success">{t("cart.mrpSaved", { amount: money(cart.summary.mrpSaved) })}</p>}
        {!cart.ready && (
          <p role="status" className="flex items-start gap-2 rounded-theme bg-danger-container px-3 py-2 text-sm text-danger">
            <Icon name="alert" className="mt-0.5" />
            <span>
              {t("cart.summary.fixIssues", { count: cart.summary.issues })}{" "}
              <Link href={cartHref.cart} className="font-semibold underline">
                {t("orders.checkout.reviewCart")}
              </Link>
            </span>
          </p>
        )}
        <Button type="submit" icon={chosenMethod === "online" || advance > 0 ? "shieldCheck" : "badgeCheck"} loading={place.isPending} disabled={!cart.ready} className="w-full py-3">
          {t(advance > 0 ? "orders.checkout.payAdvance" : chosenMethod === "online" ? "orders.checkout.payOnline" : "orders.checkout.place", { amount: money(advance || total) })}
        </Button>
        <p className="text-center text-xs text-muted">{t("cart.summary.note")}</p>
      </aside>
    </form>
  );
}

/** Checkout ka ek hissa: card + heading + chhota parichay */
function Section({ step, title, description, children }) {
  return (
    <section className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6">
      <h2 className="font-heading text-lg font-semibold sm:text-xl">
        {step && <span className="text-primary">{step}. </span>}
        {title}
      </h2>
      {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** Address book se ek chunte hi form bhar jaata hai (badal bhi sakte hain) */
function SavedAddressPicker({ addresses, onPick }) {
  const { t } = useI18n();
  if (!addresses.length) return null;
  return (
    <div className="mb-4">
      <p className="mb-1.5 text-xs font-semibold text-muted">{t("orders.addressBook.pick")}</p>
      <div className="flex flex-wrap gap-2">
        {addresses.map((a) => (
          <button key={a.id} type="button" onClick={() => onPick(a)} className="rounded-theme border border-border bg-surface px-3 py-2 text-left text-xs hover:border-primary">
            <span className="block font-semibold">
              {a.label || a.name}
              {a.isDefault && <span className="ml-1 text-primary">· {t("orders.addressBook.default")}</span>}
            </span>
            <span className="block max-w-56 truncate text-muted">
              {a.address}, {a.city} {a.pincode}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
