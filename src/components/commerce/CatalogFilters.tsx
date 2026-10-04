import { trackUI } from "@/zia/lib/uiEvents.js";
import { Star } from "lucide-react";
import { categories, priceRanges } from "@/lib/catalog";
import { sortOptions, type CatalogFilterState } from "@/lib/catalogFilters";

type Props = { value: CatalogFilterState; onChange: (next: CatalogFilterState) => void };

const togglePrice = (v: CatalogFilterState, range: string) =>
  ({ ...v, priceFilters: v.priceFilters.includes(range) ? v.priceFilters.filter((r) => r !== range) : [...v.priceFilters, range] });

/** Desktop sidebar (shared by /shop and /search). */
export function FilterSidebar({ value, onChange }: Props) {
  return (
    <aside className="hidden lg:block w-60 shrink-0">
      <div className="sticky top-28 space-y-8">
        <div data-aoi-type="filter" data-aoi-id="category">
          <h3 className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Categories</h3>
          <nav className="flex flex-col gap-1">
            {categories.map((category) => (
              <button key={category} onClick={() => { trackUI("category_click", { category }); onChange({ ...value, category }); }} aria-pressed={value.category === category}
                className={`rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${value.category === category ? "bg-ink text-primary-foreground" : "text-ink-muted hover:bg-muted hover:text-ink"}`}>
                {category}
              </button>
            ))}
          </nav>
        </div>
        <div data-aoi-type="filter" data-aoi-id="price">
          <h3 className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Price Range</h3>
          <PriceChecks value={value} onChange={onChange} labelClass="hover:text-ink" />
        </div>
        <div data-aoi-type="filter" data-aoi-id="rating">
          <h3 className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Rating</h3>
          <div className="flex flex-col gap-3">
            {[4, 3, 2].map((rating) => (
              <label key={rating} className="flex cursor-pointer items-center gap-2 text-sm text-ink-muted hover:text-ink">
                <input type="radio" name="rating" checked={value.rating === rating} onChange={() => { trackUI("filter_change", { filter: "rating", value: rating }); onChange({ ...value, rating }); }} className="h-4 w-4 border-border text-brand focus:ring-brand/40" />
                <span className="flex items-center gap-1">
                  {Array.from({ length: 5 }).map((_, i) => <Star key={i} className={`h-3.5 w-3.5 ${i < rating ? "fill-rating text-rating" : "text-border"}`} />)}
                  <span className="ml-1">& Up</span>
                </span>
              </label>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}

export function PriceChecks({ value, onChange, labelClass = "" }: Props & { labelClass?: string }) {
  return (
    <div className="flex flex-col gap-3">
      {priceRanges.map((range) => (
        <label key={range} className={`flex cursor-pointer items-center gap-3 text-sm text-ink-muted ${labelClass}`}>
          <input type="checkbox" checked={value.priceFilters.includes(range)} onChange={() => { trackUI("filter_change", { filter: "price", value: range }); onChange(togglePrice(value, range)); }} className="h-4 w-4 rounded border-border text-brand focus:ring-brand/40" />
          {range}
        </label>
      ))}
    </div>
  );
}

export function SortSelect({ value, onChange }: Props) {
  return (
    <div className="flex items-center gap-2" data-aoi-type="filter" data-aoi-id="sort">
      <span className="text-sm text-muted-foreground">Sort by:</span>
      <select value={value.sort} onChange={(e) => { trackUI("sort_change", { sort: e.target.value }); onChange({ ...value, sort: e.target.value }); }} aria-label="Sort products" className="rounded-lg border border-border bg-surface-elevated px-3 py-2 text-sm font-medium text-ink focus:outline-none focus:ring-2 focus:ring-brand/40">
        {sortOptions.map((o) => <option key={o}>{o}</option>)}
      </select>
    </div>
  );
}
