import { createFileRoute, Link } from "@tanstack/react-router";
import { fallback, zodValidator } from "@tanstack/zod-adapter";
import { useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";
import { PageShell, input } from "@/components/site/PageShell";
import { ProductCard } from "@/components/commerce/ProductCard";
import { FilterSidebar, PriceChecks, SortSelect } from "@/components/commerce/CatalogFilters";
import { SearchBox } from "@/components/commerce/SearchBox";
import { categoryNav } from "@/lib/catalog";
import { applyFilters, defaultFilters, type CatalogFilterState } from "@/lib/catalogFilters";
import { simpleMeta } from "@/lib/pages";
import { popularSearches, searchCatalog } from "@/lib/search";
import { setSearchContext } from "@/lib/searchContext";
import { registerFilterTarget } from "@/lib/filterSuggest";

export const Route = createFileRoute("/_authenticated/search")({
  validateSearch: zodValidator(z.object({ q: fallback(z.string(), "").default("") })),
  head: () => simpleMeta("Search", "Search the NEXUS catalog."),
  component: SearchPage,
});

function SearchPage() {
  const { q } = Route.useSearch();
  useEffect(() => { setSearchContext(q); }, [q]); // the query is the criteria comparisons are judged against
  const navigate = Route.useNavigate();
  const [filters, setFilters] = useState<CatalogFilterState>(defaultFilters);
  const items = useMemo(() => applyFilters(searchCatalog(q), filters, true), [q, filters]);
  const filtersRef = useRef(filters);
  filtersRef.current = filters;
  useEffect(() => { registerFilterTarget({ get: () => filtersRef.current, set: setFilters }); return () => registerFilterTarget(null); }, []);
  return (
    <PageShell eyebrow="Search" title={q ? `Results for “${q}”` : "All products"}>
      <p className="-mt-6 mb-6 text-ink-muted" aria-live="polite">{items.length} {items.length === 1 ? "result" : "results"}</p>
      <div className="mb-8 max-w-md">
        <SearchBox value={q} autoFocus onValueChange={(next) => void navigate({ to: ".", search: { q: next }, replace: true })} inputClassName={`${input} pl-10`} />
      </div>
      <div className="flex flex-col gap-10 lg:flex-row">
        <FilterSidebar value={filters} onChange={setFilters} />
        <div className="flex-1">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <details className="lg:hidden"><summary className="cursor-pointer text-sm font-semibold text-ink">Filters</summary><div className="mt-3"><PriceChecks value={filters} onChange={setFilters} /></div></details>
            <SortSelect value={filters} onChange={setFilters} />
          </div>
          {items.length ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {items.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
            </div>
          ) : (
            <div className="rounded-2xl bg-surface-elevated p-10 ring-1 ring-border">
              <p className="font-semibold text-ink">No products match “{q}”.</p>
              <p className="mt-2 text-sm text-muted-foreground">Check the spelling, try fewer words, or browse a category.</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {categoryNav.map((c) => <Link key={c.slug} to="/category/$slug" params={{ slug: c.slug }} className="rounded-full bg-muted px-4 py-2 text-xs font-semibold text-ink">{c.label}</Link>)}
              </div>
              <p className="mt-6 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Popular searches</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {popularSearches.map((s) => <Link key={s} to="/search" search={{ q: s }} className="rounded-full border border-border px-4 py-2 text-xs text-ink">{s}</Link>)}
              </div>
            </div>
          )}
        </div>
      </div>
    </PageShell>
  );
}
