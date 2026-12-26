import { isFeatureEnabled, isVisible } from "./features";
import { categoriesNavigation } from "@/modules/categories/config/navigation";
import { brandsNavigation } from "@/modules/brands/config/navigation";
import { suppliersNavigation } from "@/modules/suppliers/config/navigation";
import { productsNavigation } from "@/modules/products/config/navigation";
import { inventoryNavigation } from "@/modules/inventory/config/navigation";
import { purchasesNavigation } from "@/modules/purchases/config/navigation";
import { posNavigation } from "@/modules/pos/config/navigation";
import { returnsNavigation } from "@/modules/returns/config/navigation";
import { cartNavigation } from "@/modules/cart/config/navigation";
import { ordersNavigation } from "@/modules/orders/config/navigation";
import { invoicesNavigation } from "@/modules/invoices/config/navigation";
import { paymentsNavigation, paymentAccountsNavigation } from "@/modules/payments/config/navigation";
import { khataNavigation } from "@/modules/khata/config/navigation";
import { collectionsNavigation } from "@/modules/collections/config/navigation";
import { deliveryNavigation } from "@/modules/delivery/config/navigation";
import { reviewsNavigation } from "@/modules/reviews/config/navigation";
import { expensesNavigation, reportsNavigation } from "@/modules/reports/config/navigation";
import { getSettingsGroups, settingsHref } from "./settings";
import { adminNavigation } from "@/modules/admin/config/panel";
import { offersNavigation } from "@/modules/offers/config/navigation";
import { complaintsNavigation } from "@/modules/complaints/config/options";
import { customersNavigation } from "@/modules/customers/config/navigation";

// Dashboard menu registry: har module apne items deta hai.
// Naya module = yahan ek line { feature, items }.
// Item: { href, labelKey (i18n), labelKeyByScope? ({ shop: "..." }), icon, permission? | anyPermission?: [...],
//        scopes?: ["self"] (sirf in role scopes ko; jaise customer ki khareedari),
//        unlessPermission?: "x" (ye permission ho to item nahi; jaise partner ka menu shop admin ko nahi) }
// Settings jaise items (users, roles, permissions, shop, theme, notification templates...) sidebar mein nahi:
// ek "Settings" link -> /dashboard/settings (config/settings.js). Sidebar chhota rehta hai.
// group = sidebar mein kaam ka kram (shop admin ko numbered steps: pehle catalog, phir stock, phir bikri...)
export const NAV_GROUPS = ["admin", "catalog", "stock", "sell", "deliver", "grow"];
// Sidebar mein group ki pankti (khulne wali) ka icon
export const NAV_GROUP_ICON = { admin: "shield", catalog: "package", stock: "warehouse", sell: "receipt", deliver: "truck", grow: "trendingUp" };
const sections = [
  { group: "admin", feature: "platform", items: adminNavigation }, // super admin: ek "Admin panel" (sab admin kaam wahan)
  // 1. Catalog: kya bechna hai
  { group: "catalog", feature: "categories", items: categoriesNavigation },
  { group: "catalog", feature: "brands", items: brandsNavigation },
  { group: "catalog", feature: "products", items: productsNavigation },
  // 2. Stock: maal kahan se aaya, kitna hai
  { group: "stock", feature: "suppliers", items: suppliersNavigation },
  { group: "stock", feature: "purchases", items: purchasesNavigation },
  { group: "stock", feature: "inventory", items: inventoryNavigation },
  // 3. Bikri + paisa (customer ki khareedari bhi yahin)
  { group: "sell", feature: "pos", items: posNavigation }, // counter billing
  { group: "sell", feature: "cart", items: cartNavigation },
  { group: "sell", feature: "orders", items: ordersNavigation },
  { group: "sell", feature: "invoices", items: invoicesNavigation },
  { group: "sell", feature: "returns", items: returnsNavigation }, // grahak se / supplier ko wapsi
  // collections chalu ho to "Payment history" (orders + khata) hi dikhe; purana payments page URL se khulta rahe
  { group: "sell", feature: "payments", items: paymentsNavigation, unless: "collections" },
  { group: "sell", feature: "collections", items: collectionsNavigation },
  { group: "sell", feature: "payments", items: paymentAccountsNavigation },
  { group: "sell", feature: "khata", items: khataNavigation },
  // 4. Delivery
  { group: "deliver", feature: "delivery", items: deliveryNavigation },
  // 5. Grahak + reports
  { group: "grow", feature: "reports", items: customersNavigation }, // shop admin: Customers
  { group: "grow", feature: "reviews", items: reviewsNavigation },
  { group: "grow", feature: "offers", items: offersNavigation },
  { group: "grow", feature: "complaints", items: complaintsNavigation },
  { group: "grow", feature: "expenses", items: expensesNavigation },
  { group: "grow", feature: "reports", items: reportsNavigation },
];

/** Item is user ko dikhe? (permission + role scope) - sidebar aur settings page dono */
export const canSee = (item, can, scope, roleKey) =>
  (!item.hideForRoles || !item.hideForRoles.includes(roleKey)) &&
  (!item.customerKey || isVisible(item.customerKey)) &&
  (!item.permission || can(item.permission)) &&
  (!item.anyPermission || item.anyPermission.some(can)) &&
  (!item.unlessPermission || !can(item.unlessPermission)) &&
  (!item.scopes || item.scopes.includes(scope));

/** User ko dikhne wale menu items (feature chalu + permission + role scope) + aakhir mein "Settings" */
export const getNavigation = (can, scope, roleKey) => {
  const items = sections
    .filter((s) => isFeatureEnabled(s.feature) && !(s.unless && isFeatureEnabled(s.unless)))
    .flatMap((s) => s.items.map((item) => ({ ...item, group: s.group })))
    .filter((item) => canSee(item, can, scope, roleKey));
  // Settings: in pages par bhi sidebar mein "Settings" chuna dikhe
  const activePaths = getSettingsGroups().flatMap((g) => g.items.map((i) => i.href));
  return [...items, { href: settingsHref, labelKey: "settings.nav", icon: "settings", activePaths }];
};

// ---------- Header ka "← Back" ----------
const pathOf = (href) => href.split("?")[0];
const under = (pathname, href) => pathname === pathOf(href) || pathname.startsWith(`${pathOf(href)}/`);
/** Sabse sateek item: pehle bilkul wahi path, warna sabse lamba prefix */
const closest = (pathname, list) => list.find((i) => pathname === pathOf(i.href)) || list.filter((i) => under(pathname, i.href)).sort((a, b) => pathOf(b.href).length - pathOf(a.href).length)[0];

/**
 * Andar ke page se kahan lautna: { href, labelKey } ya null (sidebar ke main page par back nahi).
 *   settings ka page (users, roles, theme...)  -> Settings
 *   settings page ke andar (users ki details)    -> wo settings page
 *   kisi list ke andar (product details, naya)   -> wo list (Products)
 *   admin panel ke page                           -> Admin panel
 */
export const backTarget = (pathname, navItems, scope) => {
  if (!pathname || pathname === settingsHref) return null;
  const top = navItems.filter((i) => i.href !== settingsHref);
  if (top.some((i) => pathOf(i.href) === pathname)) return null;
  const label = (i) => i.labelKeyByScope?.[scope] || i.labelKey;

  const setting = closest(
    pathname,
    getSettingsGroups().flatMap((g) => g.items),
  );
  if (setting) return pathname === pathOf(setting.href) ? { href: settingsHref, labelKey: "settings.nav" } : { href: pathOf(setting.href), labelKey: label(setting) };

  const parent = closest(
    pathname,
    top.filter((i) => !i.exact),
  );
  if (parent) return { href: pathOf(parent.href), labelKey: label(parent) };
  const owner = top.find((i) => i.activePaths?.some((p) => under(pathname, p)));
  if (owner) return { href: pathOf(owner.href), labelKey: label(owner) };
  return null;
};
