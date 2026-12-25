"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Icon, useNotify } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { formatMoney } from "@/lib/format";
import { useI18n } from "@/i18n";
import { cartHref } from "../config/navigation";
import { loginHref, useCart, useValidateCart } from "../hooks/useCartQueries";

// Phone / tablet: cart mein saman ho to khareedari ke pages par neeche hari patti (tab bar ke upar):
// ginti + kul daam (chhoone par cart) aur seedha Checkout. Product page par nahi - wahan uski apni patti hai.
const SHOWN_ON = ["/", cartHref.catalog, cartHref.wishlist];

export default function CartBar({ shopId }) {
  const { t, locale } = useI18n();
  const pathname = usePathname();
  const router = useRouter();
  const notify = useNotify();
  const { status } = useAuth();
  const summary = useCart(shopId).data?.summary;
  const check = useValidateCart();
  if (!SHOWN_ON.includes(pathname) || !summary?.itemCount) return null;

  const checkout = () =>
    check.mutate(
      { shopId },
      {
        // Guest: pehle login (cart account mein judti hai), phir checkout
        onSuccess: () => router.push(status === "unauthenticated" ? loginHref(cartHref.checkout) : cartHref.checkout),
        // Stock / daam badla: cart page par dikkat line ke saath dikhti hai
        onError: (err) => {
          notify.error(err);
          router.push(cartHref.cart);
        },
      },
    );

  return (
    <>
      <div aria-hidden className="h-16 lg:hidden" />
      <aside
        aria-label={t("cart.bar.label")}
        className="aq-cart-bar fixed inset-x-3 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-2xl items-center gap-2 rounded-xl bg-primary p-1.5 pl-3 text-primary-foreground shadow-raised motion-safe:animate-[aq-cart-bar-in_220ms_cubic-bezier(.2,.8,.2,1)] lg:hidden"
      >
        <Link href={cartHref.cart} className="flex min-h-10 min-w-0 flex-1 touch-manipulation items-center gap-2.5">
          <Icon name="cart" size={20} />
          <span className="min-w-0 leading-tight">
            <span aria-live="polite" className="block truncate text-sm font-bold tabular-nums">
              {t(summary.itemCount === 1 ? "cart.bar.item" : "cart.bar.items", { count: summary.itemCount })} · {formatMoney(summary.total, locale)}
            </span>
            <span className="block truncate text-xs opacity-90">{t("cart.bar.view")}</span>
          </span>
        </Link>
        <button
          type="button"
          onClick={checkout}
          disabled={check.isPending}
          aria-busy={check.isPending || undefined}
          className="inline-flex min-h-10 shrink-0 touch-manipulation items-center gap-1 rounded-lg bg-primary-foreground px-3.5 text-sm font-bold text-primary transition-transform active:scale-[0.98] disabled:opacity-70"
        >
          {t("cart.bar.checkout")}
          {check.isPending ? <span aria-hidden className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" /> : <Icon name="chevronRight" size={16} />}
        </button>
      </aside>
    </>
  );
}
