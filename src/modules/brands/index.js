// Brand Management module ka public "darwaza".
export { default as BrandsManager } from "./components/BrandsManager";
export { brandsNavigation } from "./config/navigation";
// Products module ke liye (brand chunna / storefront filter)
export { useBrands, usePublicBrands } from "./hooks/useBrandQueries";
