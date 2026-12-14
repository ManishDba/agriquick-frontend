"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as cartService from "../services/cart.service";

// Cart / wishlist / catalog ka server data (TanStack Query).
// Cart badli -> catalog/wishlist ke "cart mein kitna" nishaan bhi taaze.

export const cartKeys = {
  all: ["cart"],
  shops: ["cart", "shops"],
  catalog: (params) => ["cart", "catalog", params],
  items: (shopId) => ["cart", "items", shopId],
  wishlist: (shopId) => ["cart", "wishlist", shopId],
};

export const useShoppingShops = () =>
  useQuery({ queryKey: cartKeys.shops, queryFn: cartService.listShops, select: (d) => d.shops, staleTime: 5 * 60_000 });

export const useCatalog = (params, { enabled = true } = {}) =>
  useQuery({ queryKey: cartKeys.catalog(params), queryFn: () => cartService.listCatalog(params), placeholderData: keepPreviousData, enabled });

/** Product page: { product: card + description + images } */
export const useCatalogProduct = (id, shopId) =>
  useQuery({ queryKey: ["cart", "catalog", "product", id, shopId], queryFn: () => cartService.getCatalogProduct({ id, shopId }), select: (d) => d.product, enabled: id != null && shopId != null });

export const useCart = (shopId) =>
  useQuery({ queryKey: cartKeys.items(shopId), queryFn: () => cartService.getCart(shopId), select: (d) => d.cart, enabled: shopId != null });

export const useWishlist = (shopId) =>
  useQuery({ queryKey: cartKeys.wishlist(shopId), queryFn: () => cartService.getWishlist(shopId), select: (d) => d.products, enabled: shopId != null });

/** Cart badalne wala kaam: jawab mein poori cart aati hai -> seedha cache mein */
const useCartMutation = (mutationFn) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (data) => {
      if (data?.cart) queryClient.setQueryData(cartKeys.items(data.cart.shopId), data);
    },
    onError: (_err, vars) => {
      // Stock/daam badal gaya ho sakta hai: taaza haalat dikhao
      if (vars?.shopId != null) queryClient.invalidateQueries({ queryKey: cartKeys.items(vars.shopId) });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["cart", "catalog"] });
      queryClient.invalidateQueries({ queryKey: ["cart", "wishlist"] });
    },
  });
};

export const useAddToCart = () => useCartMutation(cartService.addItem);
export const useUpdateCartItem = () => useCartMutation(cartService.updateItem);
export const useRemoveCartItem = () => useCartMutation(cartService.removeItem);
export const useClearCart = () => useCartMutation(cartService.clearCart);

/** Checkout se pehle jaanch: galti (CART_NOT_READY) par cart taazi (lines par dikkat dikhe) */
export const useValidateCart = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: cartService.validateCart,
    onSuccess: (data) => queryClient.setQueryData(cartKeys.items(data.cart.shopId), data),
    onError: (_err, vars) => queryClient.invalidateQueries({ queryKey: cartKeys.items(vars.shopId) }),
  });
};

/** { shopId, productId, add } -> wishlist mein jodo / hatao */
export const useToggleWishlist = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ add, ...vars }) => (add ? cartService.addToWishlist(vars) : cartService.removeFromWishlist(vars)),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["cart", "catalog"] });
      queryClient.invalidateQueries({ queryKey: ["cart", "wishlist"] });
    },
  });
};
