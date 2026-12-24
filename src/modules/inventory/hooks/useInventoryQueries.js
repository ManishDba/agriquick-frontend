"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as inventoryService from "../services/inventory.service";

// Stock ka server data (TanStack Query). Kuch bhi badla -> poora "inventory" cache taaza
// (list, summary/alerts, itihaas sab ek saath sahi dikhen).
// shopId: platform admin ki chuni shop; shop admin ke liye "" (backend apni shop leta hai)

export const inventoryKeys = {
  all: ["inventory"],
  stock: (params) => ["inventory", "stock", params],
  summary: (shopId) => ["inventory", "summary", shopId],
  item: (variantId, shopId) => ["inventory", "item", variantId, shopId],
  movements: (params) => ["inventory", "movements", params],
  settings: (shopId) => ["inventory", "settings", shopId],
  batches: (params) => ["inventory", "batches", params],
  batchSummary: (shopId) => ["inventory", "batch-summary", shopId],
};

export const useStock = (params, { enabled = true } = {}) =>
  useQuery({ queryKey: inventoryKeys.stock(params), queryFn: () => inventoryService.listStock(params), placeholderData: keepPreviousData, enabled });

export const useStockSummary = (shopId, { enabled = true } = {}) =>
  useQuery({ queryKey: inventoryKeys.summary(shopId), queryFn: () => inventoryService.getStockSummary(shopId), select: (d) => d.summary, enabled });

export const useMovements = (params, { enabled = true } = {}) =>
  useQuery({ queryKey: inventoryKeys.movements(params), queryFn: () => inventoryService.listMovements(params), placeholderData: keepPreviousData, enabled });

export const useInventorySettings = (shopId, { enabled = true } = {}) =>
  useQuery({ queryKey: inventoryKeys.settings(shopId), queryFn: () => inventoryService.getInventorySettings(shopId), select: (d) => d.settings, enabled });

export const useStockItem = (variantId, shopId) =>
  useQuery({ queryKey: inventoryKeys.item(variantId, shopId), queryFn: () => inventoryService.getStockItem(variantId, shopId), select: (d) => d.item, enabled: variantId != null });

export const useBatches = (params, { enabled = true } = {}) =>
  useQuery({ queryKey: inventoryKeys.batches(params), queryFn: () => inventoryService.listBatches(params), placeholderData: keepPreviousData, enabled });

/** Ek pack ke saare batch jinme maal hai (dropdown). Pack badle to purane pack ke batch na dikhen: placeholder nahi */
export const usePackBatches = (variantId, shopId) => {
  const params = { variantId, shopId, limit: 100 };
  return useQuery({ queryKey: inventoryKeys.batches(params), queryFn: () => inventoryService.listBatches(params), select: (d) => d.batches, enabled: variantId != null });
};

export const useBatchSummary = (shopId, { enabled = true } = {}) =>
  useQuery({ queryKey: inventoryKeys.batchSummary(shopId), queryFn: () => inventoryService.getBatchSummary(shopId), select: (d) => d.summary, enabled });

const useInventoryMutation = (mutationFn) => {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => queryClient.invalidateQueries({ queryKey: inventoryKeys.all }) });
};

export const useRecordMovement = () => useInventoryMutation(({ variantId, data }) => inventoryService.recordMovement(variantId, data));
export const useSetMinStock = () => useInventoryMutation(({ variantId, data }) => inventoryService.setMinStock(variantId, data));
export const useUpdateInventorySettings = () => useInventoryMutation((data) => inventoryService.updateInventorySettings(data));
export const useCreateBatch = () => useInventoryMutation(({ variantId, data }) => inventoryService.createBatch(variantId, data));
export const useUpdateBatch = () => useInventoryMutation(({ id, data }) => inventoryService.updateBatch(id, data));
