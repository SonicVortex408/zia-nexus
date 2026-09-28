import { Link } from "@tanstack/react-router";
import type { InfoPageData } from "@/lib/pages";
import { PageShell, btnOutline, card } from "./PageShell";

export function InfoPage({ page }: { page: InfoPageData }) {
  return (
    <PageShell eyebrow={page.eyebrow} title={page.title} intro={page.description}>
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
          <Link to="/task" search={{ mode: "static" }} className={btnOutline}>Continue without camera</Link>
        </div>
      )}
      <Link to="/shop" className={`${btnOutline} mt-10`}>Back to shop</Link>
    </PageShell>
  );
}
