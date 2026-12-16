// Products menu: product.create ya product.update wale (platform: catalog + sab shops; shop: apne + global ke daam)
export const productsNavigation = [
  { href: "/dashboard/products", labelKey: "products.nav", icon: "package", anyPermission: ["product.create", "product.update"], exceptPaths: ["/dashboard/products/photos"] },
  // Kai photos ek saath (asli photo + uska haq)
  { href: "/dashboard/products/photos", labelKey: "products.photos.nav", icon: "imagePlus", permission: "product.update" },
];

export const productHref = {
  list: "/dashboard/products",
  create: "/dashboard/products/new",
  edit: (id) => `/dashboard/products/edit?id=${id}`,
  details: (id) => `/dashboard/products/details?id=${id}`,
  photos: "/dashboard/products/photos",
};
