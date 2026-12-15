"use client";

import { useSyncExternalStore } from "react";

// Guest (bina login) ki cart: is browser mein (localStorage), shop-wise { [shopId]: [{ variantId, quantity }] }.
// Daam / stock / band ki jaanch backend preview karta hai (POST /cart/guest/preview). Login ke baad account mein
// jud jaati hai (GuestCartSync) aur yahan se saaf.
const KEY = "aq.guestCart";
const MAX_QUANTITY = 1000;
const listeners = new Set();
const EMPTY = {};
let cache = { raw: null, value: EMPTY };

const readAll = () => {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw === cache.raw) return cache.value; // useSyncExternalStore ko wahi object (bina wajah re-render nahi)
    const parsed = raw ? JSON.parse(raw) : {};
    cache = { raw, value: parsed && typeof parsed === "object" ? parsed : EMPTY };
    return cache.value;
  } catch {
    return EMPTY;
  }
};

const writeAll = (next) => {
  try {
    const clean = Object.fromEntries(Object.entries(next).filter(([, items]) => items?.length));
    if (Object.keys(clean).length) window.localStorage.setItem(KEY, JSON.stringify(clean));
    else window.localStorage.removeItem(KEY);
  } catch {
    // private mode: cart sirf is page tak
  }
  listeners.forEach((l) => l());
};

const subscribe = (cb) => {
  listeners.add(cb);
  window.addEventListener("storage", cb); // doosre tab mein badli
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
};

const NO_ITEMS = [];
/** Ek shop ki guest lines (render mein) */
export const useGuestItems = (shopId) => {
  const all = useSyncExternalStore(subscribe, readAll, () => EMPTY);
  return (shopId != null && all[String(shopId)]) || NO_ITEMS;
};

/** Saari shops ki guest cart (login ke baad jodne ke liye) */
export const useGuestCartAll = () => useSyncExternalStore(subscribe, readAll, () => EMPTY);

const clampQty = (q) => Math.max(0, Math.min(MAX_QUANTITY, Math.round(Number(q) || 0)));
const shopOfVariant = (all, variantId) => Object.keys(all).find((s) => all[s].some((i) => i.variantId === variantId));

export const guestCart = {
  add: ({ shopId, variantId, quantity = 1 }) => {
    const all = { ...readAll() };
    const key = String(shopId);
    const items = [...(all[key] || [])];
    const at = items.findIndex((i) => i.variantId === variantId);
    if (at >= 0) items[at] = { variantId, quantity: clampQty(items[at].quantity + quantity) };
    else items.push({ variantId, quantity: clampQty(quantity) });
    all[key] = items;
    writeAll(all);
  },
  /** Guest line ka id = variantId */
  update: ({ id, quantity }) => {
    const all = { ...readAll() };
    const key = shopOfVariant(all, id);
    if (!key) return;
    all[key] = all[key].map((i) => (i.variantId === id ? { variantId: id, quantity: clampQty(quantity) } : i)).filter((i) => i.quantity > 0);
    writeAll(all);
  },
  remove: ({ id }) => {
    const all = { ...readAll() };
    const key = shopOfVariant(all, id);
    if (!key) return;
    all[key] = all[key].filter((i) => i.variantId !== id);
    writeAll(all);
  },
  clear: ({ shopId } = {}) => {
    if (shopId == null) return writeAll({});
    const all = { ...readAll() };
    delete all[String(shopId)];
    writeAll(all);
  },
};
