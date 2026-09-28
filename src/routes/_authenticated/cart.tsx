import { createFileRoute, Link } from "@tanstack/react-router";
import { Minus, Plus, Trash2 } from "lucide-react";
import { PageShell, btn, btnOutline, card } from "@/components/site/PageShell";
import { getProduct } from "@/lib/catalog";
import { simpleMeta } from "@/lib/pages";
import { store, useStore } from "@/lib/store";

export const Route = createFileRoute("/_authenticated/cart")({
  head: () => simpleMeta("Your cart", "Review items in your NEXUS cart."),
  component: CartPage,
});

export function useCartTotals() {
  const cart = useStore((s) => s.cart);
  const lines = cart.map((l) => ({ ...l, product: getProduct(l.id)! })).filter((l) => l.product);
  const subtotal = lines.reduce((n, l) => n + l.product.price * l.qty, 0);
  const shipping = subtotal === 0 || subtotal >= 75 ? 0 : 6;
  return { lines, subtotal, shipping, total: subtotal + shipping };
}

function CartPage() {
  const { lines, subtotal, shipping, total } = useCartTotals();
  if (!lines.length) return (
    <PageShell title="Your cart" intro="Your cart is empty."><Link to="/shop" className={btn}>Continue shopping</Link></PageShell>
  );
  return (
    <PageShell title="Your cart" intro={`${lines.length} item types`}>
      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <ul className="space-y-4">
          {lines.map(({ product, qty }) => (
            <li key={product.id} className={`${card} flex items-center gap-4`}>
              <img src={product.image} alt="" className="h-20 w-20 rounded-xl object-cover" width={80} height={80} />
              <div className="flex-1">
                <Link to="/product/$id" params={{ id: String(product.id) }} className="font-semibold text-ink hover:underline">{product.name}</Link>
                <p className="text-sm text-muted-foreground">${product.price}</p>
              </div>
              <div className="flex items-center gap-1">
                <button aria-label={`Decrease ${product.name}`} className="grid h-10 w-10 place-items-center rounded-full ring-1 ring-border" onClick={() => store.setQty(product.id, qty - 1)}><Minus className="h-4 w-4" /></button>
                <span className="w-8 text-center text-sm font-semibold" aria-live="polite">{qty}</span>
                <button aria-label={`Increase ${product.name}`} className="grid h-10 w-10 place-items-center rounded-full ring-1 ring-border" onClick={() => store.setQty(product.id, qty + 1)}><Plus className="h-4 w-4" /></button>
                <button aria-label={`Remove ${product.name}`} className="ml-2 grid h-10 w-10 place-items-center rounded-full text-destructive" onClick={() => store.setQty(product.id, 0)}><Trash2 className="h-4 w-4" /></button>
              </div>
            </li>
          ))}
        </ul>
        <aside className={`${card} h-fit space-y-3`}>
          <div className="flex justify-between text-sm"><span>Subtotal</span><span>${subtotal}</span></div>
          <div className="flex justify-between text-sm"><span>Shipping</span><span>{shipping ? `$${shipping}` : "Free"}</span></div>
          <div className="flex justify-between border-t border-border pt-3 font-semibold"><span>Total</span><span>${total}</span></div>
          <Link to="/checkout" className={`${btn} w-full`}>Checkout</Link>
          <Link to="/shop" className={`${btnOutline} w-full`}>Keep shopping</Link>
        </aside>
      </div>
    </PageShell>
  );
}
