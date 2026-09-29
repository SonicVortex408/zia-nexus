import { useSyncExternalStore } from "react";
import { trackUI } from "@/zia/lib/uiEvents.js";

/** Tiny browser-persisted store for cart, wishlist, and demo orders. */
export interface CartLine { id: string; qty: number }
export interface Order { id: string; createdAt: string; lines: CartLine[]; total: number; shipping: Record<string, string>; status: string }
interface State { cart: CartLine[]; wishlist: string[]; orders: Order[] }

const KEY = "nexus.store.v2";
const empty: State = { cart: [], wishlist: [], orders: [] };
let state: State = empty;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try { state = { ...empty, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { state = empty; }
}
function set(next: State) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full */ }
  listeners.forEach((l) => l());
}

export function useStore<T>(select: (s: State) => T): T {
  return useSyncExternalStore(
    (l) => { load(); listeners.add(l); l(); return () => listeners.delete(l); },
    () => { load(); return select(state); },
    () => select(empty),
  );
}

export const store = {
  add(id: string, qty = 1) {
    load();
    trackUI("add_to_cart", { productId: id, cardId: id, qty });
    const existing = state.cart.find((l) => l.id === id);
    set({ ...state, cart: existing ? state.cart.map((l) => (l.id === id ? { ...l, qty: l.qty + qty } : l)) : [...state.cart, { id, qty }] });
  },
  setQty(id: string, qty: number) {
    load();
    set({ ...state, cart: qty <= 0 ? state.cart.filter((l) => l.id !== id) : state.cart.map((l) => (l.id === id ? { ...l, qty } : l)) });
  },
  toggleWish(id: string) {
    load();
    if (!state.wishlist.includes(id)) trackUI("wishlist_add", { productId: id, cardId: id });
    set({ ...state, wishlist: state.wishlist.includes(id) ? state.wishlist.filter((w) => w !== id) : [...state.wishlist, id] });
  },
  placeOrder(total: number, shipping: Record<string, string>) {
    load();
    const order: Order = { id: `NX-${Date.now().toString(36).toUpperCase()}`, createdAt: new Date().toISOString(), lines: state.cart, total, shipping, status: "Processing" };
    set({ ...state, cart: [], orders: [order, ...state.orders] });
    return order;
  },
};

export const cartCount = (s: State) => s.cart.reduce((n, l) => n + l.qty, 0);
