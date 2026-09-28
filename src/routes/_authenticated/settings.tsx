import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageShell, card } from "@/components/site/PageShell";
import { simpleMeta } from "@/lib/pages";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => simpleMeta("Accessibility settings", "Text size, larger targets, and adaptive UI controls."),
  component: Settings,
});

const KEY = "nexus.a11y.v1";
type Prefs = { largeText: boolean; largeTargets: boolean; adaptiveOff: boolean };

function Settings() {
  const [prefs, setPrefs] = useState<Prefs>({ largeText: false, largeTargets: false, adaptiveOff: false });
  useEffect(() => { try { setPrefs((p) => ({ ...p, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") })); } catch { /* ignore */ } }, []);
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(prefs));
    document.documentElement.style.fontSize = prefs.largeText ? "112.5%" : "";
  }, [prefs]);
  const rows: [keyof Prefs, string, string][] = [
    ["largeText", "Larger text", "Increase text size across NEXUS."],
    ["largeTargets", "Larger hit targets", "Make buttons and links easier to tap."],
    ["adaptiveOff", "Turn off adaptive UI", "Product cards will never change based on gaze."],
  ];
  return (
    <PageShell eyebrow="Account" title="Accessibility">
      <div className="max-w-xl space-y-3">
        {rows.map(([k, label, desc]) => (
          <label key={k} className={`${card} flex cursor-pointer items-center justify-between gap-4`}>
            <span><span className="block font-semibold text-ink">{label}</span><span className="text-sm text-muted-foreground">{desc}</span></span>
            <input type="checkbox" role="switch" className="h-5 w-5" checked={prefs[k]} onChange={(e) => setPrefs({ ...prefs, [k]: e.target.checked })} />
          </label>
        ))}
      </div>
    </PageShell>
  );
}
