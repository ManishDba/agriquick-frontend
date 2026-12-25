"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Icon, VoiceSearchButton } from "@/components/ui";
import { useAuth, LOGIN_PATH, UserMenu, LogoutButton, dashboardFor } from "@/modules/auth";
import { useShoppingShop, useCart, useStorefront, cartHref, GuestCartSync, CartBar } from "@/modules/cart";
import { NotificationBell } from "@/modules/notifications";
import { getNavigation } from "@/config/navigation";
import { isFeatureEnabled } from "@/config/features";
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

// Shreni (category slug) -> icon (home ki tiles + menu bar ka dropdown)
const CATEGORY_ICON = {
  fertilizers: "package",
  seeds: "sprout",
  pesticides: "shield",
  insecticides: "bug",
  herbicides: "leaf",
  fungicides: "shieldCheck",
  "plant-growth-regulators": "flask",
  "farm-equipment": "tractor",
};
export const categoryIcon = (slug) => CATEGORY_ICON[slug] || "package";
const ORDERS_HREF = "/dashboard/orders";

export default function StoreShell({ children, wide = true }) {
  const { shopId, shop: shopRef } = useShoppingShop();
  const store = useStorefront(shopId);
  const shop = store.data?.shop || shopRef;
  const pathname = usePathname();
  const cartCount = useCart(shopId).data?.summary?.itemCount || 0;
  return (
    // Mobile / tablet: neeche tab bar - uske peeche content na chhupe (pb)
    <div className="flex min-h-dvh flex-col bg-background pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">
      <GuestCartSync />
      <TopBar shop={shop} />
      <StoreHeader shopId={shopId} shop={shop} categories={store.data?.categories || []} />
      <StoreNav categories={store.data?.categories || []} />
      <main className={`mx-auto flex w-full flex-1 flex-col gap-5 px-4 py-4 pb-6 sm:gap-6 sm:py-6 lg:px-8 lg:pb-16 xl:px-12 ${wide ? "" : "max-w-5xl"}`}>{children}</main>
      <StoreFooter shop={shop} categories={store.data?.categories || []} />
      <CartBar shopId={shopId} />
      <StoreTabBar shopId={shopId} />
      {/* App install ka sujhav sirf home par (product / cart par neeche ka "Cart mein daalo" na dhake); cart mein saman ho to
          wahan cart ki patti */}
      {pathname === "/" && !cartCount && <InstallBanner />}
    </div>
  );
}

function TopBar({ shop }) {
  const { t } = useI18n();
  if (!shop) return null;
  const place = [shop.address, shop.city].filter(Boolean).join(", ");
  return (
    // Phone: ek hi line (naam + call); tablet / badi screen: pata + helpline bhi
    <div className="hidden border-b border-border bg-surface-muted text-muted md:block">
      <div className="flex w-full items-center justify-between gap-2 px-4 py-1.5 text-sm md:flex-wrap md:py-1 lg:px-8 xl:px-12">
        <span className="flex min-w-0 items-center gap-2">
          <Icon name="mapPin" size={16} className="text-primary" />
          <span className="truncate font-semibold text-text">{shop.name}</span>
          {place && <span className="hidden md:inline">· {place}</span>}
        </span>
        {shop.phone && (
          <a href={`tel:${shop.phone}`} aria-label={t("store.helpline", { phone: shop.phone })} className="flex shrink-0 items-center gap-1.5 text-xs font-semibold text-primary hover:underline">
            <Icon name="phone" size={14} />
            <span className="hidden md:inline">{t("store.helpline", { phone: shop.phone })}</span>
          </a>
        )}
      </div>
    </div>
  );
}

function StoreHeader({ shopId, shop, categories }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const { status, user } = useAuth();
  const cart = useCart(shopId);
  const count = cart.data?.summary?.itemCount || 0;
  const [q, setQ] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const atHome = pathname === "/";
  // Wapas: app ke andar se aaye to pichla page, seedha link se khula to home
  const goBack = () => (window.history.length > 1 ? router.back() : router.push("/"));
  const search = (e) => {
    e.preventDefault();
    router.push(catalogHref({ q: q.trim() }));
  };

  // Mic se: jo suna wahi khoj box mein, aur seedha nateeje
  const onVoice = (text) => {
    setQ(text);
    router.push(catalogHref({ q: text }));
  };

  return (
    // Phone (design): hara header - menu, logo, cart ek line mein, neeche safed khoj. Tablet / PC: safed header.
    // z: menu (☰) isi header ke andar khulta hai - tab bar (z-30) aur install patti (z-40) ke upar rahe
    <header className="sticky top-0 z-[45] bg-primary pt-[env(safe-area-inset-top)] text-primary-foreground md:border-b md:border-border md:bg-surface md:text-text">
      <div className="flex w-full items-center justify-between gap-2 px-4 py-2.5 sm:gap-3 md:py-2 lg:px-8 xl:px-12">
        <div className="flex min-w-0 items-center gap-1.5 max-sm:flex-1 md:gap-2.5">
          {/* Phone: andar ke page par "wapas" (app jaisa); home par menu. Tablet: hamesha menu */}
          {!atHome && (
            <button type="button" onClick={goBack} aria-label={t("common.back")} className="-ml-2 flex h-11 w-11 shrink-0 touch-manipulation items-center justify-center rounded-full hover:bg-primary-foreground/10 active:scale-95 md:hidden">
              <Icon name="arrowLeft" size={22} />
            </button>
          )}
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label={t("common.openMenu")}
            aria-expanded={menuOpen}
            className={`-ml-2 h-11 w-11 shrink-0 touch-manipulation items-center justify-center rounded-full hover:bg-primary-foreground/10 active:scale-95 md:flex md:text-muted md:hover:bg-surface-muted lg:hidden ${atHome ? "flex" : "hidden"}`}
          >
            <Icon name="menu" size={22} />
          </button>
          {/* Phone: logo + naam menu aur bell/cart ke beech ki jagah mein, beech mein */}
          <Link href="/" className="flex min-w-0 items-center gap-2 max-sm:flex-1 max-sm:justify-center md:max-w-xs lg:max-w-sm">
            <span className="min-w-0 md:hidden">
              <BrandLogo size={32} inverse stacked />
            </span>
            <span className="hidden min-w-0 md:block">
              <BrandLogo size={34} />
            </span>
            <span className="hidden text-xs font-semibold text-muted xl:inline">{t("store.tagline")}</span>
          </Link>
        </div>
        <form onSubmit={search} role="search" className="relative hidden max-w-2xl flex-1 md:flex">
          <label className="relative flex w-full items-center">
            <span className="sr-only">{t("common.search")}</span>
            <Icon name="search" size={18} className="pointer-events-none absolute left-4 text-muted" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("store.searchPlaceholder")}
              className="w-full rounded-full border border-border bg-background py-2 pl-11 pr-12 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </label>
          <VoiceSearchButton lang={locale === "hi" ? "hi-IN" : "en-IN"} hint={t("store.voiceHint")} onResult={onVoice} />
        </form>
        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden sm:block">
            <LanguageToggle />
          </span>
          {/* Cart ke paas: app install + share (aasani se). Phone par menu mein */}
          <span className="hidden items-center gap-2 md:flex">
            <AppActions />
          </span>
          {status === "authenticated" ? (
            <>
              <NotificationBell onBrand />
              <span className="hidden md:block">
                <UserMenu />
              </span>
            </>
          ) : (
            <Link
              href={`${LOGIN_PATH}?next=/`}
              aria-label={t("store.loginSignup")}
              className="hidden items-center gap-1.5 rounded-theme border border-border px-2.5 py-2 text-sm font-semibold hover:bg-surface-tint sm:inline-flex sm:px-3"
            >
              <Icon name="user" size={16} className="text-muted" />
              <span className="hidden sm:inline">{t("store.loginSignup")}</span>
            </Link>
          )}
          <Link
            href={cartHref.cart}
            aria-label={t("store.cartAria", { count })}
            // Phone: gol button (bell jaisa); badi screen: "Cart" likha. Ginti dono par kone mein laal gol (bell jaisi)
            className="relative inline-flex h-11 w-11 touch-manipulation items-center justify-center gap-2 rounded-full text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-foreground/10 active:scale-95 sm:h-9 sm:w-auto sm:rounded-theme sm:border-transparent sm:bg-primary-foreground/15 sm:px-4 md:bg-primary md:hover:bg-secondary md:hover:text-secondary-foreground"
          >
            <Icon name="cart" size={20} />
            <span className="hidden sm:inline">{t("store.cart")}</span>
            {count > 0 && (
              <span aria-hidden className="absolute -right-0.5 -top-0.5 min-w-5 rounded-full bg-danger px-1 text-center text-[11px] font-bold leading-5 tabular-nums text-surface sm:-right-1.5 sm:-top-1.5">
                {count > 9 ? "9+" : count}
              </span>
            )}
          </Link>
        </div>
      </div>
      {/* Mobile: khoj neeche */}
      <form onSubmit={search} role="search" className="px-4 pb-3 md:hidden">
        <div className="relative">
          <label className="relative flex items-center">
            <span className="sr-only">{t("common.search")}</span>
            <Icon name="search" size={18} className="pointer-events-none absolute left-4 text-muted" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("store.searchPlaceholder")}
              className="w-full rounded-theme border border-transparent bg-surface py-2 pl-10 pr-12 text-sm text-text shadow-card outline-none placeholder:text-muted focus:ring-2 focus:ring-accent"
            />
          </label>
          <VoiceSearchButton lang={locale === "hi" ? "hi-IN" : "en-IN"} hint={t("store.voiceHint")} onResult={onVoice} />
        </div>
      </form>
      {menuOpen && <StoreMenu shop={shop} categories={categories} onClose={() => setMenuOpen(false)} />}
    </header>
  );
}

/** Phone / tablet ka menu (☰): dukaan, pages, categories, bhasha, app install / share */
function StoreMenu({ shop, categories, onClose }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const { status, user, can } = useAuth();
  const authed = status === "authenticated";
  const mine = authed ? getNavigation(can, user?.role?.scope, user?.role?.key).filter((i) => ![cartHref.catalog, cartHref.cart].includes(i.href)) : [];
  const panel = useRef(null);
  useEffect(() => {
    panel.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden"; // peeche ka page na sarke
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);
  const on = (href) => pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
  const row = (href, icon, label) => (
    <li key={href}>
      <Link
        href={href}
        onClick={onClose}
        aria-current={on(href) ? "page" : undefined}
        className={`flex items-center gap-3 rounded-theme px-3 py-2.5 text-sm font-semibold transition-colors ${on(href) ? "bg-surface-tint text-primary" : "hover:bg-surface-muted"}`}
      >
        <Icon name={icon} size={18} className="text-primary" />
        <span className="min-w-0 truncate">{label}</span>
      </Link>
    </li>
  );
  const top = categories.filter((c) => !c.parentId);
  return (
    <div className="fixed inset-0 z-50 text-text lg:hidden" onKeyDown={(e) => e.key === "Escape" && onClose()}>
      <button type="button" aria-label={t("common.close")} onClick={onClose} className="absolute inset-0 bg-black/50 motion-safe:animate-[aq-fade-in_150ms_ease-out]" />
      <aside
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={t("common.mainNav")}
        className="relative flex h-full w-80 max-w-[85vw] flex-col bg-surface shadow-raised outline-none motion-safe:animate-[aq-slide-in_200ms_ease-out]"
      >
        <div className="flex shrink-0 items-center justify-between gap-2 bg-primary px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] text-primary-foreground">
          <BrandLogo size={34} inverse />
          <button type="button" onClick={onClose} aria-label={t("common.close")} className="shrink-0 rounded-theme p-2 hover:bg-primary-foreground/10">
            <Icon name="close" size={20} />
          </button>
        </div>
        {shop && (
          <div className="shrink-0 border-b border-border px-4 py-3 text-sm">
            <p className="flex items-center gap-2 font-semibold">
              <Icon name="mapPin" size={16} className="shrink-0 text-primary" />
              <span className="min-w-0 truncate">{shop.name}</span>
            </p>
            {[shop.address, shop.city].filter(Boolean).length > 0 && <p className="mt-0.5 pl-6 text-xs text-muted">{[shop.address, shop.city].filter(Boolean).join(", ")}</p>}
            {shop.phone && (
              <a href={`tel:${shop.phone}`} className="mt-2 ml-6 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline">
                <Icon name="phone" size={14} />
                {t("store.helpline", { phone: shop.phone })}
              </a>
            )}
          </div>
        )}
        {/* Sirf list sarakti hai; neeche ki patti (logout) hamesha dikhti hai */}
        <nav className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain p-3">
          <ul className="flex flex-col gap-0.5">
            {row("/", "home", t("store.nav.home"))}
            {row(cartHref.catalog, "store", t("store.nav.allProducts"))}
            {!authed && row(`${LOGIN_PATH}?next=${encodeURIComponent(pathname || "/")}`, "user", t("store.loginSignup"))}
          </ul>
          {mine.length > 0 && (
            <div>
              <p className="px-3 pb-1 text-xs font-semibold text-muted">{t("store.nav.myAccount")}</p>
              <ul className="flex flex-col gap-0.5">{mine.map((i) => row(i.href, i.icon, t(i.labelKeyByScope?.[user?.role?.scope] || i.labelKey)))}</ul>
            </div>
          )}
          {top.length > 0 && (
            <div>
              <p className="px-3 pb-1 text-xs font-semibold text-muted">{t("store.nav.categories")}</p>
              <ul className="flex flex-col gap-0.5">{top.map((c) => row(catalogHref({ category: c.id }), categoryIcon(c.slug), c.name))}</ul>
            </div>
          )}
        </nav>
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-border px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">
          {/* Login: sirf logout (bhasha profile mein). Guest: bhasha + install / share, warna phone par bhasha kahin nahi milti */}
          {authed ? (
            <LogoutButton className="-mx-1 w-full" />
          ) : (
            <>
              <LanguageToggle />
              <AppActions />
            </>
          )}
        </div>
      </aside>
    </div>
  );
}

/** Mobile / tablet (app jaisa): Home, Categories, Cart (ginti), Orders, Profile (guest: Login) */
function StoreTabBar({ shopId }) {
  const { t } = useI18n();
  const cart = useCart(shopId);
  const cartCount = cart.data?.summary?.itemCount || 0;
  const pathname = usePathname();
  const { status, user } = useAuth();
  const authed = status === "authenticated";
  const under = (p) => pathname === p || pathname.startsWith(`${p}/`);
  const loginTo = (next) => `${LOGIN_PATH}?next=${encodeURIComponent(next)}`;
  const tabs = [
    { key: "home", label: t("store.nav.home"), icon: "home", href: "/", active: pathname === "/" },
    { key: "categories", label: t("store.nav.categories"), icon: "grid", href: cartHref.catalog, active: under(cartHref.catalog) },
    { key: "cart", label: t("store.cart"), icon: "cart", href: cartHref.cart, active: under(cartHref.cart), badge: cartCount },
    { key: "orders", label: t("store.nav.orders"), icon: "receipt", href: authed ? ORDERS_HREF : loginTo(ORDERS_HREF), active: under(ORDERS_HREF) },
    {
      key: "account",
      label: t(authed ? "store.nav.profile" : "store.nav.login"),
      icon: "user",
      href: authed ? dashboardFor(user) : loginTo(pathname || "/"),
      active: authed && (under(dashboardFor(user)) || under("/dashboard/profile")),
    },
  ];
  return <BottomTabBar tabs={tabs} label={t("store.nav.tabs")} />;
}

/** Header ke neeche hari menu patti (design): Home, Categories (dropdown), All products + login wale customer ke pages */
function StoreNav({ categories }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const { status, user, can } = useAuth();
  const authed = status === "authenticated";
  // Shop / Cart patti mein alag se hain (All products, header ka cart)
  const mine = authed ? getNavigation(can, user?.role?.scope, user?.role?.key).filter((i) => ![cartHref.catalog, cartHref.cart].includes(i.href)) : [];
  const isOn = (i) => pathname === i.href || pathname.startsWith(`${i.href}/`) || Boolean(i.activePaths?.some((p) => pathname.startsWith(p)));
  return (
    // Guest + phone: kuch nahi (neeche tabs). Login wala customer: phone par apne pages sarakne wali patti mein
    <nav aria-label={t("common.mainNav")} className="hidden bg-primary text-primary-foreground lg:block">
      <ul className="flex w-full items-center gap-1 overflow-x-auto px-4 py-1 [scrollbar-width:none] lg:overflow-visible lg:px-8 xl:px-12 [&::-webkit-scrollbar]:hidden">
        <li className="hidden shrink-0 lg:block">
          <NavPill href="/" icon="home" on={pathname === "/"}>
            {t("store.nav.home")}
          </NavPill>
        </li>
        {categories.length > 0 && (
          <li className="hidden shrink-0 lg:block">
            <CategoryMenu categories={categories} />
          </li>
        )}
        <li className="hidden shrink-0 lg:block">
          <NavPill href={cartHref.catalog} icon="store" on={pathname.startsWith(cartHref.catalog)}>
            {t("store.nav.allProducts")}
          </NavPill>
        </li>
        {mine.length > 0 && (
          <li className="hidden shrink-0 lg:block">
            <NavDropdown icon="user" label={t("store.nav.myAccount")} on={mine.some(isOn)} width="w-64">
              {(close) => (
                <ul className="flex flex-col gap-0.5">
                  {mine.map((i) => (
                    <li key={i.href}>
                      <Link
                        href={i.href}
                        onClick={close}
                        aria-current={isOn(i) ? "page" : undefined}
                        className={`flex items-center gap-3 rounded-theme px-3 py-2 text-sm font-semibold transition-colors ${isOn(i) ? "bg-surface-tint text-primary" : "hover:bg-surface-tint"}`}
                      >
                        <Icon name={i.icon} size={18} className="text-primary" />
                        {t(i.labelKeyByScope?.[user?.role?.scope] || i.labelKey)}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </NavDropdown>
          </li>
        )}
        {mine.map((i) => (
          <li key={i.href} className="shrink-0 lg:hidden">
            <NavPill href={i.href} icon={i.icon} on={isOn(i)}>
              {t(i.labelKeyByScope?.[user?.role?.scope] || i.labelKey)}
            </NavPill>
          </li>
        ))}
      </ul>
    </nav>
  );
}

const pillClass = (on) =>
  `flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold transition-colors ${
    on ? "bg-primary-foreground text-primary" : "text-primary-foreground hover:bg-primary-foreground/15"
  }`;

function NavPill({ href, icon, on, children }) {
  return (
    <Link href={href} aria-current={on ? "page" : undefined} className={pillClass(on)}>
      <Icon name={icon} size={16} />
      {children}
    </Link>
  );
}

/** Hari patti ka dropdown (Categories ▾, My account ▾): bahar click / Esc par band. children(close) */
function NavDropdown({ icon, label, on = false, width = "w-[28rem]", children }) {
  const wrapRef = useRef(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => !wrapRef.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return (
    <div ref={wrapRef} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="true" className={pillClass(open || on)}>
        <Icon name={icon} size={16} />
        {label}
        <Icon name="chevronDown" size={14} className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <div className={`absolute left-0 top-full z-40 mt-2 rounded-card border border-border bg-surface p-2 text-text shadow-raised ${width}`}>{children(() => setOpen(false))}</div>}
    </div>
  );
}

/** "Categories ▾": upar ki shreniyan */
function CategoryMenu({ categories }) {
  const { t } = useI18n();
  const top = categories.filter((c) => !c.parentId);
  return (
    <NavDropdown icon="grid" label={t("store.nav.categories")}>
      {(close) => (
        <div className="grid grid-cols-2 gap-1">
          {top.map((c) => (
            <Link key={c.id} href={catalogHref({ category: c.id })} onClick={close} className="flex items-center gap-3 rounded-theme p-2.5 transition-colors hover:bg-surface-tint">
              <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-tint text-primary">
                <Icon name={categoryIcon(c.slug)} size={18} />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{c.name}</span>
                <span className="block text-xs text-muted">{t("store.categories.count", { count: c.productCount })}</span>
              </span>
            </Link>
          ))}
          <Link href={cartHref.catalog} onClick={close} className="col-span-2 mt-1 rounded-theme bg-surface-tint p-2.5 text-center text-sm font-semibold text-primary hover:underline">
            {t("store.categories.all")}
          </Link>
        </div>
      )}
    </NavDropdown>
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
            {isFeatureEnabled("khata") && <li>{t("store.footer.payKhata")}</li>}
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
