"use client";

import { Fragment, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { DashboardUserMenu, dashboardFor, useAuth } from "@/modules/auth";
import { backTarget, getNavigation } from "@/config/navigation";
import { isFeatureEnabled } from "@/config/features";
import { GuestCartSync } from "@/modules/cart";
import { StoreShell } from "@/modules/storefront";
import BrandLogo from "@/theme/components/BrandLogo";
import { useTheme } from "@/theme/ThemeProvider";
import Icon from "@/components/ui/Icon";
import { useI18n } from "@/i18n";
import { PageSlotsProvider } from "./PageSlots";
import { sidebarStore } from "./sidebarStore";
import BottomTabBar from "@/components/mobile/BottomTabBar";
import { InstallBanner } from "@/components/pwa";

// Mobile / tablet tab bar (ui/pwa_mobile_admin_*): Home, Orders, Khata, Payments, Menu. Jo permission mein na ho
// uski jagah menu ka agla item; "Menu" poora drawer kholta hai.
const TAB_PREFERRED = ["/dashboard/orders", "/dashboard/khata", "/dashboard/payments", "/dashboard/collections"];
const TAB_SLOTS = 3;
const TAB_SHORT_LABEL = { "/dashboard/collections": "payments.nav" }; // chhoti jagah: "Payment history" -> "Payments"
import { NotificationBell } from "@/modules/notifications";

/**
 * Dashboard ka dhancha: sidebar (badi screen) / drawer (mobile) + header.
 * Menu permissions se banta hai. Jinke paas koi admin menu nahi (customer,
 * delivery), unhe sirf header dikhta hai.
 * {children} hamesha render hota hai (Next.js instant-navigation rule);
 * login/permission ki jaanch har page khud karta hai.
 */
export default function DashboardShell({ children }) {
  const { user, isAuthenticated, can, status } = useAuth();
  // Grahak (customer) aur guest: dukaan jaisa dhancha (ui/agriquick_customer_* jaisa) - sidebar sirf staff ke liye
  const shopper = isFeatureEnabled("cart") && (status === "unauthenticated" || (isAuthenticated && user?.role?.scope === "self"));
  if (shopper) return <StoreShell>{children}</StoreShell>;
  return (
    <StaffShell user={user} isAuthenticated={isAuthenticated} can={can}>
      {children}
    </StaffShell>
  );
}

/** Staff (super admin, shop admin, partner): sidebar + header */
function StaffShell({ user, isAuthenticated, can, children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  // Badi screen: sidebar chhota (sirf icons) / poora - pasand yaad rehti hai. Mobile drawer hamesha poora.
  const collapsed = useSyncExternalStore(sidebarStore.subscribe, sidebarStore.getSnapshot, sidebarStore.getServerSnapshot);
  const { t } = useI18n();
  // Header ki jagahein: page ka heading + page ke buttons (PageHeader yahan portal karta hai)
  const [titleEl, setTitleEl] = useState(null);
  const [actionsEl, setActionsEl] = useState(null);
  const [pageBack, setBack] = useState(null); // page ka BackLink: { href, label }
  const slots = useMemo(() => ({ titleEl, actionsEl, setBack }), [titleEl, actionsEl]);

  const extra = isAuthenticated ? getNavigation(can, user?.role?.scope, user?.role?.key) : [];
  const items = extra.length ? [{ href: dashboardFor(user), labelKey: "common.home", icon: "home", exact: true }, ...extra] : [];
  const hasNav = items.length > 0;
  const pathname = usePathname();
  const navBack = hasNav ? backTarget(pathname, items, user?.role?.scope) : null;
  // Page ne apna wapas bataya to wahi (jaise edit form -> details), warna menu se
  const back = pageBack?.label
    ? { href: pageBack.href, label: pageBack.label, aria: pageBack.label }
    : navBack && { href: pageBack?.href || navBack.href, label: t(navBack.labelKey), aria: t("common.backTo", { page: t(navBack.labelKey) }) };

  return (
    <div className="flex min-h-dvh flex-1">
      {/* Login hote hi guest (browser) cart account mein */}
      {isFeatureEnabled("cart") && <GuestCartSync />}
      {hasNav && (
        <aside className={`sticky top-0 hidden h-dvh shrink-0 bg-sidebar text-sidebar-foreground transition-[width] duration-200 lg:flex ${collapsed ? "w-20" : "w-64"}`}>
          <SidebarContent items={items} user={user} collapsed={collapsed} onToggle={sidebarStore.toggle} />
        </aside>
      )}

      {hasNav && menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" onKeyDown={(e) => e.key === "Escape" && setMenuOpen(false)}>
          <button type="button" aria-label={t("common.close")} onClick={() => setMenuOpen(false)} className="absolute inset-0 bg-black/50" />
          <aside className="relative flex h-full w-72 max-w-[85vw] bg-sidebar text-sidebar-foreground shadow-raised">
            <SidebarContent items={items} user={user} onNavigate={() => setMenuOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-border bg-surface">
          <div className="mx-auto flex max-w-(--aq-content-width) flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-6">
            {hasNav && (
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                aria-label={t("common.openMenu")}
                aria-expanded={menuOpen}
                className="shrink-0 rounded-theme p-2 text-muted hover:bg-surface-muted hover:text-text lg:hidden"
              >
                <Icon name="menu" size={20} />
              </button>
            )}
            {!hasNav && (
              // Guest / customer: logo -> dukaan ("/" role ke hisaab se bhejta hai; guest ko login nahi)
              <Link href="/" aria-label="Home" className="shrink-0">
                <BrandLogo size={32} />
              </Link>
            )}
            {/* Andar ke page se main page par lautna (Settings, list...) */}
            {back && (
              <Link
                href={back.href}
                aria-label={back.aria}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-theme border border-border px-2.5 py-1.5 text-sm font-semibold text-muted transition-colors hover:border-primary hover:text-primary"
              >
                <Icon name="arrowLeft" size={16} />
                <span className="hidden max-w-48 truncate sm:inline">{back.label}</span>
              </Link>
            )}
            {/* Page ka heading + sub-heading (baayen) */}
            <div ref={setTitleEl} className="min-w-0 flex-1" />
            {/* Page ke buttons: badi screen par profile se pehle, mobile par neeche ki line mein */}
            <div ref={setActionsEl} className="order-last flex basis-full flex-wrap items-center gap-2 empty:hidden sm:order-none sm:basis-auto" />
            {isAuthenticated && <NotificationBell />}
            <DashboardUserMenu />
          </div>
        </header>
        <main className={`mx-auto w-full max-w-(--aq-content-width) flex-1 px-4 py-5 sm:px-6 sm:py-6 ${hasNav ? "pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-6" : ""}`}>
          <PageSlotsProvider value={slots}>{children}</PageSlotsProvider>
        </main>
      </div>
      {hasNav && <StaffTabBar items={items} scope={user?.role?.scope} menuOpen={menuOpen} onMenu={() => setMenuOpen(true)} />}
      {isAuthenticated && <InstallBanner />}
    </div>
  );
}

/** collapsed: sirf icons (naam title / screen reader mein). onToggle: chhota / bada button (sirf badi screen) */
function StaffTabBar({ items, scope, menuOpen, onMenu }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const [home, ...rest] = items;
  const chosen = [
    ...TAB_PREFERRED.map((href) => rest.find((i) => i.href === href)).filter(Boolean),
    ...rest.filter((i) => !TAB_PREFERRED.includes(i.href)),
  ].slice(0, TAB_SLOTS);
  const isOn = (i) => (i.exact ? pathname === i.href : pathname === i.href || pathname.startsWith(`${i.href}/`));
  const tabs = [home, ...chosen].map((i) => ({
    key: i.href,
    label: t(TAB_SHORT_LABEL[i.href] || i.labelKeyByScope?.[scope] || i.labelKey),
    icon: i === home ? "dashboard" : i.icon,
    href: i.href,
    active: !menuOpen && isOn(i),
  }));
  tabs.push({ key: "menu", label: t("common.menu"), icon: "menu", onClick: onMenu, expanded: menuOpen, active: menuOpen });
  return <BottomTabBar tabs={tabs} label={t("common.mainNav")} />;
}

function SidebarContent({ items, user, onNavigate, collapsed = false, onToggle }) {
  const { t } = useI18n();
  const { theme } = useTheme(); // sidebar gehra (brand) ya safed (light)
  const pathname = usePathname();
  const stepped = user?.role?.scope === "shop";
  const groups = [...new Set(items.map((i) => i.group).filter((g) => g && g !== "admin"))];
  const stepNumber = (group) => groups.indexOf(group) + 1;
  // exceptPaths: in raston par ye item active nahi (wahan apna alag menu item hai)
  const under = (p) => pathname === p || pathname.startsWith(`${p}/`);
  const isActive = (item) =>
    !item.exceptPaths?.some(under) &&
    ((item.exact ? pathname === item.href : pathname.startsWith(item.href)) || Boolean(item.activePaths?.some(under)));

  return (
    <div className={`flex w-full flex-col justify-between gap-6 overflow-y-auto overflow-x-hidden ${collapsed ? "p-3" : "p-4"}`}>
      <div className="flex flex-col gap-6">
        <div className={`flex items-center gap-2 ${collapsed ? "flex-col" : "justify-between"}`}>
          <Link href="/dashboard" onClick={onNavigate} className={`min-w-0 py-1 ${collapsed ? "" : "px-2"}`}>
            <BrandLogo size={36} showName={!collapsed} inverse={theme.layout.sidebar === "brand"} />
          </Link>
          {onToggle && (
            <button
              type="button"
              onClick={onToggle}
              aria-label={t(collapsed ? "common.expandMenu" : "common.collapseMenu")}
              title={t(collapsed ? "common.expandMenu" : "common.collapseMenu")}
              aria-expanded={!collapsed}
              className="shrink-0 rounded-theme p-2 text-sidebar-muted transition-colors hover:bg-sidebar-active hover:text-sidebar-active-foreground"
            >
              <Icon name={collapsed ? "panelOpen" : "panelClose"} size={20} />
            </button>
          )}
        </div>
        <nav aria-label={t("common.mainNav")} className="flex flex-col gap-1">
          {items.map((item, i) => {
            const active = isActive(item);
            // Shop admin: kaam ke kram mein numbered heading (1 Catalog, 2 Stock, 3 Bikri...)
            const showHeading = stepped && item.group && item.group !== items[i - 1]?.group && item.group !== "admin";
            const label = t(item.labelKeyByScope?.[user?.role?.scope] || item.labelKey);
            return (
              <Fragment key={item.href}>
                {showHeading && collapsed && <hr aria-hidden className="mx-2 my-2 border-sidebar-active" />}
                {showHeading && !collapsed && (
                  <p className="mt-3 flex items-center gap-2 px-3 pb-1 text-[11px] font-semibold uppercase tracking-wide text-sidebar-muted">
                    <span aria-hidden className="flex h-5 w-5 items-center justify-center rounded-full bg-sidebar-active text-[11px] text-sidebar-active-foreground">
                      {stepNumber(item.group)}
                    </span>
                    {t(`common.navGroup.${item.group}`)}
                  </p>
                )}
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  title={collapsed ? label : undefined}
                  aria-label={collapsed ? label : undefined}
                  className={`flex items-center gap-3 rounded-theme py-2.5 text-sm font-semibold transition-colors duration-150 ${collapsed ? "justify-center px-0" : "px-3"} ${
                    active ? "bg-sidebar-active text-sidebar-active-foreground" : "text-sidebar-muted hover:bg-sidebar-active hover:text-sidebar-active-foreground"
                  }`}
                >
                  <Icon name={item.icon} size={20} />
                  {!collapsed && label}
                </Link>
              </Fragment>
            );
          })}
        </nav>
      </div>
      {/* Design jaisa: neeche user ki shop (user ki jaankari header ke profile menu mein) */}
      {user?.shop && (
        <div title={collapsed ? user.shop.name : undefined} className={`flex items-center gap-2.5 rounded-theme bg-sidebar-active/40 p-3 ${collapsed ? "justify-center" : ""}`}>
          <Icon name="store" size={18} className="shrink-0" />
          <div className={`min-w-0 ${collapsed ? "sr-only" : ""}`}>
            <p className="text-xs font-semibold text-sidebar-muted">{t("common.shop")}</p>
            <p className="truncate text-sm">{user.shop.name}</p>
          </div>
        </div>
      )}
    </div>
  );
}
