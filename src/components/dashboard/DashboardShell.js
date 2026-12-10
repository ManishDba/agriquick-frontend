"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { DashboardUserMenu, dashboardFor, useAuth } from "@/modules/auth";
import { getNavigation } from "@/config/navigation";
import BrandLogo from "@/theme/components/BrandLogo";
import { useTheme } from "@/theme/ThemeProvider";
import Icon from "@/components/ui/Icon";
import { useI18n } from "@/i18n";

/**
 * Dashboard ka dhancha: sidebar (badi screen) / drawer (mobile) + header.
 * Menu permissions se banta hai. Jinke paas koi admin menu nahi (customer,
 * delivery), unhe sirf header dikhta hai.
 * {children} hamesha render hota hai (Next.js instant-navigation rule);
 * login/permission ki jaanch har page khud karta hai.
 */
export default function DashboardShell({ children }) {
  const { user, isAuthenticated, can } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const { t } = useI18n();

  const extra = isAuthenticated ? getNavigation(can, user?.role?.scope) : [];
  const items = extra.length
    ? [{ href: dashboardFor(user), labelKey: "common.home", icon: "home", exact: true }, ...extra]
    : [];
  const hasNav = items.length > 0;

  return (
    <div className="flex min-h-dvh flex-1">
      {hasNav && (
        <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 bg-sidebar text-sidebar-foreground lg:flex">
          <SidebarContent items={items} user={user} />
        </aside>
      )}

      {hasNav && menuOpen && (
        <div className="fixed inset-0 z-30 lg:hidden" onKeyDown={(e) => e.key === "Escape" && setMenuOpen(false)}>
          <button
            type="button"
            aria-label={t("common.close")}
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 bg-black/50"
          />
          <aside className="relative flex h-full w-72 max-w-[85vw] bg-sidebar text-sidebar-foreground shadow-raised">
            <SidebarContent items={items} user={user} onNavigate={() => setMenuOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-border bg-surface">
          <div className="mx-auto flex max-w-(--aq-content-width) items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2">
              {hasNav && (
                <button
                  type="button"
                  onClick={() => setMenuOpen(true)}
                  aria-label={t("common.openMenu")}
                  aria-expanded={menuOpen}
                  className="rounded-theme p-2 text-muted hover:bg-surface-muted hover:text-text lg:hidden"
                >
                  <Icon name="menu" size={20} />
                </button>
              )}
              <Link href="/dashboard" aria-label="Dashboard" className={hasNav ? "lg:hidden" : ""}>
                <BrandLogo size={32} />
              </Link>
            </div>
            <DashboardUserMenu />
          </div>
        </header>
        <main className="mx-auto w-full max-w-(--aq-content-width) flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      </div>
    </div>
  );
}

function SidebarContent({ items, user, onNavigate }) {
  const { t } = useI18n();
  const { theme } = useTheme(); // sidebar gehra (brand) ya safed (light)
  const pathname = usePathname();
  const isActive = (item) => (item.exact ? pathname === item.href : pathname.startsWith(item.href));

  return (
    <div className="flex w-full flex-col justify-between gap-6 overflow-y-auto p-4">
      <div className="flex flex-col gap-6">
        <Link href="/dashboard" onClick={onNavigate} className="px-2 py-1">
          <BrandLogo size={36} inverse={theme.layout.sidebar === "brand"} />
        </Link>
        <nav aria-label={t("common.mainNav")} className="flex flex-col gap-1">
          {items.map((item) => {
            const active = isActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-theme px-3 py-2.5 text-sm font-semibold transition-colors duration-150 ${
                  active
                    ? "bg-sidebar-active text-sidebar-active-foreground"
                    : "text-sidebar-muted hover:bg-sidebar-active hover:text-sidebar-active-foreground"
                }`}
              >
                <Icon name={item.icon} size={20} />
                {t(item.labelKeyByScope?.[user?.role?.scope] || item.labelKey)}
              </Link>
            );
          })}
        </nav>
      </div>
      {user && (
        <div className="rounded-theme bg-sidebar-active/40 p-3">
          <p className="text-xs font-semibold text-sidebar-muted">{user.role.name}</p>
          <p className="truncate text-sm">{user.name || user.email}</p>
        </div>
      )}
    </div>
  );
}
