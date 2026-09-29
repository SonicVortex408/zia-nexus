import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageShell, btn, btnOutline, card } from "@/components/site/PageShell";
import { simpleMeta } from "@/lib/pages";
import { clearLocalResearchData, readStudy, susScore } from "@/lib/study";
import { siteContent } from "@/config/siteContent";
import { exportCorpus, deleteMyData } from "@/zia/lib/runtime.js";
import { toNDJSON } from "@/zia/lib/corpus.js";
import { ensureZiaStore } from "@/lib/ziaData";

export const Route = createFileRoute("/_authenticated/debrief")({
  head: () => simpleMeta("Thank you", "Debrief for the NEXUS gaze study."),
  component: Debrief,
});

function Debrief() {
  const [score, setScore] = useState<number | null>(null);
  const [cleared, setCleared] = useState(false);
  useEffect(() => setScore(susScore(readStudy().sus ?? [])), []);
  const exportData = () => {
    ensureZiaStore();
    const pid = readStudy().participantId ?? null;
    const corpus = exportCorpus({ includeDemo: true, participantId: pid });
    const events: object[] = corpus?.events ?? [];
    const blob = new Blob([toNDJSON(Array.isArray(events) ? events : [])], { type: "application/x-ndjson" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "nexus-my-data.ndjson"; a.click(); URL.revokeObjectURL(a.href);
  };
  return (
    <PageShell eyebrow="Study · Complete" title="Thank you" intro="We recorded gaze coordinates, timestamps, interactions, search queries and your survey answers in this browser.">
      <div className={`${card} max-w-xl space-y-4`}>
        {score !== null && <p className="text-sm text-ink-muted">Your SUS score: <strong className="text-ink">{score}</strong> / 100</p>}
        <div className="flex flex-wrap gap-3">
          <button className={btnOutline} onClick={exportData}>Download my data</button>
          <button className={btnOutline} onClick={() => { ensureZiaStore(); deleteMyData(); clearLocalResearchData(); setCleared(true); setScore(null); }}>Delete my data</button>
        </div>
        <p className="text-xs text-muted-foreground">“Delete my data” clears the local recordings, your study session and study state from this browser. To remove your account data, contact {siteContent.researcherEmail}.</p>
        {cleared && <p className="text-sm text-success" aria-live="polite">Your local recordings, study session and study state were deleted.</p>}
        <Link to="/shop" className={btn}>Back to shop</Link>
      </div>
    </PageShell>
  );
}
