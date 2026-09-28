import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { PageShell, btn, btnOutline, card } from "@/components/site/PageShell";
import { getResearchSummary, getResearcherAccess } from "@/lib/admin.functions";
import { simpleMeta } from "@/lib/pages";
import { filterForExport } from "@/lib/telemetry";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => simpleMeta("Researcher dashboard", "Sessions, corpus export, and A/B balance."),
  component: Admin,
});

function Admin() {
  const access = useServerFn(getResearcherAccess);
  const { data, isLoading } = useQuery({ queryKey: ["researcher-access"], queryFn: () => access() });
  if (isLoading) return <PageShell eyebrow="Researcher" title="Checking access…"><p className="text-muted-foreground">One moment.</p></PageShell>;
  if (!data?.isResearcher) {
    return (
      <PageShell eyebrow="Researcher" title="Access denied" intro="This area is only for researchers. If you think you should have access, ask the study lead to grant you the researcher role.">
        <Link to="/shop" className={btn}>Back to shop</Link>
      </PageShell>
    );
  }
  return <Dashboard />;
}

function Dashboard() {
  const summaryFn = useServerFn(getResearchSummary);
  const { data } = useQuery({ queryKey: ["research-summary"], queryFn: () => summaryFn() });
  const [includeDemo, setIncludeDemo] = useState(false);
  const exportLocal = () => {
    const raw = JSON.parse(localStorage.getItem("nexus.telemetry.v1") ?? "[]") as { demo?: boolean }[];
    const events = filterForExport(Array.isArray(raw) ? raw : [], includeDemo);
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), includeDemo, summary: data ?? null, events }, null, 2)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "nexus-corpus.json"; a.click(); URL.revokeObjectURL(a.href);
  };
  return (
    <PageShell eyebrow="Researcher" title="Dashboard" intro="Placeholder dashboard. Access is checked on the server.">
      <div className="grid gap-4 md:grid-cols-3">
        <div className={card}><h2 className="font-semibold text-ink">Participants</h2><p className="mt-2 text-3xl font-bold text-ink">{data?.participants ?? "—"}</p><p className="text-sm text-muted-foreground">{data?.calibrated ?? 0} calibrated</p></div>
        <div className={card}><h2 className="font-semibold text-ink">A/B group balance</h2><p className="mt-2 text-sm text-ink-muted">Adaptive {data?.adaptive ?? 0} · Baseline {data?.baseline ?? 0}</p></div>
        <div className={card}>
          <h2 className="font-semibold text-ink">Corpus export (JSON)</h2>
          <p className="mt-2 text-sm text-muted-foreground">Exports recordings stored in this browser. Demo sessions are excluded unless you include them; every event is labelled with demo true/false.</p>
          <label className="mt-3 flex items-center gap-2 text-sm text-ink"><input type="checkbox" checked={includeDemo} onChange={(e) => setIncludeDemo(e.target.checked)} />Include demo sessions</label>
          <button className={`${btnOutline} mt-3`} onClick={exportLocal}>Download export</button>
        </div>
      </div>
    </PageShell>
  );
}
