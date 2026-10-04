// Explicit, inspectable multi-threshold gate. Every evaluation returns ALL checks (not just the first failure),
// so the log can answer "why did / didn't it fire?" — the answer to the "opaque gating" gap.
export function createGate(cfg, stageCfg) {
  let openCardId = null;
  let openSince = 0;
  let lastCloseT = -Infinity;
  const suppressUntil = new Map();
  const st = { reveals: 0, falseTriggers: 0, dismissals: 0 };

  function evaluate(c) {
    const g = cfg;
    const passed = {
      mode: c.mode === "adaptive",
      quality: c.quality === "ok",
      stage: !!stageCfg.adaptAllowed[c.stage],
      intent: g.allowedIntents.includes(c.intent),
      fixation: c.fixationMs >= g.fixationMs || c.cumulativeMs >= g.cumulativeMs,
      strategy:
        (g.allowedStrategies.includes(c.strategy?.label) && (c.strategy?.confidence ?? 0) >= g.minStrategyConfidence) ||
        (g.stareMs != null && c.fixationMs >= g.stareMs), // stare path: one long continuous look
      delta: (c.cost?.deltaMin ?? -Infinity) >= g.minDeltaSec,
    };
    const safety = { other_card_open: openCardId != null && openCardId !== c.cardId,
      cooldown: c.t - lastCloseT < g.cooldownMs,
      suppressed: c.t < (suppressUntil.get(c.cardId) ?? -Infinity),
      near_cta: !!c.pointer?.nearCTA, pointer_moving: !!c.pointer?.moving };
    passed.safety = !Object.values(safety).some(Boolean);

    const order = ["mode", "quality", "stage", "intent", "fixation", "strategy", "delta", "safety"];
    let failed = order.find((k) => !passed[k]);
    if (failed === "safety") failed = Object.keys(safety).find((k) => safety[k]);
    if (failed === "mode") failed = "static_mode";
    const already = openCardId === c.cardId;
    const action = !failed && !already ? "reveal" : "none";
    return {
      t: c.t, cardId: c.cardId, action, reason: already ? "already_open" : failed ?? "ok", passed, safety,
      inputs: { intent: c.intent, stage: c.stage, fixationMs: c.fixationMs, cumulativeMs: c.cumulativeMs,
        strategy: c.strategy?.label, strategyConfidence: c.strategy?.confidence, deltaMin: c.cost?.deltaMin, pWantsDetails: c.cost?.pWantsDetails },
      thresholds: { fixationMs: g.fixationMs, stareMs: g.stareMs, cumulativeMs: g.cumulativeMs, minStrategyConfidence: g.minStrategyConfidence, minDeltaSec: g.minDeltaSec, allowedIntents: g.allowedIntents, allowedStrategies: g.allowedStrategies },
    };
  }

  function noteReveal(cardId, t) {
    openCardId = cardId;
    openSince = t;
    st.reveals++;
  }
  /** reason: 'glance_away' | 'user_dismiss' | 'timeout' | 'manual' */
  function noteClose(cardId, t, reason) {
    const openMs = t - openSince;
    const falseTrigger = reason === "glance_away" && openMs < cfg.falseTriggerMs;
    if (falseTrigger) (st.falseTriggers++, suppressUntil.set(cardId, t + cfg.suppressAfterFalseMs));
    if (reason === "user_dismiss") (st.dismissals++, suppressUntil.set(cardId, t + cfg.suppressAfterDismissMs));
    if (openCardId === cardId) openCardId = null;
    lastCloseT = t;
    return { falseTrigger, openMs };
  }
  function shouldClose({ t, currentCardId, lastOnOpenT }) {
    if (!openCardId) return null;
    if (t - openSince > cfg.maxOpenMs) return "timeout";
    if (currentCardId !== openCardId && t - lastOnOpenT >= cfg.closeGraceMs) return "glance_away";
    return null;
  }
  return { evaluate, noteReveal, noteClose, shouldClose, openCardId: () => openCardId, stats: () => ({ ...st }) };
}
