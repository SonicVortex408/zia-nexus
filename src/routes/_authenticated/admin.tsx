import { createFileRoute } from "@tanstack/react-router";
import { PageShell, card } from "@/components/site/PageShell";
import { simpleMeta } from "@/lib/pages";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => simpleMeta("Researcher dashboard", "Sessions, corpus export, and A/B balance."),
  component: () => (
    <PageShell eyebrow="Researcher" title="Dashboard" intro="Placeholder — researcher access and data will be added with role checks on the server.">
      <div className="grid gap-4 md:grid-cols-3">
        {["Sessions", "Corpus export (JSON)", "A/B group balance"].map((t) => <div key={t} className={card}><h2 className="font-semibold text-ink">{t}</h2><p className="mt-2 text-sm text-muted-foreground">Coming soon.</p></div>)}
      </div>
    </PageShell>
  ),
});
