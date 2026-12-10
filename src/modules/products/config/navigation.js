// Products menu: product.create ya product.update wale (platform: catalog + sab shops; shop: apne + global ke daam)
export const productsNavigation = [
  { href: "/dashboard/products", labelKey: "products.nav", icon: "package", anyPermission: ["product.create", "product.update"] },
];

export const productHref = {
  list: "/dashboard/products",
  create: "/dashboard/products/new",
  edit: (id) => `/dashboard/products/edit?id=${id}`,
  details: (id) => `/dashboard/products/details?id=${id}`,
};
