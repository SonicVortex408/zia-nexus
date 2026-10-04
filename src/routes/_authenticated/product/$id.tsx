import { useEffect, type ReactNode } from "react";
import { trackUI } from "@/zia/lib/uiEvents.js";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Award, Columns3, Heart, MessageSquare, Star, Tag } from "lucide-react";
import { toast } from "sonner";
import { PageShell, btn, btnOutline, card } from "@/components/site/PageShell";
import { ProductGrid } from "@/components/site/ProductTile";
import { catalog, getProduct, productImage, stockLabel } from "@/lib/catalog";
import { SAMPLE_DATA } from "@/data/catalog";
import { simpleMeta } from "@/lib/pages";
import { store, useStore } from "@/lib/store";
import { compare, insightsFor, similarProducts, useCompare } from "@/lib/insights";
import { CompareTable } from "@/components/commerce/CompareTable";

export const Route = createFileRoute("/_authenticated/product/$id")({
  loader: ({ params }) => {
    const product = getProduct(params.id);
    if (!product) throw notFound();
    return { name: product.name, description: product.shortDescription };
  },
  head: ({ loaderData }) => simpleMeta(loaderData?.name ?? "Product", loaderData?.description ?? "Product details at NEXUS."),
  component: ProductPage,
});

/** Invented sample reviews. */
const reviews = [
  { name: "Aarav", rating: 5, text: "Build quality is outstanding. Exactly as described." },
  { name: "Mei", rating: 4, text: "Great value, shipping was quick." },
];

function ProductPage() {
  const { id } = Route.useParams();
  const product = getProduct(id)!;
  useEffect(() => { trackUI("product_view", { productId: product.id, cardId: product.id }); }, [product.id]);
  const wished = useStore((s) => s.wishlist.includes(product.id));
  const related = catalog.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4);
  const stats = insightsFor(product);
  const alternatives = similarProducts(product, 2);
  const comparing = useCompare().includes(product.id);
  return (
    <PageShell eyebrow={product.category} title={product.name} intro={product.colorway}>
      <div className="grid gap-10 lg:grid-cols-2" data-aoi-type="product-detail" data-aoi-id={product.id}>
        <div className="aspect-square overflow-hidden rounded-2xl bg-muted ring-1 ring-border">
          <img src={productImage(product)} alt={product.name} className="h-full w-full object-cover" width={800} height={800} />
        </div>
        <div>
          <p className="font-display text-3xl font-bold text-ink">${product.price}</p>
          <p className="mt-2 flex items-center gap-1 text-sm"><Star className="h-4 w-4 fill-rating text-rating" />{product.rating} <span className="text-muted-foreground">({product.reviewCount} reviews) · {stockLabel(product)}</span>{SAMPLE_DATA && <SampleLabel />}</p>
          <p className="mt-6 leading-7 text-ink-muted">{product.shortDescription}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button className={btn} onClick={() => { store.add(product.id); toast.success(`${product.name} added to cart`); }}>Add to cart</button>
            <button className={btnOutline} aria-pressed={wished} onClick={() => store.toggleWish(product.id)}>
              <Heart className={`h-4 w-4 ${wished ? "fill-brand text-brand" : ""}`} />{wished ? "Saved" : "Save to wishlist"}
            </button>
            <Link to="/cart" className={btnOutline}>View cart</Link>
          </div>
          <dl className={`${card} mt-8 grid grid-cols-2 gap-4`}>
            {Object.entries(product.specs).map(([k, v]) => (<div key={k}><dt className="text-xs uppercase tracking-widest text-muted-foreground">{k}</dt><dd className="mt-1 text-sm font-medium text-ink">{v}</dd></div>))}
          </dl>
        </div>
      </div>
      <section className="mt-14" aria-labelledby="how-it-compares">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="how-it-compares" className="font-display text-2xl font-semibold text-ink">How it compares</h2>
          <button className={btnOutline} aria-pressed={comparing} onClick={() => compare.toggle(product.id, "product_page")}>
            <Columns3 className="h-4 w-4" />{comparing ? "In your compare list" : "Add to compare"}
          </button>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile icon={<Star className="h-4 w-4 fill-rating text-rating" />} label={`Rating rank in ${stats.categoryLabel}`} value={`#${stats.ratingRank} of ${stats.peers}`} note={`${product.rating} vs ${stats.avgRating} category average`} />
          <StatTile icon={<Tag className="h-4 w-4" />} label="Price vs category" value={stats.pricePct <= 0 ? `${-stats.pricePct}% below` : `${stats.pricePct}% above`} note={`Category average $${stats.avgPrice}`} />
          <StatTile icon={<MessageSquare className="h-4 w-4" />} label="Reviews" value={String(product.reviewCount)} note={stats.mostReviewed ? `Most reviewed in ${stats.categoryLabel}` : "Sample reviews (study data)"} />
          <StatTile icon={<Award className="h-4 w-4" />} label="Value score" value={`${stats.value}/100`} note={stats.bestValueInCategory ? "Best value in its category" : "Rating per dollar vs category"} bar={stats.value} />
        </div>
        {alternatives.length > 0 && (
          <div className={`${card} mt-6`}>
            <p className="mb-3 text-sm text-ink-muted">Compared with the closest alternatives in {stats.categoryLabel}:</p>
            <CompareTable products={[product, ...alternatives]} highlightId={product.id} />
          </div>
        )}
      </section>
      <section className="mt-14">
        <h2 className="flex items-center gap-3 font-display text-2xl font-semibold text-ink">Reviews <SampleLabel /></h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {reviews.map((r) => (<article key={r.name} className={card}><p className="text-sm font-semibold text-ink">{r.name} · {"★".repeat(r.rating)}</p><p className="mt-2 text-sm text-ink-muted">{r.text}</p></article>))}
        </div>
      </section>
      {related.length > 0 && (<section className="mt-14"><h2 className="mb-4 font-display text-2xl font-semibold text-ink">Related items</h2><ProductGrid items={related} /></section>)}
    </PageShell>
  );
}

function StatTile({ icon, label, value, note, bar }: { icon: ReactNode; label: string; value: string; note: string; bar?: number }) {
  return (
    <div className={card}>
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{icon}{label}</p>
      <p className="mt-2 font-display text-2xl font-bold text-ink">{value}</p>
      {bar != null && <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-ink" style={{ width: `${bar}%` }} /></span>}
      <p className="mt-1 text-xs text-ink-muted">{note}</p>
    </div>
  );
}

function SampleLabel() {
  return <span className="ml-2 rounded-md bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Sample data</span>;
}
