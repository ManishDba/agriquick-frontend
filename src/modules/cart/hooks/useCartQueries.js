"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth, LOGIN_PATH } from "@/modules/auth";
import * as cartService from "../services/cart.service";
import { guestCart, useGuestItems } from "./guestCart";

// Cart / wishlist / catalog ka server data (TanStack Query).
// Cart badli -> catalog/wishlist ke "cart mein kitna" nishaan bhi taaze.
// Guest (bina login): catalog wahi API; cart browser mein (guestCart) + backend preview se daam / stock. Pages ko farq nahi.

const useIsGuest = () => useAuth().status === "unauthenticated";
/** Login page, wapas isi page par (?next=) */
export const loginHref = (next) => `${LOGIN_PATH}?next=${encodeURIComponent(next || (typeof window !== "undefined" ? window.location.pathname + window.location.search : "/"))}`;

/** Guest: catalog card par "cart mein kitna" browser cart se */
const withGuestQuantities = (items) => (card) => ({
  ...card,
  variants: (card.variants || []).map((v) => ({ ...v, cartQuantity: items.find((i) => i.variantId === v.id)?.quantity || 0 })),
});

export const cartKeys = {
  all: ["cart"],
  shops: ["cart", "shops"],
  catalog: (params) => ["cart", "catalog", params],
  items: (shopId) => ["cart", "items", shopId],
  wishlist: (shopId) => ["cart", "wishlist", shopId],
};

export const useShoppingShops = () => useQuery({ queryKey: cartKeys.shops, queryFn: cartService.listShops, select: (d) => d.shops, staleTime: 5 * 60_000 });

export const useCatalog = (params, { enabled = true } = {}) => {
  const guest = useIsGuest();
  const items = useGuestItems(guest ? params?.shopId : null);
  return useQuery({
    queryKey: cartKeys.catalog(params),
    queryFn: () => cartService.listCatalog(params),
    placeholderData: keepPreviousData,
    enabled,
    select: guest ? (d) => ({ ...d, products: d.products.map(withGuestQuantities(items)) }) : undefined,
  });
};

/** Product page: { product: card + description + images } */
export const useCatalogProduct = (id, shopId) => {
  const guest = useIsGuest();
  const items = useGuestItems(guest ? shopId : null);
  return useQuery({
    queryKey: ["cart", "catalog", "product", id, shopId],
    queryFn: () => cartService.getCatalogProduct({ id, shopId }),
    select: guest ? (d) => withGuestQuantities(items)(d.product) : (d) => d.product,
    enabled: id != null && shopId != null,
  });
};

export const useCart = (shopId) => {
  const { status } = useAuth();
  const guest = status === "unauthenticated";
  const items = useGuestItems(guest ? shopId : null);
  return useQuery({
    queryKey: guest ? ["cart", "guest", shopId, items] : cartKeys.items(shopId),
    queryFn: () => (guest ? cartService.previewGuestCart({ shopId, items }) : cartService.getCart(shopId)),
    select: (d) => d.cart,
    placeholderData: guest ? keepPreviousData : undefined,
    enabled: shopId != null && status !== "loading",
  });
};

export const useWishlist = (shopId) => {
  const guest = useIsGuest();
  return useQuery({ queryKey: cartKeys.wishlist(shopId), queryFn: () => cartService.getWishlist(shopId), select: (d) => d.products, enabled: shopId != null && !guest });
};

/** Cart badalne wala kaam: jawab mein poori cart aati hai -> seedha cache mein. Guest: browser cart badlo */
const useCartMutation = (mutationFn, guestFn) => {
  const queryClient = useQueryClient();
  const guest = useIsGuest();
  return useMutation({
    mutationFn: guest ? async (vars) => (guestFn(vars), null) : mutationFn,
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

export const useAddToCart = () => useCartMutation(cartService.addItem, guestCart.add);
export const useUpdateCartItem = () => useCartMutation(cartService.updateItem, guestCart.update);
export const useRemoveCartItem = () => useCartMutation(cartService.removeItem, guestCart.remove);
export const useClearCart = () => useCartMutation(cartService.clearCart, guestCart.clear);

/** Checkout se pehle jaanch: galti (CART_NOT_READY) par cart taazi (lines par dikkat dikhe) */
export const useValidateCart = () => {
  const queryClient = useQueryClient();
  const guest = useIsGuest();
  return useMutation({
    // Guest: checkout ke liye login chahiye -> jaanch login ke baad (cart account mein judne par)
    mutationFn: guest ? async ({ shopId }) => ({ cart: { shopId, guest: true } }) : cartService.validateCart,
    onSuccess: (data) => !data.cart.guest && queryClient.setQueryData(cartKeys.items(data.cart.shopId), data),
    onError: (_err, vars) => queryClient.invalidateQueries({ queryKey: cartKeys.items(vars.shopId) }),
  });
};

/** { shopId, productId, add } -> wishlist mein jodo / hatao */
export const useToggleWishlist = () => {
  const queryClient = useQueryClient();
  const guest = useIsGuest();
  return useMutation({
    // Wishlist account mein rehti hai: guest ko login par bhejo (wapas isi page par)
    mutationFn: guest
      ? async () => {
          window.location.assign(loginHref());
          return new Promise(() => {}); // page badal raha hai
        }
      : ({ add, ...vars }) => (add ? cartService.addToWishlist(vars) : cartService.removeFromWishlist(vars)),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["cart", "catalog"] });
      queryClient.invalidateQueries({ queryKey: ["cart", "wishlist"] });
    },
  });
};

/** Home page / category list (public). "cart" key ke neeche: cart badle to "cart mein kitna" bhi taaza */
export const useStorefront = (shopId) =>
  useQuery({ queryKey: ["cart", "catalog", "storefront", shopId], queryFn: () => cartService.getStorefront(shopId), enabled: shopId != null, staleTime: 30_000 });
