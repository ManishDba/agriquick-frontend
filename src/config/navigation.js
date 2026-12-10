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

// Dashboard menu registry: har module apne items deta hai.
// Naya module = yahan ek line { feature, items }.
// Item: { href, labelKey (i18n), labelKeyByScope? ({ shop: "..." }), icon, permission? | anyPermission?: [...],
//        scopes?: ["self"] (sirf in role scopes ko; jaise customer ki khareedari) }
const sections = [
  { feature: "cart", items: cartNavigation },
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
    .filter((s) => isFeatureEnabled(s.feature))
    .flatMap((s) => s.items)
    .filter(
      (item) =>
        (!item.permission || can(item.permission)) &&
        (!item.anyPermission || item.anyPermission.some(can)) &&
        (!item.scopes || item.scopes.includes(scope))
    );
