"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Icon } from "@/components/ui";
import { useAuth, LOGIN_PATH, UserMenu, dashboardFor } from "@/modules/auth";
import { useShoppingShop, useCart, useStorefront, cartHref, GuestCartSync } from "@/modules/cart";
import { NotificationBell } from "@/modules/notifications";
import { getNavigation } from "@/config/navigation";
import { LanguageToggle, useI18n } from "@/i18n";
import BrandLogo from "@/theme/components/BrandLogo";
import BottomTabBar from "@/components/mobile/BottomTabBar";
import { InstallBanner, AppActions } from "@/components/pwa";

// Customer / guest ka dhancha (ui/agriquick_customer_home jaisa): shop ki patti, header (khoj, login / bell + account,
// cart), login wale customer ke pages ka sub-header, page, footer. Home aur saare customer pages isi mein.
export const catalogHref = (params = {}) => {
  const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== "" && v != null)).toString();
  return `${cartHref.catalog}${qs ? `?${qs}` : ""}`;
};

export default function StoreShell({ children, wide = true }) {
  const { shopId, shop: shopRef } = useShoppingShop();
  const store = useStorefront(shopId);
  const shop = store.data?.shop || shopRef;
  return (
    // Mobile / tablet: neeche tab bar - uske peeche content na chhupe (pb)
    <div className="flex min-h-dvh flex-col bg-background pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">
      <GuestCartSync />
      <TopBar shop={shop} />
      <StoreHeader shopId={shopId} />
      <CustomerNav />
      <main className={`mx-auto flex w-full flex-1 flex-col gap-6 px-4 py-6 pb-16 lg:px-8 xl:px-12 ${wide ? "" : "max-w-5xl"}`}>{children}</main>
      <StoreFooter shop={shop} categories={store.data?.categories || []} />
      <StoreTabBar shopId={shopId} />
      <InstallBanner />
    </div>
  );
}

function TopBar({ shop }) {
  const { t } = useI18n();
  if (!shop) return null;
  const place = [shop.address, shop.city].filter(Boolean).join(", ");
  return (
    // Phone: ek hi line (naam + call); tablet / badi screen: pata + helpline bhi
    <div className="bg-primary text-primary-foreground">
      <div className="flex w-full items-center justify-between gap-2 px-4 py-1.5 text-sm md:flex-wrap md:py-2 lg:px-8 xl:px-12">
        <span className="flex min-w-0 items-center gap-2">
          <Icon name="store" size={16} className="text-accent" />
          <span className="truncate">{shop.name}</span>
          {place && <span className="hidden text-primary-container md:inline">· {place}</span>}
        </span>
        {shop.phone && (
          <a href={`tel:${shop.phone}`} aria-label={t("store.helpline", { phone: shop.phone })} className="flex shrink-0 items-center gap-1.5 text-xs font-semibold text-primary-container hover:text-primary-foreground">
            <Icon name="phone" size={14} />
            <span className="hidden md:inline">{t("store.helpline", { phone: shop.phone })}</span>
          </a>
        )}
      </div>
    </div>
  );
}

function StoreHeader({ shopId }) {
  const { t } = useI18n();
  const router = useRouter();
  const { status, user } = useAuth();
  const cart = useCart(shopId);
  const count = cart.data?.summary?.itemCount || 0;
  const [q, setQ] = useState("");
  const search = (e) => {
    e.preventDefault();
    router.push(catalogHref({ q: q.trim() }));
  };

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface">
      <div className="flex w-full items-center justify-between gap-4 px-4 py-3 lg:px-8 xl:px-12">
        <Link href="/" className="flex min-w-0 items-center gap-2.5 md:max-w-xs lg:max-w-sm">
          <BrandLogo size={40} />
          <span className="hidden text-xs font-semibold text-muted xl:inline">{t("store.tagline")}</span>
        </Link>
        <form onSubmit={search} role="search" className="hidden max-w-2xl flex-1 md:flex">
          <label className="relative flex w-full items-center">
            <span className="sr-only">{t("common.search")}</span>
            <Icon name="search" size={18} className="pointer-events-none absolute left-4 text-muted" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("store.searchPlaceholder")}
              className="w-full rounded-full border border-border bg-background py-2.5 pl-11 pr-4 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </label>
        </form>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <span className="hidden sm:block">
            <LanguageToggle />
          </span>
          {/* Cart ke paas: app install + share (aasani se) */}
          <AppActions />
          {status === "authenticated" ? (
            <>
              <NotificationBell />
              <UserMenu />
            </>
          ) : (
            <Link
              href={`${LOGIN_PATH}?next=/`}
              aria-label={t("store.loginSignup")}
              className="inline-flex items-center gap-1.5 rounded-theme border border-border px-2.5 py-2 text-sm font-semibold hover:bg-surface-tint sm:px-3"
            >
              <Icon name="user" size={16} className="text-muted" />
              <span className="hidden sm:inline">{t("store.loginSignup")}</span>
            </Link>
          )}
          <Link
            href={cartHref.cart}
            aria-label={t("store.cartAria", { count })}
            className="relative hidden items-center gap-2 rounded-theme bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-secondary hover:text-secondary-foreground sm:px-4 lg:inline-flex"
          >
            <Icon name="cart" size={18} />
            <span className="hidden sm:inline">{t("store.cart")}</span>
            <span role="status" className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-bold tabular-nums text-accent-foreground">
              {count}
            </span>
          </Link>
        </div>
      </div>
      {/* Mobile: khoj neeche */}
      <form onSubmit={search} role="search" className="border-t border-border px-4 py-2 md:hidden">
        <label className="relative flex items-center">
          <span className="sr-only">{t("common.search")}</span>
          <Icon name="search" size={18} className="pointer-events-none absolute left-4 text-muted" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("store.searchPlaceholder")}
            className="w-full rounded-full border border-border bg-background py-2 pl-11 pr-4 text-sm outline-none focus:border-primary"
          />
        </label>
      </form>
    </header>
  );
}

/** Mobile / tablet (ui/pwa_mobile_customer_*): Home, Catalog, Cart (ginti), Account (guest: login) */
function StoreTabBar({ shopId }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const { status, user } = useAuth();
  const cart = useCart(shopId);
  const under = (p) => pathname === p || pathname.startsWith(`${p}/`);
  const account = status === "authenticated" ? dashboardFor(user) : `${LOGIN_PATH}?next=${encodeURIComponent(pathname || "/")}`;
  const tabs = [
    { key: "home", label: t("store.nav.home"), icon: "home", href: "/", active: pathname === "/" },
    { key: "catalog", label: t("store.nav.catalog"), icon: "grid", href: cartHref.catalog, active: under(cartHref.catalog) },
    { key: "cart", label: t("store.cart"), icon: "cart", href: cartHref.cart, active: under(cartHref.cart) || under(cartHref.checkout), badge: cart.data?.summary?.itemCount || 0 },
    {
      key: "account",
      label: t(status === "authenticated" ? "store.nav.account" : "store.nav.login"),
      icon: "user",
      href: account,
      active: status === "authenticated" && (under(dashboardFor(user)) || under("/dashboard/profile")),
    },
  ];
  return <BottomTabBar tabs={tabs} label={t("store.nav.tabs")} />;
}

/** Sub-header: login wale customer ke apne pages (orders, khata, wishlist...) - chhoti screen par sarakne wala */
function CustomerNav() {
  const { t } = useI18n();
  const pathname = usePathname();
  const { status, user, can } = useAuth();
  if (status !== "authenticated") return null;
  const items = [{ href: "/", labelKey: "store.nav.home", icon: "home", exact: true }, ...getNavigation(can, user?.role?.scope, user?.role?.key)];
  const active = (i) => (i.exact ? pathname === i.href : pathname === i.href || pathname.startsWith(`${i.href}/`) || Boolean(i.activePaths?.some((p) => pathname.startsWith(p))));
  return (
    <nav aria-label={t("common.mainNav")} className="border-b border-border bg-surface">
      <ul className="flex w-full gap-1 overflow-x-auto px-4 py-1.5 [scrollbar-width:none] lg:px-8 xl:px-12 [&::-webkit-scrollbar]:hidden">
        {items.map((i) => (
          // Home / Shop / Cart: phone + tablet par neeche tab bar mein hain - yahan sirf badi screen par
          <li key={i.href} className={`shrink-0 ${["/", cartHref.catalog, cartHref.cart].includes(i.href) ? "hidden lg:block" : ""}`}>
            <Link
              href={i.href}
              aria-current={active(i) ? "page" : undefined}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold transition-colors ${active(i) ? "bg-primary text-primary-foreground" : "text-muted hover:bg-surface-tint hover:text-text"}`}
            >
              <Icon name={i.icon} size={16} />
              {t(i.labelKeyByScope?.[user?.role?.scope] || i.labelKey)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function StoreFooter({ shop, categories }) {
  const { t } = useI18n();
  const top = categories.filter((c) => !c.parentId).slice(0, 6);
  return (
    // Phone par nahi (app jaisa, ui/pwa_mobile_*): dukaan / call upar ki patti mein
    <footer className="hidden bg-primary text-primary-foreground md:block">
      <div className="grid w-full grid-cols-1 gap-8 px-4 py-10 md:grid-cols-4 lg:px-8 xl:px-12">
        <div className="flex flex-col gap-2">
          <BrandLogo size={36} inverse />
          <p className="text-sm text-primary-container">{t("store.footer.about")}</p>
        </div>
        <div className="flex flex-col gap-2">
          <h3 className="font-semibold">{t("store.footer.categories")}</h3>
          <ul className="flex flex-col gap-1.5 text-sm text-primary-container">
            {top.map((c) => (
              <li key={c.id}>
                <Link href={catalogHref({ category: c.id })} className="hover:text-primary-foreground hover:underline">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-2">
          <h3 className="font-semibold">{t("store.footer.payments")}</h3>
          <ul className="flex flex-col gap-1.5 text-sm text-primary-container">
            <li>{t("store.footer.payCash")}</li>
            <li>{t("store.footer.payUpi")}</li>
            <li>{t("store.footer.payKhata")}</li>
          </ul>
        </div>
        <div className="flex flex-col gap-2">
          <h3 className="font-semibold">{t("store.footer.contact")}</h3>
          {shop ? <p className="text-sm text-primary-container">{[shop.name, shop.address, shop.city, shop.state, shop.pincode, shop.phone].filter(Boolean).join(" · ")}</p> : null}
        </div>
      </div>
    </footer>
  );
}
