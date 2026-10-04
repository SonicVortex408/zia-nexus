import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageShell, btn, btnOutline, card } from "@/components/site/PageShell";
import { simpleMeta } from "@/lib/pages";
import { clearLocalResearchData, readStudy, susScore } from "@/lib/study";
import { siteContent } from "@/config/siteContent";
import { exportCorpus, deleteMyData } from "@/zia/lib/runtime.js";
import { toNDJSON } from "@/zia/lib/corpus.js";
import { attentionSummary } from "@/zia/lib/analysis.js";
import { getProduct, productImage } from "@/lib/catalog";
import { ensureZiaStore } from "@/lib/ziaData";
import { deleteMyUploads, syncNow } from "@/lib/studySync";

export const Route = createFileRoute("/_authenticated/debrief")({
  head: () => simpleMeta("Thank you", "Debrief for the NEXUS gaze study."),
  component: Debrief,
});

function Debrief() {
  const [score, setScore] = useState<number | null>(null);
  const [cleared, setCleared] = useState(false);
  const [attention, setAttention] = useState<ReturnType<typeof attentionSummary> | null>(null);
  useEffect(() => {
    setScore(susScore(readStudy().sus ?? []));
    // their own recorded attention (this browser, this participant) — shown back for transparency
    ensureZiaStore();
    const events = exportCorpus({ includeDemo: true, participantId: readStudy().participantId ?? null })?.events ?? [];
    setAttention(attentionSummary(Array.isArray(events) ? events : []));
    void syncNow(); // make sure the end of the session reaches the study database
  }, []);
  const [deleting, setDeleting] = useState<string | null>(null);
  const deleteAll = async () => {
    ensureZiaStore();
    setDeleting("Deleting…");
    const r = await deleteMyUploads(readStudy().participantId ?? null);
    deleteMyData(); clearLocalResearchData(); setCleared(true); setScore(null);
    setDeleting(r.ok ? null : `The copy in this browser was deleted, but the uploaded copy could not be removed (${r.error ?? "not signed in"}). Contact the researcher with your participant number.`);
  };
  const exportData = () => {
    ensureZiaStore();
    const pid = readStudy().participantId ?? null;
    const corpus = exportCorpus({ includeDemo: true, participantId: pid });
    const events: object[] = corpus?.events ?? [];
    const blob = new Blob([toNDJSON(Array.isArray(events) ? events : [])], { type: "application/x-ndjson" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "nexus-my-data.ndjson"; a.click(); URL.revokeObjectURL(a.href);
  };
  return (
    <PageShell eyebrow="Study · Complete" title="Thank you" intro="We recorded gaze coordinates, timestamps, interactions, search queries and your survey answers. They were uploaded to the study database under your participant number, and a copy is kept in this browser.">
      <div className={`${card} max-w-xl space-y-4`}>
        {score !== null && <p className="text-sm text-ink-muted">Your SUS score: <strong className="text-ink">{score}</strong> / 100</p>}
        {attention && attention.products.length > 0 && !cleared && (
          <section aria-labelledby="attention-title" className="rounded-xl bg-muted/50 p-4">
            <h2 id="attention-title" className="text-sm font-semibold text-ink">Where your attention went</h2>
            <p className="mt-1 text-xs text-ink-muted">From your own gaze recording: {(attention.totalMs / 1000).toFixed(0)} s looking at products{attention.adaptations ? `, ${attention.adaptations} adaptive change${attention.adaptations > 1 ? "s" : ""} shown` : ""}.</p>
            <ol className="mt-3 space-y-2">
              {attention.products.map((a) => {
                const p = getProduct(a.id);
                return (
                  <li key={a.id} className="flex items-center gap-3">
                    {p && <img src={productImage(p)} alt="" className="h-8 w-8 rounded-md bg-surface object-cover" width={32} height={32} />}
                    <span className="w-40 shrink-0 truncate text-xs text-ink">{p?.name ?? a.id}</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-border" aria-hidden>
                      <span className="block h-full rounded-full" style={{ width: `${Math.max(4, a.share * 100)}%`, background: `color-mix(in oklab, var(--brand) ${40 + Math.round(a.share * 60)}%, var(--ink))` }} />
                    </span>
                    <span className="w-12 shrink-0 text-right text-[11px] text-ink-muted">{(a.ms / 1000).toFixed(1)} s</span>
                  </li>
                );
              })}
            </ol>
          </section>
        )}
        <div className="flex flex-wrap gap-3">
          <button className={btnOutline} onClick={exportData}>Download my data</button>
          <button className={btnOutline} onClick={() => void deleteAll()}>Delete my data</button>
        </div>
        <p className="text-xs text-muted-foreground">“Delete my data” deletes your uploaded recording from the study database and clears the copy, your study session and study state from this browser. To remove your account, contact {siteContent.researcherEmail}.</p>
        {deleting && <p className="text-sm text-ink-muted" aria-live="polite">{deleting}</p>}
        {cleared && !deleting && <p className="text-sm text-success" aria-live="polite">Your recording was deleted from the study database and from this browser.</p>}
        <Link to="/shop" className={btn}>Back to shop</Link>
      </div>
    </PageShell>
  );
}
