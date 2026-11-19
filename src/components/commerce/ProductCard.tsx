import { Link } from "@tanstack/react-router";
import { Award, Check, Columns3, Eye, Star } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAdaptiveReason, useAdaptiveState, type AdaptiveReason } from "@/hooks/useAdaptiveState";
import { useCardMorph } from "@/zia/hooks/useCardMorph.js";
import { trackUI } from "@/zia/lib/uiEvents.js";
import { badgeClasses, badgeTone, primaryBadge, productImage, stockLabel, type Product } from "@/lib/catalog";
import { store } from "@/lib/store";
import { compare, insightsFor, useCompare } from "@/lib/insights";
import { useAssist } from "@/zia/hooks/useAssist.js";

/** The single product card used on shop, category, search, related items and wishlist. */
export function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const ref = useRef<HTMLElement>(null);
  const lastRect = useRef<DOMRect | null>(null);
  // LOGIC-SEAM: Decision gate — the card never owns adaptive state; it only reads useAdaptiveState().
  const adaptive = useAdaptiveState(product.id);
  const [manualOpen, setManualOpen] = useState(false); // user-initiated; identical in both study arms
  const expanded = adaptive === "expanded" || manualOpen;
  // Transparency: when the ENGINE opened the panel, say so ("because you looked here"); a struggle reveal also gets
  // the accessibility assist (larger text, 44px close target). Both live inside the overlay, so layout never shifts.
  const why = useAdaptiveReason(product.id) as AdaptiveReason | null;
  const gazeOpened = adaptive === "expanded" && !manualOpen && why?.source === "gaze";
  // LOGIC-SEAM: GSAP morphing — WIRED. src/zia/hooks/useCardMorph.js owns the panel animation.
  useCardMorph(ref, product.id, expanded);
  const closeDetails = () => { setManualOpen(false); trackUI("details_dismiss", { cardId: product.id }); };
  const detailsId = `product-details-${product.id}`;
  const stats = insightsFor(product);
  const comparing = useCompare().includes(product.id);
  // engine suggestion: this card is one of the cards the gaze is bouncing between (ring only — no layout change)
  const assist = useAssist() as { kind: string; ids: string[] } | null;
  const gazeCompared = assist?.kind === "compare" && assist.ids.includes(product.id);
  const badge = primaryBadge(product);

  useEffect(() => {
    if (!import.meta.env.DEV || !ref.current) return;
    const el = ref.current;
    if (el.dataset.aoiType !== "product-card" || !el.dataset.aoiId) console.warn("[AOI] product card missing data-aoi-type/data-aoi-id", product.id);
    if (!el.querySelector('[data-aoi-type="product-details"]')) console.warn("[AOI] product card missing product-details region", product.id);
  }, [product.id]);

  useLayoutEffect(() => {
    if (!import.meta.env.DEV || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const prev = lastRect.current;
    if (prev && (Math.abs(prev.width - r.width) > 0.5 || Math.abs(prev.height - r.height) > 0.5)) {
      console.warn("[AOI] card bounding box changed when details toggled", product.id, { before: prev, after: r });
    }
    lastRect.current = r;
  }, [expanded, product.id]);

  return (
    <article
      ref={ref}
      data-aoi-type="product-card"
      data-aoi-id={product.id}
      data-aoi-group={product.category}
      data-adaptive-state={adaptive}
      data-gaze-compared={gazeCompared ? "1" : undefined}
      className="group relative flex min-w-0 flex-col rounded-2xl bg-surface-elevated p-2 ring-1 ring-border card-lift fade-up focus-within:ring-2 focus-within:ring-brand sm:p-3"
      style={{ animationDelay: `${Math.min(index, 12) * 60}ms` }}
    >
      <div data-morph="media" className="relative mb-3 aspect-square overflow-hidden rounded-xl bg-muted sm:mb-4">
        <img data-morph="image" src={productImage(product)} alt={product.name} className="h-full w-full object-cover " loading="lazy" width={600} height={600} />
        {gazeCompared && (
          <span data-gaze-ignore className="absolute right-2 top-2 z-10 inline-flex items-center gap-1 rounded-full bg-ink px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-primary-foreground fade-up sm:right-3 sm:top-3">
            <Columns3 aria-hidden className="h-3 w-3" />Comparing
          </span>
        )}
        {badge && <span className={`absolute left-2 top-2 rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider sm:left-3 sm:top-3 sm:px-2 sm:py-1 sm:text-[10px] ${gazeCompared ? "max-sm:hidden" : ""} ${badgeClasses[badgeTone(product)]}`}>{badge}</span>}
        {/* Adaptive details: overlaid inside the fixed image box so expanding never shifts layout. */}
        <div
          id={detailsId}
          role="region"
          data-aoi-type="product-details"
          data-morph="panel"
          data-aoi-id={`${product.id}-details`}
          aria-label={`${product.name} details`}
          aria-hidden={!expanded}
          data-state={expanded ? "open" : "closed"}
          data-assist={gazeOpened && why?.intent === "struggle" ? "1" : undefined}
          className={`absolute inset-x-1.5 top-1.5 max-h-[calc(100%-0.75rem)] overflow-y-auto rounded-xl bg-surface-elevated/95 p-2 text-[11px] text-ink-muted ring-1 ring-border backdrop-blur no-scrollbar invisible opacity-0 sm:inset-x-3 sm:top-12 sm:max-h-none sm:overflow-visible sm:p-3 sm:text-xs ${expanded ? "" : "pointer-events-none"}`}
        >
          {gazeOpened && (
            <p className="mb-1.5 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-brand" title={`Opened after you looked at this product for ${(why.cumulativeMs / 1000).toFixed(1)}s. Close it and it stays closed.`}>
              <Eye aria-hidden className="h-3 w-3" />
              Shown because you looked here
            </p>
          )}
          <p data-morph="row" className="line-clamp-2">{product.shortDescription}</p>
          {/* Decision stats: computed from the catalog only (src/lib/insights.ts) */}
          <div data-morph="row" className="mt-2 flex flex-wrap gap-1">
            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-ink"><Star aria-hidden className="h-3 w-3 fill-rating text-rating" />#{stats.ratingRank} of {stats.peers} in {stats.categoryLabel}</span>
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${stats.pricePct <= 0 ? "bg-success/10 text-success" : "bg-muted text-ink"}`}>{stats.pricePct <= 0 ? `${-stats.pricePct}% below` : `${stats.pricePct}% above`} avg price</span>
            {stats.bestValueInCategory && <span className="inline-flex items-center gap-1 rounded-full bg-ink px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary-foreground"><Award aria-hidden className="h-3 w-3" />Best value</span>}
            {stats.mostReviewed && <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-ink">Most reviewed</span>}
          </div>
          <dl data-morph="row" className="mt-2 grid grid-cols-2 gap-1 max-sm:hidden">{Object.entries(product.specs).slice(0, 2).map(([k, v]) => <div key={k}><dt className="font-semibold text-ink">{k}</dt><dd>{v}</dd></div>)}</dl>
          <p data-morph="row" className="mt-1.5 text-[10px] text-muted-foreground max-sm:hidden">{product.reviewCount} reviews · 30-day returns</p>
          {expanded && (
            <div data-morph="row" className="mt-2 flex items-center justify-between gap-2">
              <button type="button" aria-pressed={comparing} onClick={() => compare.toggle(product.id, gazeOpened ? "gaze_panel" : "panel")} className={`inline-flex min-h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold ring-1 ${comparing ? "bg-ink text-primary-foreground ring-ink" : "text-ink ring-border hover:bg-muted"}`}>
                {comparing ? <Check aria-hidden className="h-3 w-3" /> : <Columns3 aria-hidden className="h-3 w-3" />}{comparing ? "In compare" : "Compare"}
              </button>
              <button data-assist-target onClick={closeDetails} className="text-[11px] font-semibold text-ink underline">Close</button>
            </div>
          )}
        </div>
        <Button
          onClick={() => { store.add(product.id); toast.success(`${product.name} added to cart`); }}
          aria-label={`Quick add ${product.name} to cart`}
          // only clickable while shown, and never over the open details panel (on phones a hidden button took the taps)
          className={`absolute bottom-3 left-3 right-3 h-10 translate-y-3 rounded-full bg-ink text-xs text-primary-foreground opacity-0 pointer-events-none transition-all duration-300 focus:pointer-events-auto focus:translate-y-0 focus:opacity-100 group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100 ${expanded ? "hidden" : "max-sm:hidden"}`}
        >
          Quick Add
        </Button>
      </div>

      <div className="flex flex-1 flex-col justify-between px-1">
        <div>
          <div className="flex flex-col gap-0.5 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
            <h3 data-aoi-part="title" className="font-display text-[13px] font-semibold leading-snug text-ink sm:text-[15px]">
              <Link to="/product/$id" params={{ id: product.id }} className="hover:underline focus:outline-none" aria-describedby={expanded ? detailsId : undefined}>{product.name}</Link>
            </h3>
            <span data-aoi-part="price" className="shrink-0 text-sm font-semibold text-ink">${product.price}</span>
          </div>
          <div className="mt-1 flex items-center justify-between gap-2">
            <p className="truncate text-xs text-muted-foreground">{product.colorway}</p>
            <button type="button" aria-expanded={expanded} aria-controls={detailsId} onClick={() => { if (expanded) closeDetails(); else { setManualOpen(true); trackUI("details_open", { cardId: product.id, source: "manual" }); } }} className="text-[11px] font-medium text-muted-foreground underline-offset-2 hover:text-ink hover:underline">Details</button>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between gap-1 border-t border-border pt-2 sm:mt-4 sm:pt-3">
          <div className="flex items-center gap-1">
            <Star className="h-3.5 w-3.5 fill-rating text-rating" />
            <span className="text-xs font-semibold text-ink">{product.rating}</span>
            <span className="text-xs text-muted-foreground">({product.reviewCount})</span>
          </div>
          <span className="truncate text-[9px] font-medium uppercase tracking-wider text-muted-foreground sm:text-[10px]">{stockLabel(product)}</span>
        </div>
      </div>
    </article>
  );
}
