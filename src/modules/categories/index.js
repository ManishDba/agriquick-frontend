// Category Management module ka public "darwaza".
export { default as CategoriesManager } from "./components/CategoriesManager";
export { categoriesNavigation } from "./config/navigation";
// Products module ke liye (category chunna / storefront)
export { useCategoryTree, usePublicCategories } from "./hooks/useCategoryQueries";
export { parentOptions } from "./utils";
