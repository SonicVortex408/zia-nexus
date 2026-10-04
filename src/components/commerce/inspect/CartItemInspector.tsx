import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import gsap from "gsap";
import { Box, Pause, Play, RotateCcw, RotateCw, Star, TrendingDown, TrendingUp, Undo2, X } from "lucide-react";
import { productImage, stockLabel, type Product } from "@/lib/catalog";
import { insightsFor } from "@/lib/insights";
import { priceHistory } from "@/lib/priceHistory";
import { PriceHistoryChart } from "./PriceHistoryChart";
import type { Product3DHandle } from "./Product3D";

const Product3D = lazy(() => import("./Product3D").then((m) => ({ default: m.Product3D })));

function hasWebGL() {
  try { const c = document.createElement("canvas"); return Boolean(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; }
}

/**
 * The cart line, morphed open: inspectable 3D figure (three.js), every spec plus catalog-derived context, and the
 * 6-month price line. framer-motion carries the thumbnail into the 3D stage (shared layoutId); GSAP staggers the
 * spec rows in and draws the price line; the model itself rises and scales in inside the canvas.
 */
export function CartItemInspector({ product, onClose }: { product: Product; onClose: (reason: string) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const model = useRef<Product3DHandle>(null);
  const [webgl] = useState(hasWebGL);
  const [spinning, setSpinning] = useState(true);
  const ins = insightsFor(product);
  const h = useMemo(() => priceHistory(product), [product]);

  useLayoutEffect(() => {
    if (!root.current) return;
    const ctx = gsap.context(() => {
      gsap.from("[data-inspect-row]", { opacity: 0, y: 10, duration: 0.45, stagger: 0.045, delay: 0.2, ease: "power2.out" });
      const n = { v: Math.round(product.price * 0.6) };
      const el = root.current!.querySelector("[data-inspect-price]");
      gsap.to(n, { v: product.price, duration: 0.8, delay: 0.15, ease: "power3.out", onUpdate: () => { if (el) el.textContent = `$${Math.round(n.v)}`; } });
    }, root);
    return () => ctx.revert();
  }, [product.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose("escape"); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const verdict = h.atLow
    ? { icon: TrendingDown, text: `At its 6-month low ($${h.low})`, tone: "text-success" }
    : h.vsAvgPct < 0
      ? { icon: TrendingDown, text: `${-h.vsAvgPct}% below its 6-month average ($${h.avg})`, tone: "text-success" }
      : h.vsAvgPct > 0
        ? { icon: TrendingUp, text: `${h.vsAvgPct}% above its 6-month average ($${h.avg}); it was $${h.low} at its lowest`, tone: "text-ink-muted" }
        : { icon: TrendingDown, text: `About its 6-month average ($${h.avg})`, tone: "text-ink-muted" };

  const rows: [string, string][] = [
    ...Object.entries(product.specs),
    ["Colorway", product.colorway],
    ["Rating", `${product.rating}★ from ${product.reviewCount} reviews (#${ins.ratingRank} of ${ins.peers} in ${ins.categoryLabel})`],
    ["vs. category", `${ins.pricePct <= 0 ? `${-ins.pricePct}% below` : `${ins.pricePct}% above`} the ${ins.categoryLabel.toLowerCase()} average ($${ins.avgPrice})`],
    ["Value score", `${ins.value}/100 rating per dollar${ins.bestValueInCategory ? " · best in category" : ""}`],
    ["Availability", stockLabel(product)],
    ["Returns", "30 days, full refund"],
  ];

  return (
    <div ref={root} data-gaze-ignore className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div>
        <motion.div
          layoutId={`cart-thumb-${product.id}`}
          transition={{ type: "spring", stiffness: 260, damping: 30 }}
          className="relative h-72 overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_50%_35%,var(--surface-elevated),var(--muted))] ring-1 ring-border"
        >
          {webgl ? (
            <Suspense fallback={<img src={productImage(product)} alt="" className="h-full w-full object-cover" />}>
              <motion.div className="h-full w-full cursor-grab active:cursor-grabbing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, delay: 0.25 }}>
                <Product3D ref={model} product={product} onInteract={() => setSpinning(false)} />
              </motion.div>
            </Suspense>
          ) : (
            <img src={productImage(product)} alt={product.name} className="h-full w-full object-cover" />
          )}
          <span className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-surface-elevated/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-ink-muted ring-1 ring-border"><Box aria-hidden className="h-3 w-3" />3D</span>
        </motion.div>
        {webgl && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <IconBtn label="Turn left" onClick={() => { model.current?.rotate(-Math.PI / 4); setSpinning(false); }}><RotateCcw className="h-3.5 w-3.5" /></IconBtn>
            <IconBtn label="Turn right" onClick={() => { model.current?.rotate(Math.PI / 4); setSpinning(false); }}><RotateCw className="h-3.5 w-3.5" /></IconBtn>
            <IconBtn label={spinning ? "Stop turning" : "Turn automatically"} onClick={() => setSpinning(model.current?.toggleSpin() ?? false)}>{spinning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}</IconBtn>
            <IconBtn label="Reset view" onClick={() => { model.current?.reset(); setSpinning(true); }}><Undo2 className="h-3.5 w-3.5" /></IconBtn>
            <span className="ml-1 text-[11px] text-muted-foreground">Drag to turn · scroll to zoom</span>
          </div>
        )}
      </div>

      <div className="min-w-0">
        <div className="flex items-start justify-between gap-3">
          <div data-inspect-row>
            <p className="text-lg font-semibold leading-tight text-ink">{product.name}</p>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-muted"><Star aria-hidden className="h-3.5 w-3.5 fill-rating text-rating" />{product.rating} · {product.reviewCount} reviews · {product.colorway}</p>
          </div>
          <button type="button" aria-label="Close inspector" onClick={() => onClose("user_dismiss")} className="-mr-1 grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-muted ring-1 ring-border hover:bg-muted"><X className="h-4 w-4" /></button>
        </div>
        <div data-inspect-row className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span data-inspect-price className="text-2xl font-semibold tabular-nums text-ink">${product.price}</span>
          <span className={`inline-flex items-center gap-1 text-xs font-semibold ${verdict.tone}`}><verdict.icon aria-hidden className="h-3.5 w-3.5" />{verdict.text}</span>
        </div>

        <dl className="mt-4 divide-y divide-border rounded-xl ring-1 ring-border">
          {rows.map(([k, v]) => (
            <div key={k} data-inspect-row className="grid grid-cols-[7.5rem_1fr] gap-3 px-3 py-2 text-xs">
              <dt className="font-semibold uppercase tracking-wider text-muted-foreground">{k}</dt>
              <dd className="text-ink">{v}</dd>
            </div>
          ))}
        </dl>

        <div data-inspect-row className="mt-4"><PriceHistoryChart h={h} name={product.name} /></div>
        <p data-inspect-row className="mt-2 text-[10px] leading-snug text-muted-foreground">Price history is simulated study sample data (same for every participant). The 3D figure is an illustrative model of this product type in its colorway.</p>
      </div>
    </div>
  );
}

const IconBtn = ({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) => (
  <button type="button" aria-label={label} title={label} onClick={onClick} className="grid h-8 w-8 place-items-center rounded-full text-ink ring-1 ring-border hover:bg-muted">{children}</button>
);
