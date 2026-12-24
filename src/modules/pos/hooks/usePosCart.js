"use client";

import { useSyncExternalStore } from "react";

// Counter ki cart: is browser mein yaad (page refresh / galti se band ho to bill na jaye), har shop + staff ki alag.
// Yahan sirf "kya aur kitna"; daam aur batch ka faisla backend (quote).
//   requestId: is bill ki pehchaan. Bill banne tak wahi rehta hai -> dobara click / net jaane par dobara bill nahi.
//   pendingOrderId: online payment ka intezaar (refresh ke baad bhi wahi bill dikhe)
// Do tab khule hon to "storage" event se dono mein ek hi cart rehti hai.

const EMPTY = { items: [], discount: "", requestId: null, pendingOrderId: null };
const MAX_QUANTITY = 9999;
const stores = new Map();

const newRequestId = () => (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `pos-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`);

export const keyOf = (line) => `${line.variantId}:${line.batchId ?? ""}`;

const parse = (text) => {
  try {
    const saved = JSON.parse(text);
    return saved && Array.isArray(saved.items) ? { ...EMPTY, ...saved } : EMPTY;
  } catch {
    return EMPTY;
  }
};

const createStore = (storageKey) => {
  let state = EMPTY;
  try {
    state = parse(localStorage.getItem(storageKey));
  } catch {
    // storage band (private mode): cart sirf is page tak
  }
  const listeners = new Set();
  const emit = () => listeners.forEach((l) => l());
  const set = (next) => {
    state = next;
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // jagah nahi / band: koi baat nahi
    }
    emit();
  };
  window.addEventListener("storage", (e) => {
    if (e.key !== storageKey) return;
    state = parse(e.newValue);
    emit();
  });

  const update = (items) => set({ ...state, items, requestId: items.length ? state.requestId || newRequestId() : null, ...(items.length ? {} : { discount: "" }) });

  return {
    subscribe: (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    get: () => state,
    /**
     * Product jodo (scan / chhoona). Pehle se ho to ginti +1.
     * Lautata hai { ok, quantity } ya { ok: false, available } (is pack ka itna hi maal hai).
     */
    add: (product) => {
      const inCart = state.items.filter((i) => i.variantId === product.variantId);
      const total = inCart.reduce((s, i) => s + i.quantity, 0);
      if (!product.allowNegative && total + 1 > product.available) return { ok: false, available: product.available };
      // Batch chuni hui line hi ho to usi par; warna "apne aap" wali line par
      const target = inCart.find((i) => !i.batchId) || (inCart.length === 1 ? inCart[0] : null);
      const targetBatch = target?.batchId ? product.batches.find((b) => b.id === target.batchId) : null;
      const fits = target && (!target.batchId || (targetBatch && targetBatch.quantity >= target.quantity + 1));
      const snapshot = { name: product.name, pack: product.pack, sku: product.sku, image: product.image, available: product.available, allowNegative: product.allowNegative, batches: product.batches.filter((b) => !b.expired) };
      const items = state.items.map((i) => (i.variantId === product.variantId ? { ...i, ...snapshot, quantity: fits && i === target ? Math.min(MAX_QUANTITY, i.quantity + 1) : i.quantity } : i));
      update(fits ? items : [...items, { variantId: product.variantId, batchId: null, quantity: 1, ...snapshot }]);
      return { ok: true, quantity: total + 1 };
    },
    setQuantity: (key, quantity) => {
      const q = Math.min(MAX_QUANTITY, Math.max(0, Math.floor(Number(quantity) || 0)));
      update(q === 0 ? state.items.filter((i) => keyOf(i) !== key) : state.items.map((i) => (keyOf(i) === key ? { ...i, quantity: q } : i)));
    },
    /** Batch badlo; us batch ki line pehle se ho to dono jud jaati hain */
    setBatch: (key, batchId) => {
      const line = state.items.find((i) => keyOf(i) === key);
      if (!line) return;
      const nextKey = keyOf({ ...line, batchId });
      const clash = nextKey !== key && state.items.find((i) => keyOf(i) === nextKey);
      update(
        clash
          ? state.items.filter((i) => i !== line).map((i) => (i === clash ? { ...i, quantity: i.quantity + line.quantity } : i))
          : state.items.map((i) => (i === line ? { ...i, batchId } : i)),
      );
    },
    setDiscount: (discount) => set({ ...state, discount }),
    startOnline: (orderId) => set({ ...EMPTY, pendingOrderId: orderId }),
    clear: () => set(EMPTY),
  };
};

const noop = () => () => {};
const emptySnapshot = () => EMPTY;

/** { cart, store }: store.add(...) turant badalta hai (tez scan mein bhi ginti sahi) */
export function usePosCart(owner) {
  const storageKey = `aq-pos-cart:${owner}`;
  let store = null;
  if (typeof window !== "undefined") {
    if (!stores.has(storageKey)) stores.set(storageKey, createStore(storageKey));
    store = stores.get(storageKey);
  }
  const cart = useSyncExternalStore(store?.subscribe || noop, store?.get || emptySnapshot, emptySnapshot);
  return { cart, store };
}
