import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState, type ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Download, FileUp, RefreshCw, RotateCcw } from "lucide-react";
import { PageShell, btn, btnOutline, card } from "@/components/site/PageShell";
import { getResearchSummary, getResearcherAccess } from "@/lib/admin.functions";
import { simpleMeta } from "@/lib/pages";
import { exportCorpus } from "@/zia/lib/runtime.js";
import { toNDJSON, labelGateDecisions } from "@/zia/lib/corpus.js";
import { analyzeStudy, comparisonsToCSV, describe, gateRowsToCSV, mergeEvents, parseNDJSON, participantsToCSV } from "@/zia/lib/analysis.js";
import { ensureZiaStore, downloadText } from "@/lib/ziaData";
import { fetchAllUploads, syncNow } from "@/lib/studySync";
import { nextParticipantId, resetParticipantsOnThisMachine, studyTaskCriteria, studyTasks } from "@/lib/study";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => simpleMeta("Researcher dashboard", "Participants, task results, adaptation activity and exports."),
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

type Ev = Record<string, unknown> & { type?: string; demo?: boolean; role?: string; studyMode?: string; kind?: string; applied?: boolean };
type Report = ReturnType<typeof analyzeStudy>;
type Row = Report["participants"][number];
type Comparison = Report["comparisons"][number];

const fmt = (v: number | null | undefined, d = 1) => (v == null || !Number.isFinite(v) ? "—" : v.toFixed(d));
const fmtP = (p: number | null | undefined) => (p == null ? "—" : p < 0.001 ? "<.001" : p.toFixed(3));
const stamp = () => new Date().toISOString().slice(0, 10);
const ARMS = [
  { key: "adaptive", label: "Adaptive", color: "var(--viz-adaptive)" },
  { key: "static", label: "Static", color: "var(--viz-static)" },
] as const;
const ASSIST_LABELS: Record<string, string> = {
  compare: "Comparison", price_hint: "Price context", filter: "Filter tip", reorder: "Reordering", reading: "Larger text",
  inspect: "Cart 3D view", reassure: "Checkout reassurance", resume: "Recap",
};

function Dashboard() {
  const summaryFn = useServerFn(getResearchSummary);
  const { data: server } = useQuery({ queryKey: ["research-summary"], queryFn: () => summaryFn() });
  const [useCloud, setUseCloud] = useState(true);
  const [useLocal, setUseLocal] = useState(true);
  const [imported, setImported] = useState<{ name: string; events: Ev[] }[]>([]);
  const [includeDemo, setIncludeDemo] = useState(false);
  const [includeResearcher, setIncludeResearcher] = useState(false);
  const [version, setVersion] = useState(0); // refresh

  const local = useMemo<Ev[]>(() => {
    if (!useLocal) return [];
    ensureZiaStore();
    const ev = exportCorpus({ includeDemo: true })?.events;
    return Array.isArray(ev) ? ev : [];
  }, [useLocal, version]);
  // every participant from every lab machine (uploaded; RLS lets only researchers read it)
  const cloudQ = useQuery({
    queryKey: ["study-uploads", version],
    enabled: useCloud,
    queryFn: async () => { await syncNow(); return fetchAllUploads(); },
  });
  const cloud = useCloud ? (cloudQ.data?.events as Ev[] | undefined) ?? [] : [];
  const all = useMemo(() => mergeEvents(cloud, local, ...imported.map((f) => f.events)) as Ev[], [cloud, local, imported]);
  const scoped = useMemo(() => all.filter((e) => (includeDemo || !e.demo) && (includeResearcher || e.role !== "researcher")), [all, includeDemo, includeResearcher]);
  const report = useMemo(() => analyzeStudy(all, { tasks: studyTaskCriteria, includeDemo, includeResearcher }), [all, includeDemo, includeResearcher]);

  const addFiles = async (files: FileList | null) => {
    if (!files) return;
    const next = await Promise.all([...files].map(async (f) => ({ name: f.name, events: parseNDJSON(await f.text()) as Ev[] })));
    setImported((cur) => [...cur, ...next]);
  };
  const hidden = all.length - scoped.length;

  return (
    <PageShell eyebrow="Researcher" title="Study dashboard" intro="Every participant from every lab machine (uploaded to the study database), plus this browser and any files you add. Everything is computed here, in your browser.">
      {/* data sources + filters: one row above everything they affect */}
      <section className={`${card} flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-ink`} aria-label="Data and filters">
        <label className="flex items-center gap-2"><input type="checkbox" checked={useCloud} onChange={(e) => setUseCloud(e.target.checked)} />All machines <span className="text-muted-foreground">({!useCloud ? "off" : cloudQ.isFetching ? "loading…" : cloudQ.data?.error ? "unavailable" : `${cloudQ.data?.participants ?? 0} participants · ${cloud.length} events`})</span></label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={useLocal} onChange={(e) => setUseLocal(e.target.checked)} />This browser <span className="text-muted-foreground">({local.length} events)</span></label>
        <label className={`${btnOutline} min-h-9 cursor-pointer px-4 text-xs`}><FileUp aria-hidden className="h-3.5 w-3.5" />Add exports (.ndjson)<input type="file" accept=".ndjson,.jsonl,application/x-ndjson" multiple className="sr-only" onChange={(e) => { void addFiles(e.target.files); e.target.value = ""; }} /></label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={includeDemo} onChange={(e) => setIncludeDemo(e.target.checked)} />Include demo sessions</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={includeResearcher} onChange={(e) => setIncludeResearcher(e.target.checked)} />Include researcher test sessions</label>
        <button type="button" onClick={() => setVersion((v) => v + 1)} className="ml-auto inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink"><RefreshCw aria-hidden className="h-3.5 w-3.5" />Refresh</button>
        {useCloud && cloudQ.data?.error && (
          <p role="alert" className="w-full text-xs text-destructive">Could not read the study database: {cloudQ.data.error}. If the table is missing, run <code>supabase/study-uploads.sql</code> in the Supabase SQL Editor.</p>
        )}
        {(imported.length > 0 || hidden > 0) && (
          <p className="w-full text-xs text-muted-foreground">
            {imported.length > 0 && <>Added: {imported.map((f) => `${f.name} (${f.events.length})`).join(", ")} · <button className="underline" onClick={() => setImported([])}>clear</button>. </>}
            {hidden > 0 && <>{hidden} demo/researcher events hidden by the filters.</>}
          </p>
        )}
      </section>

      {report.participants.length === 0 ? (
        <section className={`${card} mt-4 text-sm text-ink-muted`}>
          <h2 className="font-semibold text-ink">No participant recordings yet</h2>
          <p className="mt-2">Recordings appear here a few seconds after a participant starts (consent → participant number → calibration → tasks → survey), from any lab machine. Sessions recorded before the upload consent (version 3) can be added as files with "Add exports". Your own test runs are hidden unless you include researcher sessions.</p>
        </section>
      ) : (
        <>
          <Tiles report={report} />
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <TaskChart report={report} metric="time" />
            <TaskChart report={report} metric="success" />
          </div>
          <AdaptationActivity events={scoped} report={report} />
          <ParticipantsTable rows={report.participants} />
          <Tests report={report} />
        </>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Exports all={all} includeDemo={includeDemo} report={report} />
        <LabMachine accounts={server?.accounts} />
      </div>
    </PageShell>
  );
}

// ── stat tiles ──────────────────────────────────────────────────────────────
const Dot = ({ color }: { color: string }) => <span aria-hidden className="inline-block h-2 w-2 shrink-0 rounded-full" style={{ background: color }} />;

function Tile({ label, children, foot }: { label: string; children: ReactNode; foot?: ReactNode }) {
  return (
    <div className={card}>
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
      <div className="mt-2">{children}</div>
      {foot && <p className="mt-2 text-xs text-muted-foreground">{foot}</p>}
    </div>
  );
}
function ArmPair({ a, s, unit = "" }: { a: string; s: string; unit?: string }) {
  return (
    <div className="space-y-1">
      {ARMS.map((arm, i) => (
        <p key={arm.key} className="flex items-baseline gap-2 text-ink">
          <Dot color={arm.color} /><span className="w-16 text-xs text-ink-muted">{arm.label}</span>
          <span className="text-xl font-semibold tabular-nums">{i ? s : a}</span>{unit && <span className="text-xs text-ink-muted">{unit}</span>}
        </p>
      ))}
    </div>
  );
}
function Tiles({ report }: { report: Report }) {
  const by = (arm: string) => report.participants.filter((r) => r.arm === arm);
  const A = by("adaptive"), S = by("static");
  const med = (rs: Row[], f: (r: Row) => number | null) => describe(rs.map(f).filter((v): v is number => v != null)).median;
  const mean = (rs: Row[], f: (r: Row) => number | null) => describe(rs.map(f).filter((v): v is number => v != null)).mean;
  const calib = describe(report.participants.map((r) => r.calibrationErrorPx).filter((v): v is number => v != null));
  const done = report.participants.reduce((n, r) => n + r.tasksCompleted, 0);
  return (
    <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Tile label="Participants" foot={[report.arms.optedOut ? `${report.arms.optedOut} turned adaptive UI off` : "", report.arms.unknown ? `${report.arms.unknown} without a group` : ""].filter(Boolean).join(" · ") || `${done} tasks completed`}>
        <p className="text-3xl font-semibold tabular-nums text-ink">{report.participants.length}</p>
        <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-ink-muted">{ARMS.map((a) => <span key={a.key} className="flex items-center gap-1.5"><Dot color={a.color} />{a.label} {by(a.key).length}</span>)}</p>
      </Tile>
      <Tile label="Median total task time"><ArmPair a={fmt(med(A, (r) => r.totalTimeSec))} s={fmt(med(S, (r) => r.totalTimeSec))} unit="s" /></Tile>
      <Tile label="Task success rate"><ArmPair a={fmt((mean(A, (r) => r.successRate) ?? NaN) * 100, 0)} s={fmt((mean(S, (r) => r.successRate) ?? NaN) * 100, 0)} unit="%" /></Tile>
      <Tile label="Mean SUS score (0–100)" foot={calib.n ? `Calibration error: median ${fmt(calib.median, 0)} px (n=${calib.n})` : undefined}>
        <ArmPair a={fmt(mean(A, (r) => r.sus))} s={fmt(mean(S, (r) => r.sus))} />
      </Tile>
    </div>
  );
}

// ── charts ──────────────────────────────────────────────────────────────────
function ChartLegend() {
  return <p className="flex gap-4 text-xs text-ink-muted">{ARMS.map((a) => <span key={a.key} className="flex items-center gap-1.5"><Dot color={a.color} />{a.label}</span>)}</p>;
}
function ChartTip({ active, payload, label, unit }: { active?: boolean; payload?: { name: string; value: number | null; payload: Record<string, unknown> }[]; label?: string; unit: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg bg-surface-elevated px-3 py-2 text-xs text-ink shadow ring-1 ring-border">
      <p className="font-semibold">{label}</p>
      {payload.map((p) => (
        <p key={p.name} className="mt-0.5 flex items-center gap-1.5 tabular-nums">
          <Dot color={p.name === "Adaptive" ? ARMS[0].color : ARMS[1].color} />{p.name}: {p.value == null ? "—" : `${fmt(p.value, unit === "%" ? 0 : 1)}${unit}`} <span className="text-muted-foreground">(n={String(p.payload[p.name === "Adaptive" ? "nA" : "nS"])})</span>
        </p>
      ))}
    </div>
  );
}
function TaskChart({ report, metric }: { report: Report; metric: "time" | "success" }) {
  const data = studyTasks.map((t, i) => {
    const pick = (arm: string) => report.participants.filter((r) => r.arm === arm).map((r) => (r.tasks as Record<string, { durationSec: number; success: boolean } | undefined>)[t.id]).filter((x): x is { durationSec: number; success: boolean } => !!x);
    const a = pick("adaptive"), s = pick("static");
    const val = (xs: typeof a) => (metric === "time" ? describe(xs.map((x) => x.durationSec)).median : xs.length ? (xs.filter((x) => x.success).length / xs.length) * 100 : null);
    return { task: `Task ${i + 1}`, title: t.title, Adaptive: val(a), Static: val(s), nA: a.length, nS: s.length };
  });
  const unit = metric === "time" ? " s" : "%";
  return (
    <section className={card} aria-label={metric === "time" ? "Median time per task by group" : "Success rate per task by group"}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-semibold text-ink">{metric === "time" ? "Median time per task" : "Success rate per task"}</h2>
        <ChartLegend />
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{metric === "time" ? "Seconds from task start to finish. Lower is faster." : "Share who reached the correct product."} {data.map((d) => `${d.task}: ${d.title}`).join(" · ")}</p>
      <div className="mt-3 h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barGap={2} barCategoryGap="28%" margin={{ top: 18, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="task" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
            <YAxis tickLine={false} axisLine={false} width={36} domain={metric === "success" ? [0, 100] : [0, "auto"]} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickFormatter={(v) => `${v}${metric === "success" ? "%" : ""}`} />
            <Tooltip cursor={{ fill: "var(--muted)", opacity: 0.5 }} content={<ChartTip unit={unit} />} />
            {ARMS.map((a) => (
              <Bar key={a.key} dataKey={a.label} fill={a.color} radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={false}>
                <LabelList dataKey={a.label} position="top" formatter={(v: unknown) => (v == null ? "" : `${Math.round(Number(v))}${metric === "success" ? "%" : ""}`)} style={{ fontSize: 10, fill: "var(--ink-muted)" }} />
              </Bar>
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

function AdaptationActivity({ events, report }: { events: Ev[]; report: Report }) {
  const kinds = Object.keys(ASSIST_LABELS);
  const rows = kinds.map((k) => ({
    kind: ASSIST_LABELS[k],
    Adaptive: events.filter((e) => e.type === "assist" && e.kind === k && e.applied && e.studyMode === "adaptive").length,
    Static: events.filter((e) => e.type === "assist" && e.kind === k && !e.applied && e.studyMode === "static").length,
  })).filter((r) => r.Adaptive + r.Static > 0);
  const ad = report.adaptation.adaptive;
  return (
    <section className={`${card} mt-4`} aria-label="Adaptation activity">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-semibold text-ink">What the adaptive shop did</h2>
        <p className="flex gap-4 text-xs text-ink-muted"><span className="flex items-center gap-1.5"><Dot color={ARMS[0].color} />Shown (adaptive)</span><span className="flex items-center gap-1.5"><Dot color={ARMS[1].color} />Would have shown (static, not shown)</span></p>
      </div>
      <div className="mt-3 grid gap-6 lg:grid-cols-[1fr_16rem]">
        {rows.length ? (
          <div style={{ height: 36 + rows.length * 34 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} layout="vertical" barGap={2} margin={{ top: 0, right: 36, bottom: 0, left: 0 }}>
                <CartesianGrid horizontal={false} stroke="var(--border)" />
                <XAxis type="number" tickLine={false} axisLine={false} allowDecimals={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
                <YAxis type="category" dataKey="kind" tickLine={false} axisLine={false} width={130} tick={{ fontSize: 11, fill: "var(--ink)" }} />
                <Tooltip cursor={{ fill: "var(--muted)", opacity: 0.5 }} contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid var(--border)", background: "var(--surface-elevated)" }} />
                {ARMS.map((a) => (
                  <Bar key={a.key} dataKey={a.label} name={a.key === "adaptive" ? "Shown" : "Would have shown"} fill={a.color} radius={[0, 4, 4, 0]} maxBarSize={12} isAnimationActive={false}>
                    <LabelList dataKey={a.label} position="right" style={{ fontSize: 10, fill: "var(--ink-muted)" }} />
                  </Bar>
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : <p className="text-sm text-muted-foreground">No suggestions recorded yet.</p>}
        <dl className="grid h-fit grid-cols-[1fr_auto] gap-x-4 gap-y-2 rounded-xl bg-muted/50 p-4 text-sm">
          <dt className="text-ink-muted">Cards opened by gaze</dt><dd className="text-right font-semibold tabular-nums text-ink">{ad.reveals}</dd>
          <dt className="text-ink-muted">Closed within seconds (false triggers)</dt><dd className="text-right font-semibold tabular-nums text-ink">{fmt(ad.falseTriggerRate * 100, 0)}%</dd>
          <dt className="text-ink-muted">Closed by the participant</dt><dd className="text-right font-semibold tabular-nums text-ink">{ad.dismissals}</dd>
          <dt className="text-ink-muted">Static group: would have opened</dt><dd className="text-right font-semibold tabular-nums text-ink">{report.adaptation.static.wouldHaveRevealed}</dd>
        </dl>
      </div>
    </section>
  );
}

// ── tables ──────────────────────────────────────────────────────────────────
function ArmChip({ arm }: { arm: string }) {
  const a = ARMS.find((x) => x.key === arm);
  return <span className="inline-flex items-center gap-1.5 text-xs text-ink">{a ? <Dot color={a.color} /> : null}{a?.label ?? (arm === "opted_out" ? "Opted out" : "—")}</span>;
}
function ParticipantsTable({ rows }: { rows: Row[] }) {
  const [sort, setSort] = useState<{ k: keyof Row; dir: 1 | -1 }>({ k: "participantId", dir: 1 });
  const sorted = [...rows].sort((a, b) => {
    const x = a[sort.k], y = b[sort.k];
    if (x == null) return 1; if (y == null) return -1;
    return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true })) * sort.dir;
  });
  const cols: [keyof Row, string, (r: Row) => ReactNode][] = [
    ["participantId", "Participant", (r) => <span className="font-medium">{r.participantId}</span>],
    ["arm", "Group", (r) => <ArmChip arm={r.arm} />],
    ["tasksCompleted", "Tasks", (r) => `${r.tasksCompleted}/${studyTasks.length}`],
    ["totalTimeSec", "Total time", (r) => (r.totalTimeSec == null ? "—" : `${fmt(r.totalTimeSec)} s`)],
    ["successRate", "Success", (r) => (r.successRate == null ? "—" : `${fmt(r.successRate * 100, 0)}%`)],
    ["errors", "Errors", (r) => r.errors ?? "—"],
    ["sus", "SUS", (r) => r.sus ?? "—"],
    ["reveals", "Cards opened", (r) => r.reveals],
    ["calibrationErrorPx", "Calibration", (r) => (r.calibrationErrorPx == null ? "—" : `±${Math.round(r.calibrationErrorPx)} px`)],
    ["qualityDrops", "Tracking drops", (r) => r.qualityDrops],
  ];
  return (
    <section className={`${card} mt-4`} aria-labelledby="participants-title">
      <h2 id="participants-title" className="font-semibold text-ink">Participants</h2>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr>{cols.map(([k, label]) => (
              <th key={String(k)} className="py-2 pr-4 font-medium" aria-sort={sort.k === k ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
                <button type="button" className="hover:text-ink" onClick={() => setSort((s) => ({ k, dir: s.k === k ? (s.dir === 1 ? -1 : 1) : 1 }))}>{label}{sort.k === k ? (sort.dir === 1 ? " ↑" : " ↓") : ""}</button>
              </th>
            ))}</tr>
          </thead>
          <tbody className="text-ink tabular-nums">
            {sorted.map((r) => <tr key={r.participantId} className="border-t border-border">{cols.map(([k, , cell]) => <td key={String(k)} className="py-2 pr-4">{cell(r)}</td>)}</tr>)}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Tests({ report }: { report: Report }) {
  const rowLabel = (c: Comparison) =>
    c.kind === "rate"
      ? [`${fmt((c.adaptive.rate ?? NaN) * 100, 0)}% (${c.adaptive.successes}/${c.adaptive.n})`, `${fmt((c.static.rate ?? NaN) * 100, 0)}% (${c.static.successes}/${c.static.n})`, "Fisher exact", fmtP(c.fisher?.p), "—"]
      : [`${fmt(c.adaptive.mean, 2)} ± ${fmt(c.adaptive.sd, 2)} (n=${c.adaptive.n})`, `${fmt(c.static.mean, 2)} ± ${fmt(c.static.sd, 2)} (n=${c.static.n})`, `U=${fmt(c.mannWhitney?.U, 1)}`, `${fmtP(c.mannWhitney?.p)} / ${fmtP(c.welch?.p)}`, fmt(c.cohensD, 2)];
  return (
    <details className={`${card} mt-4`}>
      <summary className="cursor-pointer font-semibold text-ink">Statistical tests: adaptive vs static</summary>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[680px] text-left text-xs">
          <thead className="text-muted-foreground"><tr><th className="py-1 pr-3">Metric</th><th className="pr-3">Adaptive</th><th className="pr-3">Static</th><th className="pr-3">Test</th><th className="pr-3">p (Mann–Whitney / Welch)</th><th>Cohen's d</th></tr></thead>
          <tbody className="text-ink tabular-nums">
            {report.comparisons.map((c) => <tr key={c.metric} className="border-t border-border"><td className="py-1.5 pr-3 font-medium">{c.metric}</td>{rowLabel(c).map((v, i) => <td key={i} className="pr-3">{v}</td>)}</tr>)}
          </tbody>
        </table>
      </div>
      <ul className="mt-3 list-disc pl-5 text-xs text-muted-foreground">{report.notes.map((n) => <li key={n}>{n}</li>)}</ul>
    </details>
  );
}

// ── exports + lab machine ───────────────────────────────────────────────────
function Exports({ all, includeDemo, report }: { all: Ev[]; includeDemo: boolean; report: Report }) {
  const taskIds = Object.keys(studyTaskCriteria);
  const corpus = all.filter((e) => includeDemo || !e.demo);
  const item = (label: string, desc: string, onClick: () => void) => (
    <li className="flex items-center justify-between gap-3 border-t border-border py-2.5 first:border-0">
      <span><span className="block text-sm font-medium text-ink">{label}</span><span className="text-xs text-muted-foreground">{desc}</span></span>
      <button type="button" onClick={onClick} className={`${btnOutline} min-h-9 shrink-0 px-4 text-xs`}><Download aria-hidden className="h-3.5 w-3.5" />Download</button>
    </li>
  );
  return (
    <section className={card} aria-labelledby="exports-title">
      <h2 id="exports-title" className="font-semibold text-ink">Exports</h2>
      <p className="mt-1 text-xs text-muted-foreground">Uses the data and filters above. Every event keeps its demo and role labels.</p>
      <ul className="mt-2">
        {item("All events (NDJSON)", `${corpus.length} events · for other machines' dashboards or your own analysis`, () => downloadText(toNDJSON(corpus), `nexus-corpus-${stamp()}.ndjson`))}
        {item("Participants (CSV)", "One row per participant: group, times, success, errors, SUS", () => downloadText(participantsToCSV(report, taskIds), `nexus-participants-${stamp()}.csv`, "text/csv"))}
        {item("Statistical tests (CSV)", "Descriptives, Mann–Whitney, Welch, Cohen's d, Fisher", () => downloadText(comparisonsToCSV(report), `nexus-comparison-${stamp()}.csv`, "text/csv"))}
        {item("Full report (JSON)", "Everything on this page", () => downloadText(JSON.stringify(report, null, 2), `nexus-report-${stamp()}.json`, "application/json"))}
        {item("Gate decisions (CSV)", "Labelled card-opening decisions for model training", () => downloadText(gateRowsToCSV(labelGateDecisions(corpus)), `nexus-gate-labels-${stamp()}.csv`, "text/csv"))}
      </ul>
    </section>
  );
}

/** Numbering, groups and recordings live in each lab browser; the server only knows who signed up. */
function LabMachine({ accounts }: { accounts?: number }) {
  const [next, setNext] = useState(() => nextParticipantId());
  const [wipe, setWipe] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const reset = () => {
    if (!window.confirm(`Reset participants on this machine?\n\nNumbering restarts at P-001 and the current participant and group are cleared.${wipe ? "\n\nAll recordings in this browser will also be DELETED. Export them first." : "\n\nRecordings already in this browser are kept."}`)) return;
    resetParticipantsOnThisMachine({ recordings: wipe });
    setNext(nextParticipantId());
    setDone(wipe ? "Reset. Numbering restarts at P-001; recordings deleted." : "Reset. Numbering restarts at P-001; recordings kept.");
  };
  return (
    <section className={card} aria-labelledby="lab-title">
      <h2 id="lab-title" className="font-semibold text-ink">This lab machine</h2>
      <dl className="mt-3 grid grid-cols-[1fr_auto] gap-y-2 text-sm">
        <dt className="text-ink-muted">Next participant number</dt><dd className="font-mono font-semibold text-ink">{next}</dd>
        <dt className="text-ink-muted">Accounts signed up (all machines)</dt><dd className="font-semibold tabular-nums text-ink">{accounts ?? "—"}</dd>
      </dl>
      <p className="mt-3 text-xs text-muted-foreground">Resetting restarts numbering at P-001 and clears the current participant, group and progress in this browser. Do it on each lab machine. Account roles are reset in Supabase with <code>supabase/reset-participants.sql</code>.</p>
      <label className="mt-3 flex items-center gap-2 text-sm text-ink"><input type="checkbox" checked={wipe} onChange={(e) => setWipe(e.target.checked)} />Also delete all recordings in this browser</label>
      <button type="button" className={`${btnOutline} mt-3`} onClick={reset}><RotateCcw aria-hidden className="h-4 w-4" />Reset participants on this machine</button>
      {done && <p className="mt-2 text-sm text-success" aria-live="polite">{done}</p>}
    </section>
  );
}
