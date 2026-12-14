import { isFeatureEnabled } from "./features";
import { accessNavigation } from "@/modules/access/config/navigation";
import { shopsNavigation } from "@/modules/shops/config/navigation";
import { themeNavigation } from "@/modules/theme/config/navigation";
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

// Dashboard menu registry: har module apne items deta hai.
// Naya module = yahan ek line { feature, items }.
// Item: { href, labelKey (i18n), labelKeyByScope? ({ shop: "..." }), icon, permission? | anyPermission?: [...],
//        scopes?: ["self"] (sirf in role scopes ko; jaise customer ki khareedari),
//        unlessPermission?: "x" (ye permission ho to item nahi; jaise partner ka menu shop admin ko nahi) }
const sections = [
  { feature: "cart", items: cartNavigation },
  { feature: "orders", items: ordersNavigation },
  { feature: "invoices", items: invoicesNavigation },
  // collections chalu ho to "Payment history" (orders + khata) hi dikhe; purana payments page URL se khulta rahe
  { feature: "payments", items: paymentsNavigation, unless: "collections" },
  { feature: "collections", items: collectionsNavigation },
  { feature: "delivery", items: deliveryNavigation },
  { feature: "khata", items: khataNavigation },
  { feature: "shops", items: shopsNavigation },
  { feature: "products", items: productsNavigation },
  { feature: "inventory", items: inventoryNavigation },
  { feature: "purchases", items: purchasesNavigation },
  { feature: "categories", items: categoriesNavigation },
  { feature: "brands", items: brandsNavigation },
  { feature: "suppliers", items: suppliersNavigation },
  { feature: "access", items: accessNavigation },
  { feature: "theme", items: themeNavigation },
  // { feature: "products", items: productsNavigation },
];

/** User ko dikhne wale menu items (feature chalu + permission + role scope) */
export const getNavigation = (can, scope) =>
  sections
    .filter((s) => isFeatureEnabled(s.feature) && !(s.unless && isFeatureEnabled(s.unless)))
    .flatMap((s) => s.items)
    .filter(
      (item) =>
        (!item.permission || can(item.permission)) &&
        (!item.anyPermission || item.anyPermission.some(can)) &&
        (!item.unlessPermission || !can(item.unlessPermission)) &&
        (!item.scopes || item.scopes.includes(scope))
    );
