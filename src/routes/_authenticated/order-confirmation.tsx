import { createFileRoute, Link } from "@tanstack/react-router";
import { fallback, zodValidator } from "@tanstack/zod-adapter";
import { z } from "zod";
import { PageShell, btn, btnOutline } from "@/components/site/PageShell";
import { simpleMeta } from "@/lib/pages";

export const Route = createFileRoute("/_authenticated/order-confirmation")({
  validateSearch: zodValidator(z.object({ id: fallback(z.string(), "").default("") })),
  head: () => simpleMeta("Order confirmed", "Your NEXUS order has been placed."),
  component: () => {
    const { id } = Route.useSearch();
    return (
      <PageShell eyebrow="Thank you" title="Order confirmed" intro={id ? `Order ${id} is being processed.` : "Your order is being processed."}>
        <div className="flex flex-wrap gap-3">
          {id && <Link to="/account/orders/$id" params={{ id }} className={btn}>View order</Link>}
          <Link to="/shop" className={btnOutline}>Continue shopping</Link>
        </div>
      </PageShell>
    );
  },
});
