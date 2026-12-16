// Product Management module ka public "darwaza".
export { default as ProductsManager } from "./components/ProductsManager";
export { ProductCreatePage, ProductEditPage } from "./components/ProductForm";
export { default as ProductDetailsPage, ProductFacts } from "./components/ProductDetails";
export { default as ProductPhotosPage } from "./components/ProductPhotosPage";
export { productsNavigation, productHref } from "./config/navigation";
// Inventory/orders ke liye (product chunna)
export { useProducts, useProduct, productKeys } from "./hooks/useProductQueries";