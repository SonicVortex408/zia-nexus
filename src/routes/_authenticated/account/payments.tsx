import { createFileRoute } from "@tanstack/react-router";
import { PageShell, card } from "@/components/site/PageShell";
import { simpleMeta } from "@/lib/pages";

export const Route = createFileRoute("/_authenticated/account/payments")({
  head: () => simpleMeta("Payment methods", "Manage payment methods for NEXUS."),
  component: () => (
    <PageShell eyebrow="Account" title="Payment methods" intro="Payments are simulated in this prototype.">
      <div className={`${card} max-w-sm`}><p className="font-semibold text-ink">Test card •••• 4242</p><p className="text-sm text-muted-foreground">Demo only — no real charges.</p></div>
    </PageShell>
  ),
});
