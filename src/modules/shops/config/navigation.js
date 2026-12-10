// Shops menu. Platform admin ko "Shops" (sab), shop admin ko "My shop" (sirf apni).
export const shopsNavigation = [
  {
    href: "/dashboard/shops",
    labelKey: "shops.nav.shops",
    labelKeyByScope: { shop: "shops.nav.myShop" },
    icon: "store",
    permission: "shop.view",
  },
];
