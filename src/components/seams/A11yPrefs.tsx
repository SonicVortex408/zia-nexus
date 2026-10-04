import { useEffect } from "react";
import { useA11yPrefs } from "@/lib/a11yPrefs";

/** Applies the accessibility preferences on every page (they used to apply only while the settings page was open). */
export function A11yPrefs() {
  const p = useA11yPrefs();
  useEffect(() => {
    const html = document.documentElement;
    html.style.fontSize = p.largeText ? "112.5%" : "";
    html.classList.toggle("a11y-large-targets", p.largeTargets);
  }, [p.largeText, p.largeTargets]);
  return null;
}
