import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { PageShell, btn, card, input } from "@/components/site/PageShell";
import { simpleMeta } from "@/lib/pages";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/track-order")({
  head: () => simpleMeta("Track your order", "Check the status of a NEXUS order."),
  component: Track,
});

function Track() {
  const [id, setId] = useState("");
  const [query, setQuery] = useState<string | null>(null);
  const order = useStore((s) => s.orders.find((o) => o.id === query?.trim().toUpperCase()));
  return (
    <PageShell eyebrow="Support" title="Track your order">
      <form className={`${card} flex max-w-xl gap-3`} onSubmit={(e) => { e.preventDefault(); setQuery(id); }}>
        <label className="flex-1"><span className="sr-only">Order number</span><input className={input} placeholder="Order number, e.g. NX-…" value={id} onChange={(e) => setId(e.target.value)} /></label>
        <button className={btn}>Track</button>
      </form>
      {query !== null && <p className="mt-6" aria-live="polite">{order ? <>Order {order.id}: <strong>{order.status}</strong> — <Link to="/account/orders/$id" params={{ id: order.id }} className="underline">details</Link></> : "No order found with that number."}</p>}
    </PageShell>
  );
}
