import { ProductCard } from "@/components/commerce/ProductCard";
import type { Product } from "@/lib/catalog";

export function ProductGrid({ items, empty = "No products found." }: { items: Product[]; empty?: string }) {
  if (!items.length) return <p className="rounded-2xl bg-surface-elevated p-10 text-center text-muted-foreground ring-1 ring-border">{empty}</p>;
  return <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">{items.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}</div>;
}
