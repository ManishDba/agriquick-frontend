"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as productsService from "../services/products.service";

// Products ka server data (TanStack Query). Kuch bhi badla -> "products" cache taaza.

export const productKeys = {
  all: ["products"],
  list: (params) => ["products", "list", params],
  detail: (id) => ["products", "detail", id],
};

export const useProducts = (params) =>
  useQuery({
    queryKey: productKeys.list(params),
    queryFn: () => productsService.listProducts(params),
    placeholderData: keepPreviousData,
  });

export const useProduct = (id) =>
  useQuery({
    queryKey: productKeys.detail(id),
    queryFn: () => productsService.getProduct(id),
    enabled: id != null,
    select: (data) => data.product,
  });

const useProductMutation = (mutationFn) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (data) => {
      // Server ka jawab hi taaza product: details cache mein seedha, list dobara
      if (data?.product) queryClient.setQueryData(productKeys.detail(data.product.id), data);
      queryClient.invalidateQueries({ queryKey: ["products", "list"] });
    },
  });
};

/** { id?, data } -> id ho to update, warna naya product */
export const useSaveProduct = () =>
  useProductMutation(({ id, data }) => (id ? productsService.updateProduct(id, data) : productsService.createProduct(data)));

export const useSetProductStatus = () => useProductMutation(({ id, status }) => productsService.setProductStatus(id, status));

export const useSetShopPrice = () =>
  useProductMutation(({ id, variantId, data }) => productsService.setShopPrice(id, variantId, data));
export const useClearShopPrice = () => useProductMutation(({ id, variantId }) => productsService.clearShopPrice(id, variantId));

export const useAddProductImage = () =>
  useProductMutation(({ id, file, meta }) => productsService.addProductImage(id, file, meta));
export const useUpdateImageMeta = () =>
  useProductMutation(({ id, imageId, meta }) => productsService.updateImageMeta(id, imageId, meta));
export const useRemoveProductImage = () =>
  useProductMutation(({ id, imageId }) => productsService.removeProductImage(id, imageId));
export const useMakePrimaryImage = () => useProductMutation(({ id, imageId }) => productsService.makePrimaryImage(id, imageId));
