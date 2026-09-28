import { createFileRoute } from "@tanstack/react-router";
import { PageShell, card } from "@/components/site/PageShell";
import { simpleMeta } from "@/lib/pages";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/_authenticated/account/addresses")({
  head: () => simpleMeta("Saved addresses", "Addresses used for your NEXUS orders."),
  component: () => {
    const addrs = useStore((s) => s.orders.map((o) => o.shipping));
    return (
      <PageShell eyebrow="Account" title="Saved addresses" intro="Addresses are saved from your checkouts.">
        {!addrs.length ? <p className="text-muted-foreground">No saved addresses yet.</p> : <div className="grid gap-4 md:grid-cols-2">{addrs.map((a, i) => <div key={i} className={card}><p className="font-semibold text-ink">{a.name}</p><p className="text-sm text-ink-muted">{a.address}, {a.city} {a.zip}</p></div>)}</div>}
      </PageShell>
    );
  },
});
