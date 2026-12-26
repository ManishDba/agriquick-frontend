"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as shopsService from "../services/shops.service";

// Shops ka server data (TanStack Query). Kuch bhi badla -> "shops" cache taaza.
// Users ke form mein shops ki list hoti hai, isliye "access" cache bhi.

export const shopKeys = {
  all: ["shops"],
  list: (params) => ["shops", "list", params],
  detail: (id) => ["shops", "detail", id],
};

export const useShops = (params, { enabled = true } = {}) =>
  useQuery({
    queryKey: shopKeys.list(params),
    queryFn: () => shopsService.listShops(params),
    placeholderData: keepPreviousData,
    enabled,
  });

export const useShop = (id) =>
  useQuery({
    queryKey: shopKeys.detail(id),
    queryFn: () => shopsService.getShop(id),
    enabled: id != null,
    select: (data) => data.shop,
  });

const useShopMutation = (mutationFn) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shopKeys.all });
      queryClient.invalidateQueries({ queryKey: ["access"] });
      queryClient.invalidateQueries({ queryKey: ["theme"] }); // shop ka naam/logo theme mein dikhta hai
    },
  });
};

/** { id?, data } -> id ho to update, warna nayi shop */
export const useSaveShop = () =>
  useShopMutation(({ id, data }) => (id ? shopsService.updateShop(id, data) : shopsService.createShop(data)));

export const useSetShopStatus = () => useShopMutation(({ id, status, reason }) => shopsService.setShopStatus(id, status, reason));

/** Grahak ke app mein kya dikhe (toggle) */
export const useCustomerApp = (id, { enabled = true } = {}) => useQuery({ queryKey: [...shopKeys.all, "customer-app", id], queryFn: () => shopsService.getCustomerApp(id), enabled });
export const useSetCustomerFeature = (id) => {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: ({ key, visible }) => shopsService.setCustomerFeature(id, key, visible), onSettled: () => queryClient.invalidateQueries({ queryKey: [...shopKeys.all, "customer-app"] }) });
};

export const useUploadShopLogo = () => useShopMutation(({ id, file }) => shopsService.uploadShopLogo(id, file));

export const useRemoveShopLogo = () => useShopMutation((id) => shopsService.removeShopLogo(id));
