"use client";

import { Fragment, useMemo, useState } from "react";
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
        <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 bg-sidebar text-sidebar-foreground lg:flex">
          <SidebarContent items={items} user={user} />
        </aside>
      )}

      {hasNav && menuOpen && (
        <div className="fixed inset-0 z-30 lg:hidden" onKeyDown={(e) => e.key === "Escape" && setMenuOpen(false)}>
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
        <main className="mx-auto w-full max-w-(--aq-content-width) flex-1 px-4 py-5 sm:px-6 sm:py-6">
          <PageSlotsProvider value={slots}>{children}</PageSlotsProvider>
        </main>
      </div>
    </div>
  );
}

function SidebarContent({ items, user, onNavigate }) {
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
    <div className="flex w-full flex-col justify-between gap-6 overflow-y-auto p-4">
      <div className="flex flex-col gap-6">
        <Link href="/dashboard" onClick={onNavigate} className="px-2 py-1">
          <BrandLogo size={36} inverse={theme.layout.sidebar === "brand"} />
        </Link>
        <nav aria-label={t("common.mainNav")} className="flex flex-col gap-1">
          {items.map((item, i) => {
            const active = isActive(item);
            // Shop admin: kaam ke kram mein numbered heading (1 Catalog, 2 Stock, 3 Bikri...)
            const showHeading = stepped && item.group && item.group !== items[i - 1]?.group && item.group !== "admin";
            return (
              <Fragment key={item.href}>
                {showHeading && (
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
                  className={`flex items-center gap-3 rounded-theme px-3 py-2.5 text-sm font-semibold transition-colors duration-150 ${
                    active ? "bg-sidebar-active text-sidebar-active-foreground" : "text-sidebar-muted hover:bg-sidebar-active hover:text-sidebar-active-foreground"
                  }`}
                >
                  <Icon name={item.icon} size={20} />
                  {t(item.labelKeyByScope?.[user?.role?.scope] || item.labelKey)}
                </Link>
              </Fragment>
            );
          })}
        </nav>
      </div>
      {/* Design jaisa: neeche user ki shop (user ki jaankari header ke profile menu mein) */}
      {user?.shop && (
        <div className="flex items-center gap-2.5 rounded-theme bg-sidebar-active/40 p-3">
          <Icon name="store" size={18} className="shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-sidebar-muted">{t("common.shop")}</p>
            <p className="truncate text-sm">{user.shop.name}</p>
          </div>
        </div>
      )}
    </div>
  );
}
