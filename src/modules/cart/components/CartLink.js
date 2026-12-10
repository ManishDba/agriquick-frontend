"use client";

import Link from "next/link";
import { Icon } from "@/components/ui";
import { useI18n } from "@/i18n";
import { useCart } from "../hooks/useCartQueries";
import { cartHref } from "../config/navigation";

/** "Cart (3)" button: catalog/wishlist ke upar */
export default function CartLink({ shopId }) {
  const { t } = useI18n();
  const count = useCart(shopId).data?.summary.itemCount || 0;
  return (
    <Link
      href={cartHref.cart}
      className="inline-flex items-center gap-2 rounded-theme bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-secondary hover:text-secondary-foreground"
    >
      <Icon name="cart" />
      {t("cart.nav.cart")}
      {count > 0 && <span className="rounded-full bg-surface px-2 py-0.5 font-mono text-xs text-primary tabular-nums">{count}</span>}
    </Link>
  );
}
