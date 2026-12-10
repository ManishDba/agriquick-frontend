// Supplier Management module ka public "darwaza".
export { default as SuppliersManager } from "./components/SuppliersManager";
export { default as SupplierDetailsPage } from "./components/SupplierDetails";
export { suppliersNavigation } from "./config/navigation";
// Purchases module ke liye (supplier chunna, kharid ke baad cache taaza)
export { useSuppliers, supplierKeys } from "./hooks/useSupplierQueries";