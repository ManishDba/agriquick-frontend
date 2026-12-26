// Shop Management module ka public "darwaza". Baaki app sirf yahan se import kare.
export { default as ShopsManager } from "./components/ShopsManager";
export { default as ShopDetailsPage } from "./components/ShopDetailsPage";
export { default as ShopAvatar } from "./components/ShopAvatar";
export { default as LogoUploader } from "./components/LogoUploader";
export { shopsNavigation } from "./config/navigation";
// Doosre modules ke liye (jaise category form mein shop chunna)
export { useShops, useCustomerApp, useSetCustomerFeature } from "./hooks/useShopQueries";
export { ShopScopeFilter, ShopFilterSelect, OwnerSelect, StateField } from "./components/ShopScopeControls";
