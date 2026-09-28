import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell, btnOutline, card } from "@/components/site/PageShell";
import { getProduct } from "@/lib/catalog";
import { simpleMeta } from "@/lib/pages";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/_authenticated/account/orders/$id")({
  head: () => simpleMeta("Order detail", "Details and status for your NEXUS order."),
  component: () => {
    const { id } = Route.useParams();
    const order = useStore((s) => s.orders.find((o) => o.id === id));
    if (!order) return <PageShell title="Order not found"><Link to="/account/orders" className={btnOutline}>All orders</Link></PageShell>;
    return (
      <PageShell eyebrow={order.status} title={`Order ${order.id}`} intro={`Placed ${new Date(order.createdAt).toLocaleString()}`}>
        <ul className="space-y-3">{order.lines.map((l) => { const p = getProduct(l.id); return p && <li key={l.id} className={`${card} flex justify-between`}><span>{p.name} × {l.qty}</span><span>${p.price * l.qty}</span></li>; })}</ul>
        <p className="mt-6 font-semibold text-ink">Total ${order.total}</p>
        <Link to="/account/orders" className={`${btnOutline} mt-6`}>All orders</Link>
      </PageShell>
    );
  },
});
