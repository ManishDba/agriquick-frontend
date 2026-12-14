import { isFeatureEnabled } from "./features";
import { categoriesNavigation } from "@/modules/categories/config/navigation";
import { brandsNavigation } from "@/modules/brands/config/navigation";
import { suppliersNavigation } from "@/modules/suppliers/config/navigation";
import { productsNavigation } from "@/modules/products/config/navigation";
import { inventoryNavigation } from "@/modules/inventory/config/navigation";
import { purchasesNavigation } from "@/modules/purchases/config/navigation";
import { cartNavigation } from "@/modules/cart/config/navigation";
import { ordersNavigation } from "@/modules/orders/config/navigation";
import { invoicesNavigation } from "@/modules/invoices/config/navigation";
import { paymentsNavigation } from "@/modules/payments/config/navigation";
import { khataNavigation } from "@/modules/khata/config/navigation";
import { collectionsNavigation } from "@/modules/collections/config/navigation";
import { deliveryNavigation } from "@/modules/delivery/config/navigation";
import { reviewsNavigation } from "@/modules/reviews/config/navigation";
import { reportsNavigation } from "@/modules/reports/config/navigation";
import { settingsGroups, settingsHref } from "./settings";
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
const sections = [
  { feature: "platform", items: adminNavigation }, // super admin: ek "Admin panel" (sab admin kaam wahan)
  { feature: "reports", items: reportsNavigation },
  { feature: "cart", items: cartNavigation },
  { feature: "orders", items: ordersNavigation },
  { feature: "invoices", items: invoicesNavigation },
  // collections chalu ho to "Payment history" (orders + khata) hi dikhe; purana payments page URL se khulta rahe
  { feature: "payments", items: paymentsNavigation, unless: "collections" },
  { feature: "collections", items: collectionsNavigation },
  { feature: "delivery", items: deliveryNavigation },
  { feature: "reports", items: customersNavigation }, // shop admin: Customers
  { feature: "khata", items: khataNavigation },
  { feature: "reviews", items: reviewsNavigation },
  { feature: "offers", items: offersNavigation },
  { feature: "complaints", items: complaintsNavigation },
  { feature: "products", items: productsNavigation },
  { feature: "inventory", items: inventoryNavigation },
  { feature: "purchases", items: purchasesNavigation },
  { feature: "categories", items: categoriesNavigation },
  { feature: "brands", items: brandsNavigation },
  { feature: "suppliers", items: suppliersNavigation },
];

/** Item is user ko dikhe? (permission + role scope) - sidebar aur settings page dono */
export const canSee = (item, can, scope) =>
  (!item.permission || can(item.permission)) &&
  (!item.anyPermission || item.anyPermission.some(can)) &&
  (!item.unlessPermission || !can(item.unlessPermission)) &&
  (!item.scopes || item.scopes.includes(scope));

/** User ko dikhne wale menu items (feature chalu + permission + role scope) + aakhir mein "Settings" */
export const getNavigation = (can, scope) => {
  const items = sections
    .filter((s) => isFeatureEnabled(s.feature) && !(s.unless && isFeatureEnabled(s.unless)))
    .flatMap((s) => s.items)
    .filter((item) => canSee(item, can, scope));
  // Settings: in pages par bhi sidebar mein "Settings" chuna dikhe
  const activePaths = settingsGroups.flatMap((g) => g.items.map((i) => i.href));
  return [...items, { href: settingsHref, labelKey: "settings.nav", icon: "settings", activePaths }];
};
