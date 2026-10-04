import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { PageShell, btn, btnOutline, card } from "@/components/site/PageShell";
import { getResearchSummary, getResearcherAccess } from "@/lib/admin.functions";
import { simpleMeta } from "@/lib/pages";
import { exportCorpus } from "@/zia/lib/runtime.js";
import { toNDJSON, summarize, labelGateDecisions } from "@/zia/lib/corpus.js";
import { analyzeStudy, comparisonsToCSV, gateRowsToCSV, mergeEvents, parseNDJSON, participantsToCSV } from "@/zia/lib/analysis.js";
import { ensureZiaStore, downloadText } from "@/lib/ziaData";
import { nextParticipantId, resetParticipantsOnThisMachine, studyTaskCriteria } from "@/lib/study";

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
  const [includeResearcher, setIncludeResearcher] = useState(false);
  const [summary, setSummary] = useState<ReturnType<typeof summarize> | null>(null);
  const exportLocal = () => {
    ensureZiaStore();
    const corpus = exportCorpus({ includeDemo });
    const events = corpus?.events ?? [];
    setSummary(summarize(events));
    downloadText(toNDJSON(events), `nexus-corpus${includeDemo ? "-with-demo" : ""}.ndjson`);
  };
  return (
    <PageShell eyebrow="Researcher" title="Dashboard" intro="Placeholder dashboard. Access is checked on the server.">
      <div className="grid gap-4 md:grid-cols-3">
        <div className={card}><h2 className="font-semibold text-ink">Participants</h2><p className="mt-2 text-3xl font-bold text-ink">{data?.participants ?? "—"}</p><p className="text-sm text-muted-foreground">{data?.calibrated ?? 0} calibrated</p></div>
        <div className={card}><h2 className="font-semibold text-ink">A/B group balance</h2><p className="mt-2 text-sm text-ink-muted">Adaptive {data?.adaptive ?? 0} · Baseline {data?.baseline ?? 0}</p></div>
        <div className={card}>
          <h2 className="font-semibold text-ink">Export this browser's corpus</h2>
          <p className="mt-2 text-sm text-muted-foreground">Exports recordings stored in this browser. Demo sessions are excluded unless you include them; every event is labelled with demo true/false.</p>
          <label className="mt-3 flex items-center gap-2 text-sm text-ink"><input type="checkbox" checked={includeDemo} onChange={(e) => setIncludeDemo(e.target.checked)} />Include demo sessions</label>
          <label className="mt-1 flex items-center gap-2 text-sm text-ink"><input type="checkbox" checked={includeResearcher} onChange={(e) => setIncludeResearcher(e.target.checked)} />Include researcher test sessions in the analysis</label>
          <p className="mt-1 text-xs text-muted-foreground">Exports include researcher sessions; every event is labelled with demo and role.</p>
          <button className={`${btnOutline} mt-3`} onClick={exportLocal}>Export this browser's corpus (NDJSON)</button>
          {summary && (
            <dl className="mt-3 grid grid-cols-2 gap-1 text-xs text-ink-muted">
              <dt>Reveals</dt><dd className="text-ink">{summary.reveals}</dd>
              <dt>False-trigger rate</dt><dd className="text-ink">{(summary.falseTriggerRate * 100).toFixed(1)}%</dd>
              <dt>Static-arm would reveal</dt><dd className="text-ink">{summary.wouldHaveRevealed}</dd>
              <dt>Gate reasons</dt><dd className="text-ink">{Object.entries(summary.gateReasons).map(([k, v]) => `${k}: ${v}`).join(", ") || "—"}</dd>
            </dl>
          )}
        </div>
      </div>
      <ResetParticipants />
      <ArmComparison includeDemo={includeDemo} includeResearcher={includeResearcher} />
    </PageShell>
  );
}

/** Start numbering again at P-001 on this lab machine (participants' study state lives in each browser). */
function ResetParticipants() {
  const [next, setNext] = useState(() => nextParticipantId());
  const [wipe, setWipe] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const reset = () => {
    if (!window.confirm(`Reset participants on this machine?\n\nNumbering restarts at P-001 and the current participant and group are cleared.${wipe ? "\n\nAll recordings in this browser will also be DELETED. Export them first." : "\n\nRecordings already in this browser are kept."}`)) return;
    resetParticipantsOnThisMachine({ recordings: wipe });
    setNext(nextParticipantId());
    setDone(wipe ? "Reset done. Numbering restarts at P-001; recordings deleted." : "Reset done. Numbering restarts at P-001; recordings kept.");
  };
  return (
    <section className={`${card} mt-4`} aria-labelledby="reset-participants">
      <h2 id="reset-participants" className="font-semibold text-ink">Reset participants</h2>
      <p className="mt-2 text-sm text-muted-foreground">Next number on this machine: <strong className="text-ink">{next}</strong>. Resetting restarts numbering at P-001 and clears the current participant, their group and study progress in this browser. Do it on each lab machine. Account roles are reset in Supabase with <code>supabase/reset-participants.sql</code>.</p>
      <label className="mt-3 flex items-center gap-2 text-sm text-ink"><input type="checkbox" checked={wipe} onChange={(e) => setWipe(e.target.checked)} />Also delete all recordings in this browser</label>
      <button className={`${btnOutline} mt-3`} onClick={reset}>Reset participants on this machine</button>
      {done && <p className="mt-2 text-sm text-success" aria-live="polite">{done}</p>}
    </section>
  );
}

type Report = ReturnType<typeof analyzeStudy>;
type Comparison = Report["comparisons"][number];
const fmt = (v: number | null | undefined, d = 2) => (v == null || !Number.isFinite(v) ? "—" : v.toFixed(d));
const fmtP = (p: number | null | undefined) => (p == null ? "—" : p < 0.001 ? "<.001" : p.toFixed(3));

/** Adaptive vs static: task time, success, errors and SUS, from this browser and/or imported NDJSON exports. */
function ArmComparison({ includeDemo, includeResearcher }: { includeDemo: boolean; includeResearcher: boolean }) {
  const [imported, setImported] = useState<{ name: string; events: object[] }[]>([]);
  const [useLocal, setUseLocal] = useState(true);
  const [report, setReport] = useState<Report | null>(null);
  const [events, setEvents] = useState<object[]>([]);
  const taskIds = Object.keys(studyTaskCriteria);

  const addFiles = async (files: FileList | null) => {
    if (!files) return;
    const next = await Promise.all([...files].map(async (f) => ({ name: f.name, events: parseNDJSON(await f.text()) })));
    setImported((cur) => [...cur, ...next]);
  };
  const run = () => {
    let local: object[] = [];
    if (useLocal) { ensureZiaStore(); local = exportCorpus({ includeDemo })?.events ?? []; }
    const all = mergeEvents(local, ...imported.map((f) => f.events));
    setEvents(all);
    setReport(analyzeStudy(all, { tasks: studyTaskCriteria, includeDemo, includeResearcher }));
  };
  const stamp = () => new Date().toISOString().slice(0, 10);
  const rowLabel = (c: Comparison) =>
    c.kind === "rate"
      ? [`${fmt((c.adaptive.rate ?? NaN) * 100, 0)}% (${c.adaptive.successes}/${c.adaptive.n})`, `${fmt((c.static.rate ?? NaN) * 100, 0)}% (${c.static.successes}/${c.static.n})`, "Fisher", fmtP(c.fisher?.p), "—"]
      : [`${fmt(c.adaptive.mean)} ± ${fmt(c.adaptive.sd)} (n=${c.adaptive.n})`, `${fmt(c.static.mean)} ± ${fmt(c.static.sd)} (n=${c.static.n})`, `U=${fmt(c.mannWhitney?.U, 1)}`, `${fmtP(c.mannWhitney?.p)} / ${fmtP(c.welch?.p)}`, fmt(c.cohensD)];

  return (
    <section className={`${card} mt-4`} aria-labelledby="arm-comparison">
      <h2 id="arm-comparison" className="font-semibold text-ink">Adaptive vs static comparison</h2>
      <p className="mt-2 text-sm text-muted-foreground">Task completion time, success, errors and SUS per arm. Each lab browser keeps its own recordings: add the NDJSON exports from every machine, then analyse. Duplicate events are merged.</p>
      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-ink">
        <label className="flex items-center gap-2"><input type="checkbox" checked={useLocal} onChange={(e) => setUseLocal(e.target.checked)} />Include this browser's corpus</label>
        <label className={btnOutline}>Add NDJSON files<input type="file" accept=".ndjson,.jsonl,application/x-ndjson" multiple className="sr-only" onChange={(e) => { void addFiles(e.target.files); e.target.value = ""; }} /></label>
        <button className={btn} onClick={run}>Analyse</button>
      </div>
      {imported.length > 0 && <p className="mt-2 text-xs text-muted-foreground">Imported: {imported.map((f) => `${f.name} (${f.events.length})`).join(", ")} · <button className="underline" onClick={() => setImported([])}>clear</button></p>}
      {report && (
        <div className="mt-4 space-y-4">
          <p className="text-sm text-ink-muted">{report.participants.length} participants · adaptive {report.arms.adaptive} · static {report.arms.static}{report.arms.optedOut ? ` · opted out of adaptive UI ${report.arms.optedOut}` : ""}{report.arms.unknown ? ` · unassigned ${report.arms.unknown}` : ""} · {events.length} events</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="text-muted-foreground"><tr><th className="py-1 pr-3">Metric</th><th className="pr-3">Adaptive</th><th className="pr-3">Static</th><th className="pr-3">Test</th><th className="pr-3">p (MW / Welch)</th><th>Cohen's d</th></tr></thead>
              <tbody className="text-ink">
                {report.comparisons.map((c) => <tr key={c.metric} className="border-t border-border">
                  <td className="py-1 pr-3 font-medium">{c.metric}</td>{rowLabel(c).map((v, i) => <td key={i} className="pr-3">{v}</td>)}
                </tr>)}
              </tbody>
            </table>
          </div>
          <dl className="grid grid-cols-2 gap-1 text-xs text-ink-muted md:grid-cols-4">
            <dt>Adaptive reveals</dt><dd className="text-ink">{report.adaptation.adaptive.reveals}</dd>
            <dt>False-trigger rate</dt><dd className="text-ink">{fmt(report.adaptation.adaptive.falseTriggerRate * 100, 1)}%</dd>
            <dt>Dismissals</dt><dd className="text-ink">{report.adaptation.adaptive.dismissals}</dd>
            <dt>Static would reveal</dt><dd className="text-ink">{report.adaptation.static.wouldHaveRevealed}</dd>
          </dl>
          <ul className="list-disc pl-5 text-xs text-muted-foreground">{report.notes.map((n) => <li key={n}>{n}</li>)}</ul>
          <div className="flex flex-wrap gap-3">
            <button className={btnOutline} onClick={() => downloadText(participantsToCSV(report, taskIds), `nexus-participants-${stamp()}.csv`, "text/csv")}>Participants (CSV)</button>
            <button className={btnOutline} onClick={() => downloadText(comparisonsToCSV(report), `nexus-comparison-${stamp()}.csv`, "text/csv")}>Comparison (CSV)</button>
            <button className={btnOutline} onClick={() => downloadText(JSON.stringify(report, null, 2), `nexus-report-${stamp()}.json`, "application/json")}>Full report (JSON)</button>
            <button className={btnOutline} onClick={() => downloadText(gateRowsToCSV(labelGateDecisions(events)), `nexus-gate-labels-${stamp()}.csv`, "text/csv")}>Gate decisions for ML (CSV)</button>
          </div>
        </div>
      )}
    </section>
  );
}
