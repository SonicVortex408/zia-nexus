import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { LayoutGroup, motion } from "motion/react";
import { trackUI } from "@/zia/lib/uiEvents.js";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Box, Lock, Minus, Plus, RotateCcw, ShieldCheck, Star, Trash2, Truck, X } from "lucide-react";
import { PageShell, btn, btnOutline, card } from "@/components/site/PageShell";
import { simpleMeta } from "@/lib/pages";
import { store } from "@/lib/store";
import { productImage, stockLabel } from "@/lib/catalog";
import { useHesitationAssist } from "@/zia/hooks/useAssist.js";
import { choiceReason } from "@/lib/decisions";
import { useCartTotals } from "@/lib/useCartTotals";
import { useDemoFlag, useStudyMode } from "@/components/seams/StudyMode";
import { useCartGazeInspect } from "@/components/commerce/inspect/useCartGazeInspect";

// charts + 3D load on demand; prefetched when the cart opens so the morph never waits on the network
const loadInspector = () => import("@/components/commerce/inspect/CartItemInspector");
const CartItemInspector = lazy(() => loadInspector().then((m) => ({ default: m.CartItemInspector })));

export const Route = createFileRoute("/_authenticated/cart")({
  head: () => simpleMeta("Your cart", "Review items in your NEXUS cart."),
  component: CartPage,
});

function CartPage() {
  useEffect(() => { trackUI("cart_open"); void loadInspector(); }, []);
  const { lines, subtotal, shipping, total } = useCartTotals();
  const [reassure, dismissReassure] = useHesitationAssist({ enabled: lines.length > 0, scope: "cart" }) as [boolean, () => void];
  const adaptive = useStudyMode() === "adaptive";
  const [openId, setOpenId] = useState<string | null>(null);
  const open = useCallback((id: string, reason: string) => { trackUI("inspect_open", { aoiId: id, productId: id, reason }); setOpenId(id); }, []);
  const close = useCallback((reason: string) => setOpenId((cur) => { if (cur) trackUI("inspect_close", { aoiId: cur, productId: cur, reason }); return null; }), []);
  const charge = useCartGazeInspect({ enabled: lines.length > 0, adaptive, demo: useDemoFlag(), openId, onOpen: (id) => open(id, "gaze") });
  // item removed while open → close
  useEffect(() => { if (openId && !lines.some((l) => l.product.id === openId)) setOpenId(null); }, [lines, openId]);
  if (!lines.length) return (
    <PageShell title="Your cart" intro="Your cart is empty."><Link to="/shop" className={btn}>Continue shopping</Link></PageShell>
  );
  return (
    <PageShell title="Your cart" intro={`${lines.length} item types`}>
      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <LayoutGroup>
        <ul className="space-y-4">
          {lines.map(({ product, qty }) => openId === product.id ? (
            <motion.li key={product.id} layout transition={{ type: "spring", stiffness: 260, damping: 30 }} data-aoi-type="cart-item" data-aoi-id={product.id} data-inspect-state="open" className={`${card} shadow-lg ring-1 ring-ink/10`}>
              <Suspense fallback={<img src={productImage(product)} alt="" className="h-72 w-full rounded-2xl object-contain" />}><CartItemInspector product={product} onClose={close} /></Suspense>
            </motion.li>
          ) : (
            <motion.li key={product.id} layout transition={{ type: "spring", stiffness: 260, damping: 30 }} data-aoi-type="cart-item" data-aoi-id={product.id} className={`${card} flex items-center gap-4`}>
              <div className="relative h-20 w-20 shrink-0">
                <motion.img layoutId={`cart-thumb-${product.id}`} transition={{ type: "spring", stiffness: 260, damping: 30 }} src={productImage(product)} alt="" className="h-20 w-20 rounded-xl object-cover" width={80} height={80} />
                {charge?.id === product.id && <GazeCharge p={charge.p} />}
              </div>
              <div className="flex-1">
                <Link to="/product/$id" params={{ id: product.id }} className="font-semibold text-ink hover:underline">{product.name}</Link>
                <p className="text-sm text-muted-foreground">${product.price}</p>
                <ChoiceNote id={product.id} cartIds={lines.map((l) => l.product.id)} />
                <button type="button" onClick={() => open(product.id, "manual")} className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-ink-muted hover:text-ink hover:underline"><Box aria-hidden className="h-3.5 w-3.5" />Inspect in 3D · specs · price history</button>
              </div>
              <div className="flex items-center gap-1">
                <button aria-label={`Decrease ${product.name}`} className="grid h-10 w-10 place-items-center rounded-full ring-1 ring-border" onClick={() => store.setQty(product.id, qty - 1)}><Minus className="h-4 w-4" /></button>
                <span className="w-8 text-center text-sm font-semibold" aria-live="polite">{qty}</span>
                <button aria-label={`Increase ${product.name}`} className="grid h-10 w-10 place-items-center rounded-full ring-1 ring-border" onClick={() => store.setQty(product.id, qty + 1)}><Plus className="h-4 w-4" /></button>
                <button aria-label={`Remove ${product.name}`} className="ml-2 grid h-10 w-10 place-items-center rounded-full text-destructive" onClick={() => store.setQty(product.id, 0)}><Trash2 className="h-4 w-4" /></button>
              </div>
            </motion.li>
          ))}
        </ul>
        </LayoutGroup>
        <aside className={`${card} h-fit space-y-3`} data-aoi-type="cart-summary" data-aoi-id="cart-summary">
          <FreeShippingProgress subtotal={subtotal} />
          <div className="flex justify-between text-sm"><span>Subtotal</span><span>${subtotal}</span></div>
          <div className="flex justify-between text-sm"><span>Shipping</span><span>{shipping ? `$${shipping}` : "Free"}</span></div>
          <div className="flex justify-between border-t border-border pt-3 font-semibold"><span>Total</span><span>${total}</span></div>
          <Link to="/checkout" onClick={() => trackUI("checkout_start")} className={`${btn} w-full`} data-aoi-type="checkout-cta" data-aoi-id="checkout">Checkout</Link>
          <Link to="/shop" className={`${btnOutline} w-full`}>Keep shopping</Link>
          <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground"><Lock aria-hidden className="h-3 w-3" />Secure checkout · 30-day returns</p>
          {/* Below the buttons on purpose: appearing never moves the Checkout button */}
          {reassure && <Reassurance lines={lines} shipping={shipping} subtotal={subtotal} onClose={() => { trackUI("assist_dismiss", { aoiId: "cart-summary", reason: "reassure" }); dismissReassure(); }} />}
        </aside>
      </div>
    </PageShell>
  );
}

/** Gaze progress ring on the thumbnail: the line is about to open (look away to cancel). */
function GazeCharge({ p }: { p: number }) {
  const C = 2 * Math.PI * 44;
  return (
    <svg aria-hidden viewBox="0 0 100 100" className="pointer-events-none absolute -inset-1.5 h-[calc(100%+0.75rem)] w-[calc(100%+0.75rem)] -rotate-90">
      <circle cx="50" cy="50" r="44" fill="none" stroke="var(--border)" strokeWidth="3" />
      <circle cx="50" cy="50" r="44" fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - p)} style={{ transition: "stroke-dashoffset 100ms linear" }} />
    </svg>
  );
}

const FREE_SHIPPING_AT = 75; // same rule as useCartTotals and the Shipping & Returns page

function FreeShippingProgress({ subtotal }: { subtotal: number }) {
  const left = Math.max(0, FREE_SHIPPING_AT - subtotal);
  const pct = Math.min(100, Math.round((subtotal / FREE_SHIPPING_AT) * 100));
  return (
    <div className="rounded-xl bg-muted/60 p-3">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-ink"><Truck aria-hidden className="h-3.5 w-3.5" />{left > 0 ? `$${left} away from free shipping` : "You've unlocked free shipping"}</p>
      <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-border" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Progress to free shipping">
        <span className="block h-full rounded-full bg-ink transition-[width] duration-700" style={{ width: `${pct}%` }} />
      </span>
    </div>
  );
}

type Line = ReturnType<typeof useCartTotals>["lines"][number];

/** Hesitation reassurance: only facts from the catalog and the store policy — no countdowns, no invented scarcity. */
function Reassurance({ lines, shipping, subtotal, onClose }: { lines: Line[]; shipping: number; subtotal: number; onClose: () => void }) {
  const reviews = lines.reduce((n, l) => n + l.product.reviewCount, 0);
  const avgRating = lines.reduce((n, l) => n + l.product.rating, 0) / lines.length;
  const scarce = lines.filter((l) => l.product.stockStatus === "low_stock" || l.product.stockStatus === "limited");
  return (
    <div role="status" data-gaze-ignore className="fade-up rounded-xl bg-brand-subtle p-4 ring-1 ring-brand/20">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-semibold text-ink">Still deciding? Here's what you're getting</p>
        <button type="button" aria-label="Dismiss" onClick={onClose} className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-surface"><X className="h-3.5 w-3.5" /></button>
      </div>
      <ul className="mt-3 space-y-2 text-xs text-ink">
        <li className="flex gap-2"><Star aria-hidden className="h-3.5 w-3.5 shrink-0 fill-rating text-rating" />Your picks average {avgRating.toFixed(1)}★ across {reviews} reviews.</li>
        <li className="flex gap-2"><RotateCcw aria-hidden className="h-3.5 w-3.5 shrink-0" />Changed your mind later? Return unused items within 30 days for a full refund.</li>
        <li className="flex gap-2"><Truck aria-hidden className="h-3.5 w-3.5 shrink-0" />{shipping ? `Shipping is $${shipping}; add $${FREE_SHIPPING_AT - subtotal} more and it's free.` : "Shipping is free on this order."}</li>
        <li className="flex gap-2"><ShieldCheck aria-hidden className="h-3.5 w-3.5 shrink-0" />No account fees or hidden costs: the total above is what you pay.</li>
        {scarce.length > 0 && <li className="flex gap-2 text-ink-muted">Heads-up: {scarce.map((l) => `${l.product.name} (${stockLabel(l.product).toLowerCase()})`).join(", ")}.</li>}
      </ul>
    </div>
  );
}

/** Comparison memory: why this item won when the shopper compared it (their own decision path). */
function ChoiceNote({ id, cartIds }: { id: string; cartIds: string[] }) {
  const r = choiceReason(id, cartIds);
  if (!r || !r.points.length) return null;
  return <p className="mt-1 text-xs text-success">✓ Chosen over {r.over.name}: {r.points.join(" · ")}</p>;
}
