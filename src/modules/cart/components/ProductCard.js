"use client";

import { useState } from "react";
import Link from "next/link";
import { Badge, Button, Icon, useNotify } from "@/components/ui";
import { RatingBadge } from "@/modules/reviews/components/Stars";
import { useI18n } from "@/i18n";
import { formatMoney, formatQty } from "@/lib/format";
import { useAddToCart, useToggleWishlist } from "../hooks/useCartQueries";
import { cartHref } from "../config/navigation";

// Product card (catalog + wishlist): pack chuno, cart mein jodo, wishlist ka dil.
// product = backend card { variants: [{ id, name, price, stock, state, maxQuantity, cartQuantity }], status, inWishlist }
// rating = { average, count } (reviews module se; na ho to kuch nahi). Naam / tasveer -> product page.
export default function ProductCard({ product, shopId, rating }) {
  const { t, locale } = useI18n();
  const notify = useNotify();
  const add = useAddToCart();
  const wish = useToggleWishlist();
  const firstOk = product.variants.find((v) => v.state === "ok") || product.variants[0];
  const [selectedId, setSelectedId] = useState(firstOk?.id);
  const variant = product.variants.find((v) => v.id === selectedId) || firstOk;

  const canAdd = variant && variant.state === "ok" && variant.cartQuantity < variant.maxQuantity;
  const meta = [product.brand?.name, product.category?.name].filter(Boolean).join(" · ");

  const addToCart = () =>
    add.mutate(
      { shopId, variantId: variant.id, quantity: 1 },
      {
        onSuccess: () => notify.success(t("cart.added", { name: `${product.name} (${variant.name})` })),
        onError: (err) => notify.error(err),
      }
    );
  const toggleWish = () =>
    wish.mutate(
      { shopId, productId: product.id, add: !product.inWishlist },
      {
        onSuccess: () => notify.success(t(product.inWishlist ? "cart.wishlist.removed" : "cart.wishlist.added")),
        onError: (err) => notify.error(err),
      }
    );

  let stockLine;
  if (!variant || product.status === "unavailable") stockLine = <span className="text-muted">{t("cart.state.unavailable")}</span>;
  else if (variant.state === "out_of_stock") stockLine = <span className="text-danger">{t("cart.state.out_of_stock")}</span>;
  else stockLine = <span className="text-success">{variant.stock > 0 ? t("cart.state.inStockCount", { count: formatQty(variant.stock, locale) }) : t("cart.state.ok")}</span>;

  return (
    <article className="flex h-full flex-col justify-between gap-4 rounded-card border border-border bg-surface p-4 shadow-card transition-shadow hover:shadow-raised">
      <div className="flex flex-col gap-3">
        <div className="relative h-40 overflow-hidden rounded-theme bg-surface-muted">
          <Link href={cartHref.product(product.id, shopId)} tabIndex={-1} aria-hidden className="block h-full">
            {product.image ? (
              // eslint-disable-next-line @next/next/no-img-element -- upload kiya hua image (storage URL)
              <img src={product.image} alt="" className={`h-full w-full object-cover ${product.status === "unavailable" ? "opacity-50 grayscale" : ""}`} />
            ) : (
              <span className="flex h-full items-center justify-center text-primary">
                <Icon name="package" size={40} />
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={toggleWish}
            disabled={wish.isPending}
            aria-pressed={product.inWishlist}
            aria-label={t(product.inWishlist ? "cart.wishlist.remove" : "cart.wishlist.add")}
            title={t(product.inWishlist ? "cart.wishlist.remove" : "cart.wishlist.add")}
            className="absolute left-2 top-2 flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface/95 transition-colors hover:border-danger disabled:opacity-60"
          >
            <Heart filled={product.inWishlist} />
          </button>
          {variant && (
            <span className="absolute right-2 top-2 rounded-full border border-border bg-surface/95 px-2.5 py-0.5 text-xs font-semibold">{variant.name}</span>
          )}
        </div>

        <div className="flex flex-col gap-1">
          {meta && <p className="truncate text-xs font-semibold text-muted">{meta}</p>}
          <h2 className="font-semibold leading-snug">
            <Link href={cartHref.product(product.id, shopId)} className="hover:text-primary hover:underline">
              {product.name}
            </Link>
          </h2>
          <RatingBadge summary={rating} />
          <p className="text-xs font-semibold">{stockLine}</p>
        </div>

        {product.variants.length > 1 && (
          <div role="radiogroup" aria-label={t("cart.packSize")} className="flex flex-wrap gap-1.5">
            {product.variants.map((v) => (
              <button
                key={v.id}
                type="button"
                role="radio"
                aria-checked={v.id === variant?.id}
                onClick={() => setSelectedId(v.id)}
                className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors ${
                  v.id === variant?.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface hover:border-primary"
                } ${v.state !== "ok" ? "line-through opacity-70" : ""}`}
              >
                {v.name}
              </button>
            ))}
          </div>
        )}
      </div>

      <footer className="flex items-end justify-between gap-3 border-t border-border pt-3">
        <div className="min-w-0">
          {variant ? (
            <>
              <p className="font-mono text-lg font-semibold tabular-nums">{formatMoney(variant.price, locale)}</p>
              <p className="text-xs text-muted">
                {product.taxInclusive ? t("cart.gstIncludedShort") : t("cart.gstExtraShort", { rate: product.gstRate })}
              </p>
            </>
          ) : (
            <Badge>{t("cart.state.unavailable")}</Badge>
          )}
          {variant?.cartQuantity > 0 && <p className="mt-1 text-xs font-semibold text-primary">{t("cart.inCart", { count: variant.cartQuantity })}</p>}
        </div>
        <Button icon="cart" onClick={addToCart} loading={add.isPending} disabled={!canAdd}>
          {t("cart.add")}
        </Button>
      </footer>
    </article>
  );
}

/** Dil: bhara (wishlist mein) / khaali */
function Heart({ filled }) {
  return (
    <span className={filled ? "text-danger [&_svg]:fill-current" : "text-muted"}>
      <Icon name="heart" />
    </span>
  );
}
