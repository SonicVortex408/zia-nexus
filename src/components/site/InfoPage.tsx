import { Link } from "@tanstack/react-router";
import type { InfoPageData } from "@/lib/pages";
import { PageShell, btnOutline, card } from "./PageShell";

export function InfoPage({ page }: { page: InfoPageData }) {
  return (
    <PageShell eyebrow={page.eyebrow} title={page.title} intro={page.description}>
      {(page.notice || page.sampleData) && (
        <p className="-mt-4 mb-6 flex flex-wrap items-center gap-2 text-sm text-ink-muted">
          {page.sampleData && <span className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Sample data</span>}
          {page.notice}
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {page.sections.map((s) => (
          <section key={s.h} className={card}>
            <h2 className="font-display text-lg font-semibold text-ink">{s.h}</h2>
            <p className="mt-2 text-sm leading-6 text-ink-muted">{s.p}</p>
          </section>
        ))}
      </div>
      {page.slug === "webcam-fallback" && (
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/calibrate" className={btnOutline}>Retry calibration</Link>
          <a href="/participant?mode=static" className={btnOutline}>Continue without camera</a>
        </div>
      )}
      <Link to="/shop" className={`${btnOutline} mt-10`}>Back to shop</Link>
    </PageShell>
  );
}
