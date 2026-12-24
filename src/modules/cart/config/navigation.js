// Customer menu: cart.manage + sirf "self" scope (customer). Platform admin ke paas saari
// permissions hoti hain, par uske admin menu mein khareedari nahi chahiye.
export const cartNavigation = [
  { href: "/dashboard/catalog", labelKey: "cart.nav.catalog", icon: "store", permission: "cart.manage", scopes: ["self"] },
  { href: "/dashboard/cart", labelKey: "cart.nav.cart", icon: "cart", permission: "cart.manage", scopes: ["self"] },
  { href: "/dashboard/wishlist", labelKey: "cart.nav.wishlist", icon: "heart", customerKey: "wishlist", permission: "cart.manage", scopes: ["self"] },
];

// checkout ka page orders module deta hai (cart -> order)
export const cartHref = {
  catalog: "/dashboard/catalog",
  cart: "/dashboard/cart",
  wishlist: "/dashboard/wishlist",
  checkout: "/dashboard/checkout",
  // Product page (vivaran + reviews); shop di ho to usi shop ka
  product: (id, shopId) => `/dashboard/catalog/product?id=${id}${shopId ? `&shop=${shopId}` : ""}`,
};
