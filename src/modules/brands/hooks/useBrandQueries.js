"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as brandsService from "../services/brands.service";

// Brands ka server data (TanStack Query). Kuch bhi badla -> "brands" cache taaza.

export const brandKeys = {
  all: ["brands"],
  list: (params) => ["brands", "list", params],
  detail: (id) => ["brands", "detail", id],
  public: (shopId) => ["brands", "public", shopId ?? "none"],
};

export const useBrands = (params, { enabled = true } = {}) =>
  useQuery({
    queryKey: brandKeys.list(params),
    queryFn: () => brandsService.listBrands(params),
    placeholderData: keepPreviousData,
    enabled,
  });

export const useBrand = (id) =>
  useQuery({
    queryKey: brandKeys.detail(id),
    queryFn: () => brandsService.getBrand(id),
    enabled: id != null,
    select: (data) => data.brand,
  });

/** Customers ke liye (storefront / product filter) */
export const usePublicBrands = (shopId) =>
  useQuery({
    queryKey: brandKeys.public(shopId),
    queryFn: () => brandsService.getPublicBrands(shopId),
    select: (data) => data.brands,
    staleTime: 5 * 60_000,
  });

const useBrandMutation = (mutationFn) => {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => queryClient.invalidateQueries({ queryKey: brandKeys.all }) });
};

/** { id?, data } -> id ho to update, warna naya brand */
export const useSaveBrand = () =>
  useBrandMutation(({ id, data }) => (id ? brandsService.updateBrand(id, data) : brandsService.createBrand(data)));

export const useSetBrandStatus = () => useBrandMutation(({ id, status }) => brandsService.setBrandStatus(id, status));
export const useDeleteBrand = () => useBrandMutation((id) => brandsService.deleteBrand(id));
export const useUploadBrandLogo = () => useBrandMutation(({ id, file }) => brandsService.uploadBrandLogo(id, file));
export const useRemoveBrandLogo = () => useBrandMutation((id) => brandsService.removeBrandLogo(id));
