import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell, btn, card } from "@/components/site/PageShell";
import { simpleMeta } from "@/lib/pages";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/_authenticated/account/orders/")({
  head: () => simpleMeta("Order history", "Your past NEXUS orders."),
  component: () => {
    const orders = useStore((s) => s.orders);
    return (
      <PageShell eyebrow="Account" title="Order history">
        {!orders.length ? <Link to="/shop" className={btn}>No orders yet — start shopping</Link> : (
          <ul className="space-y-3">{orders.map((o) => (
            <li key={o.id}><Link to="/account/orders/$id" params={{ id: o.id }} className={`${card} flex justify-between hover:ring-ink`}><span className="font-semibold text-ink">{o.id}</span><span className="text-sm text-muted-foreground">{new Date(o.createdAt).toLocaleDateString()} · ${o.total} · {o.status}</span></Link></li>
          ))}</ul>
        )}
      </PageShell>
    );
  },
});
