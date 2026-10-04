import { createFileRoute } from "@tanstack/react-router";
import { PageShell, card } from "@/components/site/PageShell";
import { simpleMeta } from "@/lib/pages";
import { a11yPrefs, useA11yPrefs, type Prefs } from "@/lib/a11yPrefs";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => simpleMeta("Accessibility settings", "Text size, larger targets, and adaptive UI controls."),
  component: Settings,
});

function Settings() {
  const prefs = useA11yPrefs();
  const rows: [keyof Prefs, string, string][] = [
    ["largeText", "Larger text", "Increase text size across NEXUS."],
    ["largeTargets", "Larger hit targets", "Make buttons and links easier to tap or click."],
    ["adaptiveOff", "Turn off adaptive UI", "Nothing on the page changes based on your gaze (no opened cards, comparisons, hints or reordering). Gaze can still be recorded if you are in the study. If you are a participant, tell the researcher: your session will be set aside from the comparison."],
  ];
  return (
    <PageShell eyebrow="Account" title="Accessibility" intro="These settings work the same for participants and researchers, on every page.">
      <div className="max-w-xl space-y-3">
        {rows.map(([k, label, desc]) => (
          <label key={k} className={`${card} flex cursor-pointer items-center justify-between gap-4`}>
            <span><span className="block font-semibold text-ink">{label}</span><span className="text-sm text-muted-foreground">{desc}</span></span>
            <input type="checkbox" role="switch" className="h-5 w-5 shrink-0" checked={prefs[k]} onChange={(e) => a11yPrefs.set({ [k]: e.target.checked })} />
          </label>
        ))}
      </div>
    </PageShell>
  );
}
