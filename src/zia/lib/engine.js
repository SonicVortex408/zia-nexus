// The ZIA decision engine. No DOM, no timers, no Date.now(): every stage receives timestamps,
// so recordings replay deterministically (see replay.js).
//   sample → scanpath/dwell → features → strategy + intent + stage → cost → gate → adaptive store
import { createDwellTracker } from "./dwell.js";
import { createScanpath } from "./scanpath.js";
import { estimateStrategy } from "./strategy.js";
import { createIntentTracker } from "./intent.js";
import { createStageTracker } from "./stage.js";
import { predictDelta } from "./costModel.js";
import { createGate } from "./gate.js";
import { createComparisonDetector } from "./comparison.js";
import { GAZE_CONFIG, LOGIC_CONFIG } from "./config.js";

const ACTION_EVENTS = new Set(["click", "scroll", "keydown", "search_submit", "filter_change", "sort_change", "category_click", "add_to_cart", "wishlist_add", "product_view", "checkout_start"]);

export function createEngine({ emit, adaptive, assist = null, mode = "adaptive", config = LOGIC_CONFIG, gazeConfig = GAZE_CONFIG }) {
  const C = config;
  const scan = createScanpath({ ...C.scanpath, cardType: C.cardType });
  const dwell = createDwellTracker(gazeConfig.dwell);
  const intent = createIntentTracker(C.intent);
  const stage = createStageTracker(C.stage);
  const gate = createGate(C.gate, C.stage);
  const comparison = createComparisonDetector(C.comparison);

  let layout = { byId: {}, count: 0, groups: [] };
  let ctaRects = [];
  let quality = "ok";
  let lastSampleT = -Infinity, lastCardId = null, lastOnOpenT = -Infinity;
  let lastEvalT = -Infinity, lastGazeLogT = -Infinity, lastStrategyLogT = -Infinity, lastStrategyLabel = null;
  const lastGateKey = new Map();
  let held = null; // last non-unknown strategy estimate
  let lastAssistT = -Infinity;
  let lastAssistIds = [];
  const pointerHist = [];
  let pointer = { x: null, y: null, moving: false, nearCTA: false };

  const cardIdOf = (hit) => {
    if (!hit) return null;
    if (hit.aoiType === C.cardType) return hit.aoiId;
    if (hit.aoiType === C.detailsType) return hit.aoiId.replace(/-details$/, ""); // gaze on the panel = still on the card
    return null;
  };
  const normalise = (hit) => {
    const id = cardIdOf(hit);
    return id ? { aoiType: C.cardType, aoiId: id } : hit;
  };

  function open(cardId, t, reason, why) {
    adaptive.set(cardId, "expanded", why);
    gate.noteReveal(cardId, t);
    lastOnOpenT = t;
    emit("ui", { action: "expand", aoiId: cardId, reason }, t); // host UIAction
  }
  function close(cardId, why, t) {
    adaptive.set(cardId, "default");
    const r = gate.noteClose(cardId, t, why);
    const undone = r.falseTrigger || why === "user_dismiss"; // an adaptation the user did not want = 'revert'
    emit("ui", { action: undone ? "revert" : "collapse", aoiId: cardId, reason: `close:${why}`, closeReason: why, falseTrigger: r.falseTrigger, openMs: r.openMs }, t);
  }

  /** One compare suggestion per cooldown, whichever detector (A↔B pattern or struggle) gets there first. */
  function suggestCompare(ids, reason, t, evidence) {
    if (ids.length < 2) return;
    // within the cooldown, only a growing comparison (A,B → A,B,C) may update the suggestion that is still showing
    const grows = reason === "comparison" && ids.length > lastAssistIds.length && lastAssistIds.every((id) => ids.includes(id))
      && (mode !== "adaptive" || !assist || assist.get()?.kind === "compare"); // no store (replay): assume still shown
    if (t - lastAssistT < C.assist.cooldownMs && !grows) return;
    lastAssistT = t;
    lastAssistIds = ids;
    const applied = mode === "adaptive" && quality === "ok";
    if (applied) assist?.set({ kind: "compare", ids, reason, t });
    emit("assist", { kind: "compare", ids, reason, applied, evidence }, t);
  }

  function evaluate(t) {
    const intentCfg = C.intent;
    const short = scan.features(t, intentCfg.focusWindowMs, layout);
    const long = scan.features(t, C.scanpath.windowMs, layout);

    const ir = intent.evaluate({ short, long }, t);

    let strategy = estimateStrategy(long, layout, C.strategy);
    if (strategy.label !== "unknown") held = { ...strategy, t };
    else if (held && t - held.t <= C.strategy.holdMs) strategy = { ...held, confidence: held.confidence * C.strategy.holdDecay, held: true };
    if (strategy.label !== lastStrategyLabel || t - lastStrategyLogT >= 2000) {
      lastStrategyLabel = strategy.label;
      lastStrategyLogT = t;
      emit("strategy", { label: strategy.label, scores: strategy.scores, confidence: strategy.confidence, held: !!strategy.held, evidence: strategy.evidence }, t);
    }
    // Decision paralysis: on entering 'struggle', suggest comparing the cards the gaze keeps bouncing between.
    if (ir.changed && ir.state === "struggle") {
      const ids = Object.entries(long.dwellByCard)
        .filter(([, ms]) => ms >= C.assist.minCardDwellMs)
        .sort((a, b) => b[1] - a[1])
        .slice(0, C.assist.maxCards)
        .map(([id]) => id);
      suggestCompare(ids, "struggle", t, ir.evidence?.features);
    }
    const stageNow = stage.current(t);
    const currentCardId = t - lastSampleT <= C.staleSampleMs ? lastCardId : null;
    const cd = scan.currentCardDwell();
    if (ir.changed)
      emit("intent", { state: ir.state, prev: ir.prev, pattern: strategy.label, aoiId: currentCardId ?? short.topCardId ?? "grid", dwellMs: Math.round(cd && cd.aoiId === currentCardId ? cd.ms : short.topDwellMs || 0), evidence: ir.evidence }, t); // host IntentEvent
    if (currentCardId && currentCardId === adaptive.openCardId()) lastOnOpenT = t;

    const openId = adaptive.openCardId();
    if (openId) {
      const why = gate.shouldClose({ t, currentCardId, lastOnOpenT });
      if (why) close(openId, why, t);
    }

    if (!currentCardId) return;
    const cum = long.dwellByCard[currentCardId] || 0;
    const info = layout.byId[currentCardId];
    let distancePx = NaN;
    if (info && pointer.x != null) distancePx = Math.hypot(pointer.x - (info.rect.left + info.rect.width / 2), pointer.y - (info.rect.top + info.rect.height / 2));
    const cost = predictDelta(
      { cumulativeDwellMs: cum, distancePx, widthPx: info?.rect.width, strategyScores: strategy.scores, intentState: ir.state },
      C.cost, C.strategy.plausible
    );
    const ctx = {
      t, cardId: currentCardId, mode, quality, stage: stageNow, intent: ir.state,
      fixationMs: cd && cd.aoiId === currentCardId ? cd.ms : 0, cumulativeMs: cum,
      strategy, cost, pointer: { nearCTA: pointer.nearCTA, moving: pointer.moving },
    };
    const decision = gate.evaluate(ctx);
    // static baseline: still compute what the adaptive system WOULD have done (counterfactual, never applied)
    if (mode === "static") decision.wouldReveal = gate.evaluate({ ...ctx, mode: "adaptive" }).action === "reveal";

    const key = `${decision.action}:${decision.reason}:${decision.wouldReveal ?? ""}`;
    if (lastGateKey.get(currentCardId) !== key || decision.action === "reveal") {
      lastGateKey.set(currentCardId, key);
      emit("gate", decision, t);
    }
    if (decision.action === "reveal")
      open(currentCardId, t, `gate_ok intent=${ctx.intent} strategy=${strategy.label}(${strategy.confidence.toFixed(2)}) fixation=${Math.round(ctx.fixationMs)}ms cumulative=${Math.round(cum)}ms deltaMin=${cost.deltaMin.toFixed(2)}s`, {
        source: "gaze", intent: ctx.intent, strategy: strategy.label, fixationMs: Math.round(ctx.fixationMs), cumulativeMs: Math.round(cum),
      });
  }

  function onSample({ t, x, y, rawX, rawY, hit }) {
    const h = normalise(hit || null);
    if (t - lastGazeLogT >= gazeConfig.gazeLogEveryMs) {
      lastGazeLogT = t;
      emit("gaze", { x: Math.round(x), y: Math.round(y), raw: { x: Math.round(rawX ?? x), y: Math.round(rawY ?? y) }, aoiType: h?.aoiType ?? null, aoiId: h?.aoiId ?? null }, t); // host GazeEvent
    }
    for (const v of scan.update(h, t)) {
      emit("aoi_visit", v, v.end);
      if (v.aoiType === C.cardType) {
        const cmp = comparison.push(v);
        if (cmp) suggestCompare(cmp.ids, "comparison", t, { switches: cmp.switches, pattern: cmp.pattern });
      }
    }
    for (const e of dwell.step(h, t))
      emit("dwell", { kind: e.type === "DWELL_CONFIRMED" ? "confirmed" : "end", aoiType: e.target.aoiType, aoiId: e.target.aoiId, dwellMs: e.dwellMs }, e.t);
    intent.feedSample({ t, onAOI: !!h });
    lastSampleT = t;
    lastCardId = h && h.aoiType === C.cardType ? h.aoiId : null;
    if (t - lastEvalT >= gazeConfig.evalEveryMs) {
      lastEvalT = t;
      evaluate(t);
    }
  }

  /** Called on a timer so dwell/visits close and panels retract even when samples stop. */
  function tick(t) {
    // Only a STALE stream means "no target". Feeding null between fresh samples resets the scanpath's pending
    // switch every heartbeat (100ms < 120ms grace), so card-to-card transitions would never register live.
    if (t - lastSampleT >= C.staleSampleMs) {
      for (const e of dwell.step(null, t)) emit("dwell", { kind: "end", aoiType: e.target.aoiType, aoiId: e.target.aoiId, dwellMs: e.dwellMs }, e.t);
      for (const v of scan.update(null, t)) emit("aoi_visit", v, v.end);
    }
    if (t - lastEvalT >= gazeConfig.evalEveryMs) {
      lastEvalT = t;
      evaluate(t);
    }
  }

  function onUIEvent(e) {
    stage.note(e.type, e.t);
    if (e.type === "pointer") intent.noteActivity(e.t, "pointer");
    else if (ACTION_EVENTS.has(e.type)) intent.noteActivity(e.t, "action");
    if (e.type === "details_dismiss" && e.cardId && adaptive.openCardId() === e.cardId) close(e.cardId, "user_dismiss", e.t);
  }

  function onPointer({ t, x, y }) {
    pointerHist.push({ t, x, y });
    while (pointerHist.length && t - pointerHist[0].t > 150) pointerHist.shift();
    const a = pointerHist[0];
    const speed = t > a.t ? Math.hypot(x - a.x, y - a.y) / (t - a.t) : 0;
    const nearCTA = ctaRects.some((r) => x >= r.left - C.gate.pointer.nearCtaPx && x <= r.left + r.width + C.gate.pointer.nearCtaPx && y >= r.top - C.gate.pointer.nearCtaPx && y <= r.top + r.height + C.gate.pointer.nearCtaPx);
    pointer = { x, y, moving: speed > C.gate.pointer.movingPxPerMs, nearCTA };
    intent.noteActivity(t, "pointer");
  }

  function setLayout(l) { layout = l; }
  function setCTARects(r) { ctaRects = r; }
  function setQuality(q) { quality = q; intent.setQuality(q); }
  function dispose(t) {
    for (const e of dwell.flush()) emit("dwell", { kind: "end", aoiType: e.target.aoiType, aoiId: e.target.aoiId, dwellMs: e.dwellMs }, e.t);
    for (const v of scan.flush()) emit("aoi_visit", v, v.end);
    const open = adaptive.openCardId();
    if (open) close(open, "manual", t ?? lastSampleT);
    assist?.clear();
  }
  function snapshot() {
    return { intent: intent.state(), strategy: lastStrategyLabel, openCardId: adaptive.openCardId(), gate: gate.stats(), quality, mode, layoutCount: layout.count };
  }
  return { onSample, tick, onUIEvent, onPointer, setLayout, setCTARects, setQuality, dispose, snapshot };
}
