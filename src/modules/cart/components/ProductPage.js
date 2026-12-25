"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Badge, Button, EmptyState, ErrorBanner, Icon, SkeletonRows, useNotify, MrpStrike, OffBadge } from "@/components/ui";
import { isFeatureEnabled, isVisible } from "@/config/features";
import { ProductReviews } from "@/modules/reviews";
import { ProductFacts } from "@/modules/products";
import { RatingBadge } from "@/modules/reviews/components/Stars";
import { useRatingSummaries } from "@/modules/reviews/hooks/useReviews";
import { useI18n } from "@/i18n";
import { formatMoney, formatQty } from "@/lib/format";
import { useAddToCart, useCatalog, useCatalogProduct, useToggleWishlist } from "../hooks/useCartQueries";
import { useShoppingShop } from "../hooks/useShoppingShop";
import { cartHref } from "../config/navigation";
import ShoppingFrame from "./ShoppingFrame";
import ProductCard from "./ProductCard";
import QuantityStepper from "./QuantityStepper";
import StickyActionBar from "@/components/mobile/StickyActionBar";

// Customer ka product page (/dashboard/catalog/product?id=&shop=): tasveerein, vivaran, rating, pack, maatra, cart,
// wishlist; neeche ratings & reviews. ?shop= diya ho (jaise "Mere reviews" se) to wahi shop chuni jaati hai.
export default function ProductPage() {
  const { t } = useI18n();
  const params = useSearchParams();
  const id = Number(params.get("id")) || null;
  const shopParam = params.get("shop");
  const { shop, shops, setShopId } = useShoppingShop();

  // Link mein doosri (chalu) shop -> wahi chuno (localStorage, React state nahi)
  useEffect(() => {
    if (shopParam && shop && String(shop.id) !== shopParam && shops?.some((s) => String(s.id) === shopParam)) setShopId(shopParam);
  }, [shopParam, shop, shops, setShopId]);

  return (
    <ShoppingFrame header={false}>
      {(shopId) => (id ? <ProductBody key={`${id}-${shopId}`} id={id} shopId={shopId} /> : <EmptyState icon="package" title={t("cart.product.notFound")} />)}
    </ShoppingFrame>
  );
}

function ProductBody({ id, shopId }) {
  const { t, locale } = useI18n();
  const notify = useNotify();
  const router = useRouter();
  const query = useCatalogProduct(id, shopId);
  const ratings = useRatingSummaries([id]).data || {};
  const add = useAddToCart();
  const wish = useToggleWishlist();
  const product = query.data;
  const [selectedId, setSelectedId] = useState(null);
  const [qty, setQty] = useState(1);
  const [imageIndex, setImageIndex] = useState(0);

  if (query.isPending) return <SkeletonRows rows={6} />;
  if (query.error)
    return query.error.code === "PRODUCT_NOT_FOUND" ? (
      <EmptyState
        icon="package"
        title={t("cart.product.notFound")}
        message={t("cart.product.notFoundMessage")}
        action={
          <Link href={cartHref.catalog} className="font-semibold text-primary hover:underline">
            {t("cart.product.back")}
          </Link>
        }
      />
    ) : (
      <ErrorBanner error={query.error} onRetry={() => query.refetch()} />
    );

  const firstOk = product.variants.find((v) => v.state === "ok") || product.variants[0];
  const variant = product.variants.find((v) => v.id === selectedId) || firstOk;
  const maxQty = variant ? Math.max(1, variant.maxQuantity - variant.cartQuantity) : 1;
  const quantity = Math.min(qty, maxQty);
  const canAdd = variant && variant.state === "ok" && variant.cartQuantity < variant.maxQuantity;
  const images = product.images.length ? product.images : product.image ? [product.image] : [];
  const meta = [product.brand?.name, product.category?.name].filter(Boolean);
  const rating = ratings[id];

  const addToCart = () =>
    add.mutate({ shopId, variantId: variant.id, quantity }, { onSuccess: () => notify.success(t("cart.added", { name: `${product.name} (${variant.name})` })), onError: (err) => notify.error(err) });
  const toggleWish = () =>
    wish.mutate(
      { shopId, productId: product.id, add: !product.inWishlist },
      { onSuccess: () => notify.success(t(product.inWishlist ? "cart.wishlist.removed" : "cart.wishlist.added")), onError: (err) => notify.error(err) },
    );

  let stockLine;
  if (!variant || product.status === "unavailable") stockLine = <span className="text-muted">{t("cart.state.unavailable")}</span>;
  else if (variant.state === "out_of_stock") stockLine = <span className="text-danger">{t("cart.state.out_of_stock")}</span>;
  else stockLine = <span className="text-success">{variant.stock > 0 ? t("cart.state.inStockCount", { count: formatQty(variant.stock, locale) }) : t("cart.state.ok")}</span>;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Phone: header mein "wapas" teer hai - ye link sirf badi screen par */}
      <Link href={cartHref.catalog} className="hidden items-center gap-1.5 text-sm font-semibold text-primary hover:underline md:inline-flex">
        <Icon name="arrowLeft" size={16} />
        {t("cart.product.back")}
      </Link>

      <article className="grid gap-4 rounded-card border border-border bg-surface p-3 shadow-card sm:gap-6 sm:p-6 lg:grid-cols-2">
        {/* Tasveerein */}
        <div className="space-y-3">
          <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-theme bg-surface-muted sm:aspect-square">
            {images.length ? (
              // eslint-disable-next-line @next/next/no-img-element -- upload kiya hua image (storage URL)
              <img
                src={images[Math.min(imageIndex, images.length - 1)]}
                alt={product.imageDetails?.[Math.min(imageIndex, images.length - 1)]?.altText || product.name}
                className="h-full w-full object-contain"
              />
            ) : (
              <Icon name="package" size={72} className="text-primary" />
            )}
          </div>
          {images.length > 1 && (
            <ul className="flex gap-2 overflow-x-auto pb-1">
              {images.map((src, i) => (
                <li key={src}>
                  <button
                    type="button"
                    onClick={() => setImageIndex(i)}
                    aria-label={t("cart.product.image", { n: i + 1 })}
                    aria-current={i === imageIndex ? "true" : undefined}
                    className={`block h-14 w-14 overflow-hidden rounded-theme border-2 sm:h-16 sm:w-16 ${i === imageIndex ? "border-primary" : "border-border"}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- upload kiya hua image */}
                    <img src={src} alt="" className="h-full w-full object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Jaankari + khareedna */}
        <div className="flex flex-col gap-4">
          {meta.length > 0 && (
            <p className="flex flex-wrap gap-2">
              {meta.map((m) => (
                <Badge key={m} tone="info">
                  {m}
                </Badge>
              ))}
            </p>
          )}
          <h2 className="font-heading text-xl font-bold leading-tight sm:text-2xl lg:text-3xl">{product.name}</h2>
          {isFeatureEnabled("reviews") &&
            (rating ? (
              <a href="#reviews-title" className="self-start hover:underline">
                <RatingBadge summary={rating} />
              </a>
            ) : (
              <p className="text-xs text-muted">{t("cart.product.noRatings")}</p>
            ))}
          {product.description && <p className="whitespace-pre-line text-sm leading-relaxed text-muted">{product.description}</p>}
          {variant ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-y border-border py-3 sm:gap-x-4 sm:py-4">
              <p className="font-mono text-2xl font-bold tabular-nums sm:text-4xl">{formatMoney(variant.price, locale)}</p>
              <MrpStrike mrp={variant.mrp} className="sm:text-base" />
              <OffBadge percent={variant.offPercent} className="sm:text-sm" />
              <span className="rounded-full bg-success-container px-3 py-1 text-xs font-semibold">{stockLine}</span>
              {variant.saved > 0 && <p className="basis-full text-sm font-semibold text-success">{t("cart.youSave", { amount: formatMoney(variant.saved, locale) })}</p>}
              <p className="basis-full text-xs text-muted">{product.taxInclusive ? t("cart.gstIncludedShort") : t("cart.gstExtraShort", { rate: product.gstRate })}</p>
            </div>
          ) : (
            <Badge>{t("cart.state.unavailable")}</Badge>
          )}

          {product.variants.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-semibold">{t("cart.product.selectPack")}</p>
              <div role="radiogroup" aria-label={t("cart.packSize")} className="flex flex-wrap gap-2">
                {product.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    role="radio"
                    aria-checked={v.id === variant?.id}
                    onClick={() => {
                      setSelectedId(v.id);
                      setQty(1);
                    }}
                    className={`min-h-11 rounded-theme border px-3 py-1.5 text-sm font-semibold transition-colors sm:px-4 sm:py-2 ${
                      v.id === variant?.id ? "border-2 border-primary bg-surface-tint" : "border-border bg-surface hover:border-primary"
                    } ${v.state !== "ok" ? "text-muted line-through" : ""}`}
                  >
                    {v.name}
                    <span className="block text-xs font-normal text-muted">
                      {formatMoney(v.price, locale)}
                      {v.offPercent >= 1 && <span className="ml-1 font-semibold text-success">{t("common.offPercent", { percent: v.offPercent })}</span>}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
            {canAdd && <QuantityStepper value={quantity} max={maxQty} onChange={setQty} label={t("cart.product.quantity")} />}
            <span className="hidden min-w-48 flex-1 lg:flex">
              <Button icon="cart" onClick={addToCart} loading={add.isPending} disabled={!canAdd} className="flex-1 sm:py-3">
                {t("cart.product.addToCart")}
              </Button>
            </span>
            {isVisible("wishlist") && (
              <Button
                variant="secondary"
                icon="heart"
                onClick={toggleWish}
                loading={wish.isPending}
                aria-pressed={product.inWishlist}
                className={product.inWishlist ? "text-danger [&_svg]:fill-current" : ""}
              >
                {t(product.inWishlist ? "cart.wishlist.remove" : "cart.wishlist.add")}
              </Button>
            )}
          </div>
          {variant?.cartQuantity > 0 && (
            <p className="text-xs font-semibold text-primary">
              {t("cart.inCart", { count: variant.cartQuantity })} ·{" "}
              <Link href={cartHref.cart} className="underline">
                {t("cart.product.goToCart")}
              </Link>
            </p>
          )}
          <ProductFacts product={{ ...product, images: product.imageDetails || [] }} showManufacturer />
        </div>
      </article>

      <RelatedProducts product={product} shopId={shopId} />
      {isFeatureEnabled("reviews") && <ProductReviews productId={product.id} />}
      {/* Phone: daam + "Cart mein daalo" hamesha neeche dikhe */}
      {variant && (
        <StickyActionBar>
          <span className="min-w-0 max-w-[40%] shrink-0">
            <span className="block truncate text-xs text-muted">
              {variant.name}
              {variant.offPercent >= 1 && <span className="font-semibold text-success"> · {t("common.offPercent", { percent: variant.offPercent })}</span>}
            </span>
            <span className="block truncate font-heading text-base font-bold tabular-nums">{formatMoney(variant.price, locale)}</span>
          </span>
          <Button size="bar" variant={variant.cartQuantity > 0 ? "secondary" : "primary"} icon={variant.cartQuantity > 0 ? undefined : "cart"} onClick={addToCart} loading={add.isPending} disabled={!canAdd} className="flex-1 whitespace-nowrap max-sm:px-2">
            {t("cart.product.addToCart")}
          </Button>
          {/* Ye pack cart mein aa gaya: seedha cart */}
          {variant.cartQuantity > 0 && (
            <Button size="bar" icon="cart" onClick={() => router.push(cartHref.cart)} className="flex-1 whitespace-nowrap max-sm:px-2">
              {t("cart.product.goToCart")}
            </Button>
          )}
        </StickyActionBar>
      )}
    </div>
  );
}

/** Usi shreni ke aur bikne wale products (Stitch: "Related crop protection & nutrients") */
function RelatedProducts({ product, shopId }) {
  const { t } = useI18n();
  const related = useCatalog({ shopId, categoryId: product.category?.id ? String(product.category.id) : "", sort: "popular", page: 1, limit: 5 }, { enabled: Boolean(product.category?.id) });
  const items = (related.data?.products || []).filter((p) => p.id !== product.id).slice(0, 4);
  if (!items.length) return null;
  return (
    <section aria-labelledby="related-title" className="space-y-4">
      <h2 id="related-title" className="font-heading text-lg font-semibold sm:text-2xl">
        {t("cart.product.related")}
      </h2>
      <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
        {items.map((p) => (
          <ProductCard key={p.id} product={p} shopId={shopId} />
        ))}
      </div>
    </section>
  );
}
