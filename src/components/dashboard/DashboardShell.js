"use client";

import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { DashboardUserMenu, LOGIN_PATH, dashboardFor, useAuth } from "@/modules/auth";
import { NAV_GROUP_ICON, backTarget, getNavigation } from "@/config/navigation";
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
// Role ke hisaab se neeche ke tabs (pehle jo permission mein ho): shop = Dashboard, Quick billing, Orders, Khata, More;
// super admin = Dashboard, Shops, Users, Orders/Reports, More. Delivery partner ke alag (DELIVERY_TABS).
const TAB_PREFERRED = {
  shop: ["/dashboard/pos", "/dashboard/orders", "/dashboard/khata", "/dashboard/products", "/dashboard/collections", "/dashboard/payments"],
  platform: ["/dashboard/admin/panel", "/dashboard/orders", "/dashboard/reports", "/dashboard/shops", "/dashboard/users"],
};
const DELIVERY_TABS = [
  { href: "/dashboard/deliveries", labelKey: "delivery.nav.assigned", icon: "package", except: ["/dashboard/deliveries/history"] },
  { href: "/dashboard/deliveries/history", labelKey: "delivery.nav.history", icon: "history" },
  { href: "/dashboard/profile", labelKey: "common.profile", icon: "user" },
];
const TAB_SLOTS = 3;
const TAB_SHORT_LABEL = { "/dashboard/pos": "pos.navShort", "/dashboard/collections": "payments.nav", "/dashboard/admin/panel": "common.adminShort" }; // chhoti jagah: "Payment history" -> "Payments"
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
        <aside className={`sticky top-0 hidden h-dvh shrink-0 bg-sidebar text-sidebar-foreground transition-[width] duration-300 ease-[cubic-bezier(.4,0,.2,1)] motion-reduce:transition-none lg:flex ${collapsed ? "w-20" : "w-64"}`}>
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
        {/* z: account / bell ki sheet isi header mein khulti hai - tab bar (z-30) aur install patti (z-40) ke upar rahe */}
        <header className="sticky top-0 z-[45] border-b border-border bg-surface pt-[env(safe-area-inset-top)]">
          <div className="mx-auto flex max-w-(--aq-content-width) flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-6">
            {hasNav && (
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                aria-label={t("common.openMenu")}
                aria-expanded={menuOpen}
                className={`h-11 w-11 shrink-0 touch-manipulation items-center justify-center rounded-full text-muted hover:bg-surface-muted hover:text-text active:scale-95 sm:flex lg:hidden ${back ? "hidden" : "flex"}`}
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
                // Phone: gol, bina border, 44px (app jaisa); badi screen: pehle jaisa
                className="-ml-1 inline-flex h-11 w-11 shrink-0 touch-manipulation items-center justify-center gap-1.5 rounded-full text-text transition-colors hover:bg-surface-muted active:scale-95 sm:ml-0 sm:h-auto sm:w-auto sm:justify-start sm:rounded-theme sm:border sm:border-border sm:px-2.5 sm:py-1.5 sm:text-sm sm:font-semibold sm:text-muted sm:hover:border-primary sm:hover:bg-transparent sm:hover:text-primary"
              >
                <Icon name="arrowLeft" size={20} />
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
        <main className={`mx-auto w-full max-w-(--aq-content-width) flex-1 px-4 py-4 sm:px-6 sm:py-6 ${hasNav ? "pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-6" : ""}`}>
          <PageSlotsProvider value={slots}>{children}</PageSlotsProvider>
        </main>
      </div>
      {hasNav && <StaffTabBar items={items} scope={user?.role?.scope} roleKey={user?.role?.key} menuOpen={menuOpen} onMenu={() => setMenuOpen(true)} />}
      {isAuthenticated && <InstallBanner />}
    </div>
  );
}

/** collapsed: sirf icons (naam title / screen reader mein). onToggle: chhota / bada button (sirf badi screen) */
function StaffTabBar({ items, scope, roleKey, menuOpen, onMenu }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const [home, ...rest] = items;
  const isOn = (i) => !i.except?.some((p) => pathname.startsWith(p)) && (i.exact ? pathname === i.href : pathname === i.href || pathname.startsWith(`${i.href}/`) || Boolean(i.activePaths?.some((p) => pathname.startsWith(p))));
  const homeTab = { key: home.href, label: t("common.dashboard"), icon: "dashboard", href: home.href, active: !menuOpen && isOn(home) };
  // Delivery partner: Home, Assigned, History, Profile (menu ki zaroorat nahi)
  if (roleKey === "DELIVERY_PARTNER") {
    const tabs = [homeTab, ...DELIVERY_TABS.map((i) => ({ key: i.href, label: t(i.labelKey), icon: i.icon, href: i.href, active: isOn(i) }))];
    return <BottomTabBar tabs={tabs} label={t("common.mainNav")} />;
  }
  const preferred = TAB_PREFERRED[scope] || TAB_PREFERRED.shop;
  const chosen = [...preferred.map((href) => rest.find((i) => i.href === href)).filter(Boolean), ...rest.filter((i) => !preferred.includes(i.href))].slice(0, TAB_SLOTS);
  const tabs = [
    homeTab,
    ...chosen.map((i) => ({ key: i.href, label: t(TAB_SHORT_LABEL[i.href] || i.labelKeyByScope?.[scope] || i.labelKey), icon: i.icon, href: i.href, active: !menuOpen && isOn(i) })),
  ];
  tabs.push({ key: "menu", label: t("common.more"), icon: "grid", onClick: onMenu, expanded: menuOpen, active: menuOpen });
  return <BottomTabBar tabs={tabs} label={t("common.mainNav")} />;
}

/** Menu items -> pedh: lagatar ek group ke items ek "group" (2+ ho to), baaki seedhe item */
function buildTree(items) {
  const out = [];
  for (const item of items) {
    const last = out[out.length - 1];
    if (item.group && last?.type === "group" && last.key === item.group) last.items.push(item);
    else if (item.group) out.push({ type: "group", key: item.group, items: [item] });
    else out.push({ type: "item", item });
  }
  return out.map((e) => (e.type === "group" && e.items.length === 1 ? { type: "item", item: e.items[0] } : e));
}

/**
 * Sidebar (design: groups khulte hain, sub-pages "pedh ki line" se jude; chhota hone par sirf icons aur group par
 * hover / click se bagal mein tairta card). Mobile drawer bhi yahi (hamesha poora).
 */
function SidebarContent({ items, user, onNavigate, collapsed = false, onToggle }) {
  const { t } = useI18n();
  const { theme } = useTheme(); // sidebar safed (light) ya gehra (brand)
  const { signOut } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [leaving, setLeaving] = useState(false);
  const [toggled, setToggled] = useState({}); // { [group]: true / false } - user ne khud khola / band kiya
  const [fly, setFly] = useState(null); // chhota sidebar: { key, top, left } tairta card
  const flyTimer = useRef(null);
  const scope = user?.role?.scope;
  const tree = useMemo(() => buildTree(items), [items]);
  // Panel ka naam logo ke neeche ("Admin Panel")
  const panelKey = user?.role?.key === "DELIVERY_PARTNER" ? "delivery" : scope || "shop";
  // exceptPaths: in raston par ye item active nahi (wahan apna alag menu item hai)
  const under = (p) => pathname === p || pathname.startsWith(`${p}/`);
  const isActive = (item) =>
    !item.exceptPaths?.some(under) &&
    ((item.exact ? pathname === item.href : pathname.startsWith(item.href)) || Boolean(item.activePaths?.some(under)));
  const labelOf = (item) => t(item.labelKeyByScope?.[scope] || item.labelKey);
  const activeGroup = tree.find((e) => e.type === "group" && e.items.some(isActive))?.key;
  const isOpen = (key) => toggled[key] ?? key === activeGroup; // jis group mein khula page, wo apne aap khula

  const logout = async () => {
    setLeaving(true);
    await signOut();
    router.replace(LOGIN_PATH);
  };

  // Tairta card: group ke icon ke bagal mein (fixed: sidebar ke overflow se bahar dikhe)
  const openFly = (key, el, count) => {
    clearTimeout(flyTimer.current);
    const r = el.getBoundingClientRect();
    const height = 48 + count * 40;
    setFly({ key, left: r.right + 12, top: Math.max(8, Math.min(r.top, window.innerHeight - height - 8)) });
  };
  const closeFlySoon = () => {
    clearTimeout(flyTimer.current);
    flyTimer.current = setTimeout(() => setFly(null), 160); // icon se card tak jaane ka samay
  };
  const navigate = () => {
    setFly(null);
    onNavigate?.();
  };

  // Naam: bada hote waqt ek ke baad ek aate hain, chhota hote waqt turant jaate hain
  const labelClass = `overflow-hidden whitespace-nowrap transition-[max-width,opacity,transform] duration-300 ease-out motion-reduce:transition-none ${
    collapsed ? "max-w-0 -translate-x-2 opacity-0" : "max-w-48 translate-x-0 opacity-100"
  }`;
  const delay = (i) => ({ transitionDelay: collapsed ? "0ms" : `${Math.min(80 + i * 25, 380)}ms` });
  // Pankti: chuna hua = bhari pill; khula group = halki pill
  const rowClass = (state) =>
    `flex w-full items-center rounded-theme py-2.5 text-sm font-semibold transition-[padding,gap,background-color,color] duration-300 motion-reduce:transition-none ${
      collapsed ? "gap-0 px-[18px]" : "gap-3 px-3"
    } ${
      state === "active"
        ? "bg-sidebar-active text-sidebar-active-foreground"
        : state === "open"
          ? "bg-sidebar-active/50 text-sidebar-foreground"
          : "text-sidebar-muted hover:bg-sidebar-active/40 hover:text-sidebar-foreground"
    }`;

  const renderItem = (item, i) => {
    const active = isActive(item);
    const label = labelOf(item);
    return (
      <Link key={item.href} href={item.href} onClick={navigate} aria-current={active ? "page" : undefined} title={collapsed ? label : undefined} className={rowClass(active ? "active" : "idle")}>
        <Icon name={item.icon} size={20} className="shrink-0" />
        <span className={labelClass} style={delay(i)}>
          {label}
        </span>
      </Link>
    );
  };

  const renderGroup = (g, i) => {
    const open = isOpen(g.key);
    const hasActive = g.key === activeGroup;
    const label = t(`common.navGroup.${g.key}`);
    const icon = NAV_GROUP_ICON[g.key] || "grid";
    const listId = `nav-group-${g.key}`;

    if (collapsed) {
      const flying = fly?.key === g.key;
      return (
        <div key={g.key} onMouseEnter={(e) => openFly(g.key, e.currentTarget, g.items.length)} onMouseLeave={closeFlySoon} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setFly(null)}>
          <button
            type="button"
            aria-label={label}
            aria-expanded={flying}
            aria-controls={flying ? listId : undefined}
            onClick={(e) => (flying ? setFly(null) : openFly(g.key, e.currentTarget, g.items.length))}
            onKeyDown={(e) => e.key === "Escape" && setFly(null)}
            className={rowClass(hasActive ? "active" : flying ? "open" : "idle")}
          >
            <Icon name={icon} size={20} className="shrink-0" />
          </button>
          {flying && (
            <div
              id={listId}
              role="group"
              aria-label={label}
              onKeyDown={(e) => e.key === "Escape" && setFly(null)}
              style={{ top: fly.top, left: fly.left }}
              className="fixed z-50 min-w-52 rounded-card border border-border bg-surface p-1.5 text-text shadow-raised motion-safe:animate-[aq-fly-in_160ms_ease-out]"
            >
              <p className="px-3 pb-1 pt-1.5 text-xs font-semibold text-muted">{label}</p>
              {g.items.map((item) => {
                const active = isActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={navigate}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-2.5 rounded-theme px-3 py-2 text-sm transition-colors ${active ? "bg-surface-tint font-semibold text-primary" : "hover:bg-surface-muted"}`}
                  >
                    <Icon name={item.icon} size={16} className={active ? "text-primary" : "text-muted"} />
                    {labelOf(item)}
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    return (
      <div key={g.key}>
        <button type="button" onClick={() => setToggled((s) => ({ ...s, [g.key]: !open }))} aria-expanded={open} aria-controls={listId} className={rowClass(open || hasActive ? "open" : "idle")}>
          <Icon name={icon} size={20} className="shrink-0" />
          <span className={`${labelClass} flex-1 text-left`} style={delay(i)}>
            {label}
          </span>
          <Icon name="chevronDown" size={16} className={`shrink-0 transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
        </button>
        {/* Khulna / band: grid rows 0fr -> 1fr (asli unchai tak smooth) */}
        <div className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
          <ul id={listId} inert={!open} className="ml-[21px] min-h-0 overflow-hidden">
            {g.items.map((item, j) => {
              const active = isActive(item);
              const last = j === g.items.length - 1;
              return (
                // Pedh ki line: upar se aadhe tak mudi hui shakha (before) + neeche ke item tak seedhi line (after)
                <li
                  key={item.href}
                  className={`relative pl-5 pt-1 before:absolute before:left-0 before:top-0 before:h-[calc(50%+2px)] before:w-3 before:rounded-bl-[10px] before:border-b before:border-l before:border-sidebar-muted/40 ${
                    last ? "" : "after:absolute after:bottom-0 after:left-0 after:top-[calc(50%+2px)] after:border-l after:border-sidebar-muted/40"
                  }`}
                >
                  <Link
                    href={item.href}
                    onClick={navigate}
                    aria-current={active ? "page" : undefined}
                    className={`block truncate rounded-theme px-3 py-2 text-sm transition-colors ${
                      active ? "bg-sidebar-active font-semibold text-sidebar-active-foreground" : "text-sidebar-muted hover:bg-sidebar-active/40 hover:text-sidebar-foreground"
                    }`}
                  >
                    {labelOf(item)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    );
  };

  return (
    <div className={`flex w-full flex-col justify-between gap-6 overflow-y-auto overflow-x-hidden transition-[padding] duration-300 ${collapsed ? "p-3" : "p-4"}`}>
      <div className="flex flex-col gap-6">
        <div className={`flex items-center gap-2 ${collapsed ? "flex-col" : "justify-between"}`}>
          <Link href="/dashboard" onClick={navigate} className={`flex min-w-0 flex-col py-1 ${collapsed ? "" : "px-2"}`}>
            <BrandLogo size={36} showName={!collapsed} inverse={theme.layout.sidebar === "brand"} />
            {/* Naam chhupa (Settings > Theme) -> panel ka naam bhi nahi, sirf logo */}
            {theme.brand.showName !== false && (
              <span className={`${labelClass} text-xs font-semibold text-sidebar-muted ${collapsed ? "h-0" : "mt-0.5 pl-11"}`} style={delay(0)}>
                {t(`common.panel.${panelKey}`)}
              </span>
            )}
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
          {tree.map((e, i) => (e.type === "group" ? renderGroup(e, i + 1) : renderItem(e.item, i + 1)))}
        </nav>
      </div>
      <div className="flex flex-col gap-2">
        {/* Neeche user ki shop (user ki jaankari header ke profile menu mein) */}
        {user?.shop && (
          <div title={collapsed ? user.shop.name : undefined} className={`flex items-center gap-2.5 rounded-theme bg-sidebar-active/40 p-3 ${collapsed ? "justify-center" : ""}`}>
            <Icon name="store" size={18} className="shrink-0" />
            <div className={`min-w-0 ${collapsed ? "sr-only" : ""}`}>
              <p className="text-xs font-semibold text-sidebar-muted">{t("common.shop")}</p>
              <p className="truncate text-sm">{user.shop.name}</p>
            </div>
          </div>
        )}
        <button type="button" onClick={logout} disabled={leaving} title={collapsed ? t("common.logout") : undefined} className={rowClass("idle")}>
          <Icon name="logout" size={20} className="shrink-0" />
          <span className={labelClass}>{t("common.logout")}</span>
        </button>
      </div>
    </div>
  );
}
