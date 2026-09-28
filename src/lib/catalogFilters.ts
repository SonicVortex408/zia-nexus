import type { Product } from "@/data/catalog.types";
import { categoryLabels } from "./catalog";

export interface CatalogFilterState { category: string; priceFilters: string[]; rating: number; sort: string }
export const defaultFilters: CatalogFilterState = { category: "All Products", priceFilters: [], rating: 0, sort: "Featured" };
export const sortOptions = ["Featured", "Newest", "Price: Low to High", "Price: High to Low", "Top Rated"];

const inRange = (price: number, range: string) => {
  if (range === "Under $50") return price < 50;
  if (range === "$50 — $150") return price >= 50 && price <= 150;
  if (range === "$150 — $300") return price > 150 && price <= 300;
  return price > 300;
};

/** Filters + sorts. Pass keepOrder when items already arrive ranked (search) and sort is "Featured". */
export function applyFilters(items: Product[], f: CatalogFilterState, keepOrder = false): Product[] {
  const filtered = items.filter((p) =>
    (f.category === "All Products" || (f.category === "New Arrivals" ? p.isNewArrival : categoryLabels[p.category] === f.category)) &&
    (f.priceFilters.length === 0 || f.priceFilters.some((r) => inRange(p.price, r))) &&
    p.rating >= f.rating,
  );
  if (keepOrder && f.sort === "Featured") return filtered;
  return [...filtered].sort((a, b) => {
    if (f.sort === "Price: Low to High") return a.price - b.price;
    if (f.sort === "Price: High to Low") return b.price - a.price;
    if (f.sort === "Top Rated") return b.rating - a.rating;
    if (f.sort === "Newest") return b.createdOrder - a.createdOrder;
    return a.createdOrder - b.createdOrder;
  });
}
