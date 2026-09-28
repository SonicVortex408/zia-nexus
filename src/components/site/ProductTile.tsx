import { Link } from "@tanstack/react-router";
import { Star } from "lucide-react";
import type { Product } from "@/lib/catalog";

export function ProductTile({ product }: { product: Product }) {
  return (
    <Link to="/product/$id" params={{ id: String(product.id) }} data-aoi-type="product-card" data-aoi-id={product.id} className="group block rounded-2xl bg-surface-elevated p-3 ring-1 ring-border focus:outline-none focus-visible:ring-2 focus-visible:ring-brand">
      <div className="aspect-square overflow-hidden rounded-xl bg-muted">
        <img src={product.image} alt={product.name} loading="lazy" width={600} height={600} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
      </div>
      <div className="mt-3 flex items-start justify-between gap-3 px-1">
        <div>
          <h3 className="font-display text-[15px] font-semibold text-ink">{product.name}</h3>
          <p className="text-xs text-muted-foreground">{product.variant}</p>
        </div>
        <span className="text-sm font-semibold text-ink">${product.price}</span>
      </div>
      <div className="mt-2 flex items-center gap-1 px-1 text-xs"><Star className="h-3.5 w-3.5 fill-rating text-rating" /><span className="font-semibold text-ink">{product.rating}</span><span className="text-muted-foreground">({product.reviews})</span></div>
    </Link>
  );
}

export function ProductGrid({ items, empty = "No products found." }: { items: Product[]; empty?: string }) {
  if (!items.length) return <p className="rounded-2xl bg-surface-elevated p-10 text-center text-muted-foreground ring-1 ring-border">{empty}</p>;
  return <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">{items.map((p) => <ProductTile key={p.id} product={p} />)}</div>;
}
