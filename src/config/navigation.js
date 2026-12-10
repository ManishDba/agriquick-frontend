import { isFeatureEnabled } from "./features";
import { accessNavigation } from "@/modules/access/config/navigation";
import { shopsNavigation } from "@/modules/shops/config/navigation";
import { themeNavigation } from "@/modules/theme/config/navigation";
import { categoriesNavigation } from "@/modules/categories/config/navigation";

// Dashboard menu registry: har module apne items deta hai.
// Naya module = yahan ek line { feature, items }.
// Item: { href, labelKey (i18n), labelKeyByScope? ({ shop: "..." }), icon, permission? | anyPermission?: [...] }
const sections = [
  { feature: "shops", items: shopsNavigation },
  { feature: "categories", items: categoriesNavigation },
  { feature: "access", items: accessNavigation },
  { feature: "theme", items: themeNavigation },
  // { feature: "products", items: productsNavigation },
];

/** User ko dikhne wale menu items (feature chalu + permission ho) */
export const getNavigation = (can) =>
  sections
    .filter((s) => isFeatureEnabled(s.feature))
    .flatMap((s) => s.items)
    .filter((item) => (!item.permission || can(item.permission)) && (!item.anyPermission || item.anyPermission.some(can)));
