// Buying stage comes from UI events (not gaze). Objectives per the ZIA framework slide.
export const STAGES = ["browsing", "refining", "evaluating", "deciding", "committing"];
export const STAGE_OBJECTIVE = { browsing: "engage", refining: "build", evaluating: "build", deciding: "maintain", committing: "convert" };

const EVENT_STAGE = {
  search_submit: "refining", search_suggestion_click: "refining", filter_change: "refining",
  sort_change: "refining", category_click: "refining",
  product_view: "evaluating", details_open: "evaluating", compare_open: "evaluating", compare_add: "evaluating",
  wishlist_add: "deciding", add_to_cart: "deciding", cart_open: "deciding",
  checkout_start: "committing", checkout_step: "committing",
};

export function createStageTracker({ windowMs = 60000 } = {}) {
  const entries = [];
  function note(type, t) {
    const stage = EVENT_STAGE[type];
    if (!stage) return;
    entries.push({ stage, t });
    while (entries.length && t - entries[0].t > windowMs) entries.shift();
  }
  /** Highest stage reached in the window (conservative: never adapts if the user recently reached checkout). */
  function current(t) {
    let best = 0;
    for (let i = entries.length - 1; i >= 0; i--) {
      if (t - entries[i].t > windowMs) break;
      best = Math.max(best, STAGES.indexOf(entries[i].stage));
    }
    return STAGES[best];
  }
  return { note, current };
}
