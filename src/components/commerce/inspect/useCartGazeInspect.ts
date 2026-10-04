import { useEffect, useRef, useState } from "react";
import { gazeBus } from "@/zia/lib/gazeBus.js";
import { track } from "@/zia/lib/telemetry.js";
import { GAZE_CONFIG } from "@/zia/lib/config.js";

// PILOT thresholds
export const INSPECT_DWELL_MS = 1500; // steady look at one cart line before it morphs open
const SHOW_CHARGE_AFTER_MS = 350; // the "about to open" ring appears only once a look is clearly deliberate
const LEAVE_GRACE_MS = 200; // webcam jitter: brief exits don't reset the look
const REOPEN_COOLDOWN_MS = 30000; // closed by the shopper → not reopened by gaze for a while

/**
 * Gaze dwell on a collapsed cart line (`[data-aoi-type="cart-item"]`) → open its inspector. Adaptive arm opens it;
 * the static arm logs the counterfactual (applied: false) once per item and never opens.
 * Returns the item currently "charging" (0–1) so the line can show progress before it morphs.
 */
export function useCartGazeInspect({ enabled, adaptive, demo, openId, onOpen }: { enabled: boolean; adaptive: boolean; demo: boolean; openId: string | null; onOpen: (id: string) => void }) {
  const [charge, setCharge] = useState<{ id: string; p: number } | null>(null);
  const closedAt = useRef(new Map<string, number>());
  const logged = useRef(new Set<string>());
  const openRef = useRef(openId);
  const prevOpen = useRef(openId);
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;

  // remember when the shopper closed one
  useEffect(() => {
    if (prevOpen.current && prevOpen.current !== openId) closedAt.current.set(prevOpen.current, performance.now());
    prevOpen.current = openId;
    openRef.current = openId;
  }, [openId]);

  useEffect(() => {
    if (!enabled) return;
    let latest: { x: number; y: number; t: number } | null = null;
    const off = gazeBus.subscribe((s: { x: number; y: number; fx?: number; fy?: number }) => (latest = { x: s.fx ?? s.x, y: s.fy ?? s.y, t: performance.now() }));
    let cur: { id: string; since: number; lastSeen: number } | null = null;
    const timer = setInterval(() => {
      const now = performance.now();
      let id: string | null = null;
      // webcam samples stream continuously, so a stale one means tracking was lost; demo (mouse) only emits on move
      if (latest && (demo || now - latest.t < 500)) {
        const top = document.elementsFromPoint(latest.x, latest.y).find((el) => !el.closest(GAZE_CONFIG.ignoreSelector));
        const line = top?.closest('[data-aoi-type="cart-item"]');
        id = line?.getAttribute("data-aoi-id") ?? null;
        if (top?.closest("button, input")) id = null; // looking at qty/remove: not an inspect intent
      }
      if (id && id === openRef.current) id = null;
      if (id && now - (closedAt.current.get(id) ?? -Infinity) < REOPEN_COOLDOWN_MS) id = null;

      if (id) {
        if (!cur || cur.id !== id) cur = { id, since: now, lastSeen: now };
        else cur.lastSeen = now;
      } else if (cur && now - cur.lastSeen > LEAVE_GRACE_MS) cur = null;

      if (!cur) { setCharge((c) => (c ? null : c)); return; }
      const held = now - cur.since;
      if (held >= INSPECT_DWELL_MS) {
        const target = cur.id;
        cur = null;
        setCharge(null);
        if (adaptive) {
          track("assist", { kind: "inspect", reason: "gaze_dwell", applied: true, aoiId: target, ids: [target] });
          onOpenRef.current(target);
        } else if (!logged.current.has(target)) {
          logged.current.add(target);
          track("assist", { kind: "inspect", reason: "gaze_dwell", applied: false, aoiId: target, ids: [target] });
        }
        return;
      }
      if (adaptive && held >= SHOW_CHARGE_AFTER_MS) {
        const p = Math.round(((held - SHOW_CHARGE_AFTER_MS) / (INSPECT_DWELL_MS - SHOW_CHARGE_AFTER_MS)) * 20) / 20;
        setCharge((c) => (c?.id === cur!.id && c.p === p ? c : { id: cur!.id, p }));
      }
    }, 100);
    return () => { off(); clearInterval(timer); setCharge(null); };
  }, [enabled, adaptive, demo]);

  return charge;
}
