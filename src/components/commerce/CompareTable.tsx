import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Award, Star } from "lucide-react";
import { toast } from "sonner";
import { productImage, stockLabel, type Product } from "@/lib/catalog";
import { insightsFor, sharedSpecKeys, winners } from "@/lib/insights";
import { fitsSearch, useSearchContext } from "@/lib/searchContext";
import { store } from "@/lib/store";

const Win = ({ on, label }: { on: boolean; label: string }) =>
  on ? <span className="ml-1.5 inline-flex items-center rounded-full bg-success/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-success">{label}</span> : null;

/** Side-by-side comparison of 2–3 products; per-row winners are computed from catalog data only. */
export function CompareTable({ products, highlightId, onNavigate }: { products: Product[]; highlightId?: string; onNavigate?: () => void }) {
  const ctx = useSearchContext();
  if (!products.length) return null;
  const w = winners(products);
  const specs = sharedSpecKeys(products);
  // narrow label column so two products fit side by side on a phone; 3–4 scroll sideways with labels pinned
  const cols = `minmax(4.75rem,9rem) repeat(${products.length}, minmax(7rem,1fr))`;
  const Row = ({ label, children }: { label: string; children: ReactNode }) => (
    <div className="grid items-center gap-2 border-t border-border py-2.5 text-xs sm:gap-3 sm:text-sm" style={{ gridTemplateColumns: cols }}>
      <span className="sticky left-0 z-10 bg-background text-[10px] font-semibold uppercase tracking-wider text-muted-foreground sm:text-xs">{label}</span>
      {children}
    </div>
  );
  return (
    <div className="overflow-x-auto" data-gaze-ignore>
      <div style={{ minWidth: `${4.75 + products.length * 7.75}rem` }}>
        <div className="grid gap-3 pb-3" style={{ gridTemplateColumns: cols }}>
          <span />
          {products.map((p) => (
            <div key={p.id} className={`rounded-xl p-2 ${p.id === highlightId ? "bg-brand-subtle ring-1 ring-brand/30" : ""}`}>
              <img src={productImage(p)} alt="" className="aspect-square w-full max-w-28 rounded-lg bg-muted object-cover" width={112} height={112} />
              <Link to="/product/$id" params={{ id: p.id }} onClick={onNavigate} className="mt-2 block text-sm font-semibold leading-snug text-ink hover:underline">{p.name}</Link>
              {w.value === p.id && <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-ink px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary-foreground"><Award aria-hidden className="h-3 w-3" />Best value</span>}
            </div>
          ))}
        </div>
        {ctx && products.some((p) => fitsSearch(p, ctx)) && (
          <Row label={`Your search “${ctx.query}”`}>
            {products.map((p) => {
              const fit = fitsSearch(p, ctx)!;
              return (
                <span key={p.id} className="flex flex-col gap-0.5 text-xs">
                  {fit.checks.map((c) => <span key={c.label} className={c.ok ? "text-success" : "text-muted-foreground line-through"}>{c.ok ? "✓" : "✗"} {c.label}</span>)}
                </span>
              );
            })}
          </Row>
        )}
        <Row label="Price">{products.map((p) => <span key={p.id} className="font-semibold text-ink">${p.price}<Win on={w.price === p.id && products.length > 1} label="lowest" /></span>)}</Row>
        <Row label="Rating">{products.map((p) => <span key={p.id} className="inline-flex items-center gap-1 text-ink"><Star aria-hidden className="h-3.5 w-3.5 fill-rating text-rating" />{p.rating}<Win on={w.rating === p.id && products.length > 1} label="top" /></span>)}</Row>
        <Row label="Reviews">{products.map((p) => <span key={p.id} className="text-ink">{p.reviewCount}<Win on={w.reviews === p.id && products.length > 1} label="most" /></span>)}</Row>
        <Row label="vs. category">{products.map((p) => { const i = insightsFor(p); return <span key={p.id} className="text-ink-muted">{i.pricePct <= 0 ? `${-i.pricePct}% below` : `${i.pricePct}% above`} avg · #{i.ratingRank} of {i.peers} rated</span>; })}</Row>
        <Row label="Value score">{products.map((p) => { const v = insightsFor(p).value; return (
          <span key={p.id} className="flex items-center gap-2"><span className="h-1.5 w-full max-w-24 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-ink" style={{ width: `${v}%` }} /></span><span className="text-xs text-ink-muted">{v}</span></span>
        ); })}</Row>
        <Row label="Availability">{products.map((p) => <span key={p.id} className="text-ink-muted">{stockLabel(p)}</span>)}</Row>
        {specs.map((k) => <Row key={k} label={k}>{products.map((p) => <span key={p.id} className="text-ink">{p.specs[k]}</span>)}</Row>)}
        <div className="grid gap-3 border-t border-border pt-3" style={{ gridTemplateColumns: cols }}>
          <span />
          {products.map((p) => (
            <button key={p.id} type="button" onClick={() => { store.add(p.id); toast.success(`${p.name} added to cart`); }} className="inline-flex min-h-9 items-center justify-center rounded-full bg-ink px-3 text-xs font-semibold text-primary-foreground hover:bg-ink/85">
              Add to cart
            </button>
          ))}
        </div>
        <p className="mt-3 text-[11px] text-muted-foreground">Value score = rating per dollar within the category (0–100). All figures come from this store's catalog.</p>
      </div>
    </div>
  );
}
