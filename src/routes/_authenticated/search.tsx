import { createFileRoute } from "@tanstack/react-router";
import { fallback, zodValidator } from "@tanstack/zod-adapter";
import { z } from "zod";
import { PageShell, input } from "@/components/site/PageShell";
import { ProductGrid } from "@/components/site/ProductTile";
import { searchProducts } from "@/lib/catalog";
import { simpleMeta } from "@/lib/pages";

export const Route = createFileRoute("/_authenticated/search")({
  validateSearch: zodValidator(z.object({ q: fallback(z.string(), "").default("") })),
  head: () => simpleMeta("Search", "Search the NEXUS catalog."),
  component: SearchPage,
});

function SearchPage() {
  const { q } = Route.useSearch();
  const navigate = Route.useNavigate();
  const items = searchProducts(q);
  return (
    <PageShell eyebrow="Search" title={q ? `Results for “${q}”` : "All products"} intro={`${items.length} results`}>
      <label className="mb-8 block max-w-md">
        <span className="sr-only">Search products</span>
        <input autoFocus className={input} placeholder="Search products..." value={q} onChange={(e) => navigate({ to: ".", search: { q: e.target.value }, replace: true })} />
      </label>
      <ProductGrid items={items} empty="No products match your search." />
    </PageShell>
  );
}
