import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Heart, Star } from "lucide-react";
import { toast } from "sonner";
import { PageShell, btn, btnOutline, card } from "@/components/site/PageShell";
import { ProductGrid } from "@/components/site/ProductTile";
import { getProduct, products } from "@/lib/catalog";
import { simpleMeta } from "@/lib/pages";
import { store, useStore } from "@/lib/store";

export const Route = createFileRoute("/_authenticated/product/$id")({
  loader: ({ params }) => {
    const product = getProduct(params.id);
    if (!product) throw notFound();
    return { name: product.name, description: product.description };
  },
  head: ({ loaderData }) => simpleMeta(loaderData?.name ?? "Product", loaderData?.description ?? "Product details at NEXUS."),
  component: ProductPage,
});

const reviews = [
  { name: "Aarav", rating: 5, text: "Build quality is outstanding. Exactly as described." },
  { name: "Mei", rating: 4, text: "Great value, shipping was quick." },
];

function ProductPage() {
  const { id } = Route.useParams();
  const product = getProduct(id)!;
  const wished = useStore((s) => s.wishlist.includes(product.id));
  const related = products.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4);
  return (
    <PageShell eyebrow={product.category} title={product.name} intro={product.variant}>
      <div className="grid gap-10 lg:grid-cols-2" data-aoi-type="product-detail" data-aoi-id={product.id}>
        <div className="aspect-square overflow-hidden rounded-2xl bg-muted ring-1 ring-border">
          <img src={product.image} alt={product.name} className="h-full w-full object-cover" width={800} height={800} />
        </div>
        <div>
          <p className="font-display text-3xl font-bold text-ink">${product.price}</p>
          <p className="mt-2 flex items-center gap-1 text-sm"><Star className="h-4 w-4 fill-rating text-rating" />{product.rating} <span className="text-muted-foreground">({product.reviews} reviews) · {product.stock}</span></p>
          <p className="mt-6 leading-7 text-ink-muted">{product.description}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button className={btn} onClick={() => { store.add(product.id); toast.success(`${product.name} added to cart`); }}>Add to cart</button>
            <button className={btnOutline} aria-pressed={wished} onClick={() => store.toggleWish(product.id)}>
              <Heart className={`h-4 w-4 ${wished ? "fill-brand text-brand" : ""}`} />{wished ? "Saved" : "Save to wishlist"}
            </button>
            <Link to="/cart" className={btnOutline}>View cart</Link>
          </div>
          <dl className={`${card} mt-8 grid grid-cols-2 gap-4`}>
            {product.specs.map(([k, v]) => (<div key={k}><dt className="text-xs uppercase tracking-widest text-muted-foreground">{k}</dt><dd className="mt-1 text-sm font-medium text-ink">{v}</dd></div>))}
          </dl>
        </div>
      </div>
      <section className="mt-14">
        <h2 className="font-display text-2xl font-semibold text-ink">Reviews</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {reviews.map((r) => (<article key={r.name} className={card}><p className="text-sm font-semibold text-ink">{r.name} · {"★".repeat(r.rating)}</p><p className="mt-2 text-sm text-ink-muted">{r.text}</p></article>))}
        </div>
      </section>
      {related.length > 0 && (<section className="mt-14"><h2 className="mb-4 font-display text-2xl font-semibold text-ink">Related items</h2><ProductGrid items={related} /></section>)}
    </PageShell>
  );
}
