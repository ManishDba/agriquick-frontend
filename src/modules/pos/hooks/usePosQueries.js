"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as posService from "../services/pos.service";

export const posKeys = {
  config: (shopId) => ["pos", "config", shopId],
  products: (params) => ["pos", "products", params],
  quotes: ["pos", "quote"],
  quote: (data) => ["pos", "quote", data],
  sale: (id) => ["pos", "sale", id],
};

export const usePosConfig = (shopId) => useQuery({ queryKey: posKeys.config(shopId), queryFn: () => posService.getConfig(shopId), select: (d) => d.config, staleTime: 60_000 });

export const usePosProducts = (params, { enabled = true } = {}) =>
  useQuery({ queryKey: posKeys.products(params), queryFn: () => posService.listProducts(params), select: (d) => d.products, placeholderData: keepPreviousData, enabled });

/** Bill ka hisaab (backend). Cart badalte hi naya; purana dikhta rehta hai jab tak naya na aaye (isPlaceholderData) */
export const useQuote = (data) =>
  useQuery({
    queryKey: posKeys.quote(data),
    queryFn: () => posService.quote(data),
    select: (d) => d.quote,
    enabled: data.items.length > 0,
    placeholderData: keepPreviousData,
    staleTime: 0,
    gcTime: 30_000,
    retry: false,
  });

/** Bill ki haalat. PENDING (online payment) ho to har 4 second jaancho: webhook se bhi poora ho sakta hai */
export const useSale = (orderId) =>
  useQuery({
    queryKey: posKeys.sale(orderId),
    queryFn: () => posService.getSale(orderId),
    enabled: orderId != null,
    refetchInterval: (q) => (q.state.data && q.state.data.order.status !== "PENDING" ? false : 4000),
  });

/** Bikri se stock, orders, invoices, khata, dashboard sab badalte hain: poora cache taaza */
export const useRefreshAll = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries();
};

export const useCreateSale = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: posService.createSale,
    onSuccess: () => queryClient.invalidateQueries(),
    // Stock / daam badla: cart ka hisaab dobara
    onError: () => queryClient.invalidateQueries({ queryKey: posKeys.quotes }),
  });
};

export const useLinkBarcode = () => {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: posService.linkBarcode, onSuccess: () => queryClient.invalidateQueries({ queryKey: ["products"] }) });
};
