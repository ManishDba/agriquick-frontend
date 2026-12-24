// Inventory & Stock module ka public "darwaza".
export { default as StockManager } from "./components/StockManager";
export { default as BatchManager } from "./components/BatchManager";
export { default as BatchFields, emptyBatch } from "./components/BatchFields"; // purchases: maal lete waqt
export { default as MovementHistory } from "./components/MovementHistory";
export { inventoryNavigation, inventoryHref } from "./config/navigation";
// Orders/purchases ke liye (stock badalne ke baad cache taaza)
export { inventoryKeys, useStockSummary, useBatchSummary } from "./hooks/useInventoryQueries";