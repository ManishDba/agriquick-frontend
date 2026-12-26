"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as ordersService from "../services/orders.service";

// Orders ka server data (TanStack Query).
// Order bana / cancel / maal nikla -> cart, catalog (stock) aur inventory bhi taaze.

export const orderKeys = {
  all: ["orders"],
  list: (params) => ["orders", "list", params],
  detail: (id) => ["orders", "detail", id],
  checkout: (shopId) => ["orders", "checkout", shopId],
};

export const useOrders = (params) =>
  useQuery({ queryKey: orderKeys.list(params), queryFn: () => ordersService.listOrders(params), placeholderData: keepPreviousData });

export const useOrder = (id) =>
  useQuery({ queryKey: orderKeys.detail(id), queryFn: () => ordersService.getOrder(id), enabled: id != null, select: (d) => d.order });

export const useCheckoutInfo = (shopId) =>
  useQuery({ queryKey: orderKeys.checkout(shopId), queryFn: () => ordersService.getCheckoutInfo(shopId), enabled: shopId != null, select: (d) => d.checkout });

const refreshRelated = (queryClient) => {
  queryClient.invalidateQueries({ queryKey: ["orders", "list"] });
  queryClient.invalidateQueries({ queryKey: ["cart"] }); // cart khaali / stock badla
  queryClient.invalidateQueries({ queryKey: ["inventory"] });
  queryClient.invalidateQueries({ queryKey: ["invoices"] }); // confirm par bill banta / cancel par void
};

/** Order dena. Galti (stock/cart badli) par bhi cart taazi, taaki dikkat wali line dikhe. */
export const usePlaceOrder = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ordersService.placeOrder,
    onSuccess: (data) => queryClient.setQueryData(orderKeys.detail(data.order.id), data),
    // Checkout khula tha tabhi shop ne pickup band kiya: form ko nayi setting mile
    onError: (err) => err.code === "PICKUP_DISABLED" && queryClient.invalidateQueries({ queryKey: ["orders", "checkout"] }),
    onSettled: () => refreshRelated(queryClient),
  });
};

const useOrderMutation = (mutationFn) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (data) => {
      queryClient.setQueryData(orderKeys.detail(data.order.id), data);
      refreshRelated(queryClient);
    },
  });
};

export const useChangeOrderStatus = () => useOrderMutation(ordersService.changeStatus);
export const useCancelOrder = () => useOrderMutation(ordersService.cancelOrder);
export const useSetOrderDiscount = () => useOrderMutation(ordersService.setDiscount);

// ---------- address book ----------
export const useAddresses = ({ enabled = true } = {}) => useQuery({ queryKey: ["orders", "addresses"], queryFn: ordersService.listAddresses, select: (d) => d.addresses, enabled });
const useAddressChange = (fn) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders", "addresses"] });
      queryClient.invalidateQueries({ queryKey: ["orders", "checkout"] });
    },
  });
};
export const useSaveAddress = () => useAddressChange(ordersService.saveAddress);
export const useDeleteAddress = () => useAddressChange(ordersService.deleteAddress);
