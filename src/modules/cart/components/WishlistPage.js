"use client";

import Link from "next/link";
import { EmptyState, ErrorBanner, Icon, SkeletonRows } from "@/components/ui";
import { useI18n } from "@/i18n";
import { useWishlist } from "../hooks/useCartQueries";
import { useRatingSummaries } from "@/modules/reviews/hooks/useReviews";
import { cartHref } from "../config/navigation";
import ShoppingFrame from "./ShoppingFrame";
import ProductCard from "./ProductCard";
import CartLink from "./CartLink";

// Customer ki wishlist (chuni hui shop): band / stock khatam product bhi dikhte hain (haalat ke saath).
export default function WishlistPage() {
  const { t } = useI18n();
  return (
    <ShoppingFrame title={t("cart.wishlist.title")} description={t("cart.wishlist.description")} actions={(shopId) => <CartLink shopId={shopId} />}>
      {(shopId) => <WishlistGrid shopId={shopId} />}
    </ShoppingFrame>
  );
}

function WishlistGrid({ shopId }) {
  const { t } = useI18n();
  const wishlist = useWishlist(shopId);
  const ratings = useRatingSummaries((wishlist.data || []).map((p) => p.id)).data || {};

  if (wishlist.isPending) {
    return (
      <div className="rounded-card border border-border bg-surface">
        <SkeletonRows rows={4} />
      </div>
    );
  }
  if (wishlist.error) return <ErrorBanner error={wishlist.error} onRetry={() => wishlist.refetch()} />;
  if (!wishlist.data.length) {
    return (
      <div className="rounded-card border border-border bg-surface">
        <EmptyState
          icon="heart"
          title={t("cart.wishlist.emptyTitle")}
          message={t("cart.wishlist.emptyMessage")}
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
  return (
    <div aria-busy={wishlist.isFetching} className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {wishlist.data.map((p) => (
        <ProductCard key={p.id} product={p} shopId={shopId} rating={ratings[p.id]} />
      ))}
    </div>
  );
}
