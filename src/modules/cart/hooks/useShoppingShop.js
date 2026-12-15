"use client";

import { useCallback, useSyncExternalStore } from "react";
import { useAuth } from "@/modules/auth";
import { useShoppingShops } from "./useCartQueries";

// Customer kis shop se khareed raha hai: chuni hui (is browser mein yaad), warna apni shop,
// warna pehli chalu shop. Catalog, cart, wishlist teeno ek hi shop dikhate hain.
const KEY = "aq.shoppingShopId";
const listeners = new Set();

const read = () => {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
};
const subscribe = (cb) => {
  listeners.add(cb);
  window.addEventListener("storage", cb); // doosre tab mein badla
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
};

export function useShoppingShop() {
  const { user } = useAuth();
  const shops = useShoppingShops();
  const stored = useSyncExternalStore(subscribe, read, () => null);
  const list = shops.data || [];
  const find = (id) => (id == null ? undefined : list.find((s) => String(s.id) === String(id)));
  // chuni hui -> apni shop -> site ki shop (NEXT_PUBLIC_SHOP_ID, guest ke liye) -> pehli
  const shop = find(stored) || find(user?.shopId) || find(process.env.NEXT_PUBLIC_SHOP_ID) || list[0] || null;

  const setShopId = useCallback((id) => {
    try {
      window.localStorage.setItem(KEY, String(id));
    } catch {
      // private mode: sirf is page ke liye
    }
    listeners.forEach((l) => l());
  }, []);

  return { shopId: shop?.id ?? null, shop, shops: list, setShopId, isPending: shops.isPending, error: shops.error, refetch: shops.refetch };
}
