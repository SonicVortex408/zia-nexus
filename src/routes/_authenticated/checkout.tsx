import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { trackUI } from "@/zia/lib/uiEvents.js";
import { PageShell, btn, btnOutline, card, input } from "@/components/site/PageShell";
import { useCartTotals } from "@/lib/useCartTotals";
import { simpleMeta } from "@/lib/pages";
import { store } from "@/lib/store";

export const Route = createFileRoute("/_authenticated/checkout")({
  head: () => simpleMeta("Checkout", "Complete your NEXUS order."),
  component: Checkout,
});

const steps = ["Shipping", "Payment", "Review"] as const;

function Checkout() {
  const navigate = useNavigate();
  const { lines, total } = useCartTotals();
  const [step, setStep] = useState(0);
  useEffect(() => { trackUI("checkout_step", { step }); }, [step]);
  const [ship, setShip] = useState({ name: "", address: "", city: "", zip: "" });
  if (!lines.length) return <PageShell title="Checkout" intro="Your cart is empty."><Link to="/shop" className={btn}>Go to shop</Link></PageShell>;
  const shipValid = Object.values(ship).every((v) => v.trim());
  return (
    <PageShell title="Checkout" intro="Demo checkout — no payment is taken.">
      <ol className="mb-8 flex gap-2" aria-label="Checkout steps">
        {steps.map((s, i) => (<li key={s} aria-current={i === step ? "step" : undefined} className={`rounded-full px-4 py-2 text-xs font-semibold ${i === step ? "bg-ink text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{i + 1}. {s}</li>))}
      </ol>
      <div className={`${card} max-w-xl space-y-4`}>
        {step === 0 && (Object.keys(ship) as (keyof typeof ship)[]).map((k) => (
          <label key={k} className="block text-sm font-medium capitalize text-ink">{k}<input className={`${input} mt-1`} value={ship[k]} onChange={(e) => setShip({ ...ship, [k]: e.target.value })} required /></label>
        ))}
        {step === 1 && <p className="text-sm text-ink-muted">Payment is simulated for this research prototype. A test card will be used.</p>}
        {step === 2 && (<div className="text-sm text-ink-muted"><p>Ship to {ship.name}, {ship.address}, {ship.city} {ship.zip}</p><p className="mt-2 font-semibold text-ink">Total: ${total}</p></div>)}
        <div className="flex gap-3 pt-2">
          {step > 0 && <button className={btnOutline} onClick={() => setStep(step - 1)}>Back</button>}
          {step < 2 ? (
            <button className={btn} disabled={step === 0 && !shipValid} onClick={() => setStep(step + 1)}>Continue</button>
          ) : (
            <button className={btn} onClick={() => { const o = store.placeOrder(total, ship); navigate({ to: "/order-confirmation", search: { id: o.id } }); }}>Place order</button>
          )}
        </div>
      </div>
    </PageShell>
  );
}
