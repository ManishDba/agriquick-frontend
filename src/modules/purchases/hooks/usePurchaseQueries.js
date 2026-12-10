"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as purchasesService from "../services/purchases.service";

// Purchases ka server data (TanStack Query).
// Maal aaya / payment -> stock aur supplier ka baaki bhi badalta hai: unke cache bhi taaza.

export const purchaseKeys = {
  all: ["purchases"],
  list: (params) => ["purchases", "list", params],
  detail: (id) => ["purchases", "detail", id],
  lookup: (params) => ["purchases", "lookup", params],
};

export const usePurchases = (params) =>
  useQuery({ queryKey: purchaseKeys.list(params), queryFn: () => purchasesService.listPurchases(params), placeholderData: keepPreviousData });

export const usePurchase = (id) =>
  useQuery({ queryKey: purchaseKeys.detail(id), queryFn: () => purchasesService.getPurchase(id), enabled: id != null, select: (d) => d.purchase });

/** PO mein jodne ke liye pack khojna */
export const useVariantLookup = (params, { enabled = true } = {}) =>
  useQuery({
    queryKey: purchaseKeys.lookup(params),
    queryFn: () => purchasesService.lookupVariants(params),
    select: (d) => d.variants,
    placeholderData: keepPreviousData,
    enabled,
  });

const usePurchaseMutation = (mutationFn) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (data) => {
      if (data?.purchase) queryClient.setQueryData(purchaseKeys.detail(data.purchase.id), data);
      queryClient.invalidateQueries({ queryKey: ["purchases", "list"] });
      queryClient.invalidateQueries({ queryKey: ["inventory"] }); // stock badla
      queryClient.invalidateQueries({ queryKey: ["suppliers"] }); // supplier ka baaki badla
    },
  });
};

/** { id?, data } -> id ho to update, warna naya PO */
export const useSavePurchase = () =>
  usePurchaseMutation(({ id, data }) => (id ? purchasesService.updatePurchase(id, data) : purchasesService.createPurchase(data)));
export const useMarkOrdered = () => usePurchaseMutation((id) => purchasesService.markOrdered(id));
export const useReceivePurchase = () => usePurchaseMutation(({ id, data }) => purchasesService.receivePurchase(id, data));
export const useCancelPurchase = () => usePurchaseMutation(({ id, data }) => purchasesService.cancelPurchase(id, data));
export const useRecordPayment = () => usePurchaseMutation(({ id, data }) => purchasesService.recordPayment(id, data));