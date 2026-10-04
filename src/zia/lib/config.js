// ─────────────────────────────────────────────────────────────────────────────
// EVERY tunable number in the ZIA pipeline lives here.
// Values marked PILOT are hypotheses to be fitted on your own recorded sessions.
// Nothing in the rest of the code hard-codes a threshold.
// ─────────────────────────────────────────────────────────────────────────────

export const GAZE_CONFIG = {
  sampleThrottleMs: 50, // AOI resolution rate (max 20 Hz)
  gazeLogEveryMs: 100, // gaze events written to telemetry (10 Hz)
  evalEveryMs: 200, // how often the decision layer runs
  kalman: { q: 6e3, r: 3600 }, // PILOT: motion noise / measurement noise (r≈60px std); was q 2e4 / r 2500 (too jumpy live)
  // Display/AOI stabilisation: hold the point still during a fixation, follow real moves (lib/gazeCorrection)
  fixation: { windowMs: 300, dispersionPx: 90, saccadeMs: 80, driftAlpha: 0.08 }, // PILOT
  // Validation-fitted per-axis correction (offset + compression) — slopes outside this range → offset only
  correction: { minSlope: 0.6, maxSlope: 1.8, lambda: 0.0005 }, // ridge on the non-linear terms (features are small: u³ ≈ 0.1); LOO guards over-fitting
  // Bubble smoothing: 1€ filter (Casiez et al. 2012) — PILOT
  oneEuro: { minCutoff: 0.6, beta: 0.007, dCutoff: 1.0 },
  // Implicit drift correction from clicks on interactive elements
  drift: {
    enabled: true,
    alpha: 0.25,
    maxErrPx: 220, // larger errors: assume the participant was not looking at what they clicked
    maxOffsetPx: 200,
    sigmaPx: 260, // RBF width: how far one click's correction reaches
    w0: 0.25, // pull toward "no correction" far from clicks
    maxPoints: 40,
    lookbackMs: 350, // gaze estimate = mean of the samples just before the click
    selector: "button, a, [role='button'], input, select, label, [data-aoi-type]",
  },
  outlier: { jumpPx: 300, confirmSamples: 3 },
  dwell: { thresholdMs: 350, graceMs: 120, heartbeatMs: 100 }, // Midas-touch guard only
  calibration: {
    clicksPerPoint: 5,
    // click-free "follow the dot": settle while the ring shrinks onto the dot, then record samples while looking
    auto: { settleMs: 700, samplesPerDot: 6, sampleEveryMs: 110 }, // ≈ 1.4 s per dot, 9 dots ≈ 12.5 s
    validationMs: 1650, // × 13 dots ≈ 21 s
    validationSettleMs: 650,
    maxMeanErrorPx: 150, // PILOT
    forceContinueAfterAttempts: 3,
  },
  // Live signal quality (lib/quality). Adaptation pauses while not 'ok'; it is never read as user intent.
  quality: {
    windowMs: 2000,
    evalEveryMs: 500,
    lostHz: 3, // fewer samples than this = face lost / camera stalled
    minHz: 8, // PILOT: WebGazer usually delivers 15–30 Hz with a face in view
    maxJitterPx: 160, // PILOT: median |raw − smoothed|; rises sharply in low light
    maxOffscreen: 0.5, // fraction of raw samples outside the viewport (+margin)
    offscreenMarginPx: 80,
    minLuma: 45, // PILOT: mean frame luminance 0–255; ≈ 50 lux desk light on a typical webcam
    lumaEveryMs: 1000,
    enterMs: 1000, // a problem must persist this long before quality drops
    recoverMs: 2000, // and be gone this long before it recovers (hysteresis)
    // PILOT: head pose vs calibration — face centre moved > 30 % of face size, or 15 % closer/further
    head: { maxShift: 0.3, minScale: 0.85, maxScale: 1.15 },
  },
  // card-level targeting (lib/cardSnap): gutter margin, sticky edge, clear-entry depth, dwell to switch. PILOT
  cardSnap: { marginPx: 48, stickyPx: 36, enterPx: 24, switchMs: 150 },
  ignoreSelector:
    "[data-gaze-ignore], #webgazerVideoContainer, #webgazerFaceOverlay, #webgazerFaceFeedbackBox, #webgazerGazeDot",
};

export const LOGIC_CONFIG = {
  cardType: "product-card",
  detailsType: "product-details", // aoiId = `${cardId}-details`
  staleSampleMs: 400, // gaze older than this counts as "no current target"

  scanpath: { minVisitMs: 100, graceMs: 120, maxVisits: 500, windowMs: 6000 },

  strategy: {
    minEvidenceMs: 1500,
    minTransitions: 3,
    familiarTheta: 0.5, // Todi et al.: activation threshold for recall
    plausible: 0.2, // a strategy with normalised score >= this is "plausible"
    holdMs: 15000, // keep the last known strategy this long once scanning stops (a stare is not a new strategy)
    holdDecay: 0.85, // confidence multiplier while held
    // Bailly et al. constants used as PRIORS for Eq.5 (sigma_d = l*a + c); refit on pilot data
    bailly: { aSigma: 0.14, cSigma: 1.2, maxSigma: 4 },
    weights: { serialRule: 0.5, serialModel: 0.5, recallRule: 0.6, recallModel: 0.4 },
  },

  intent: {
    windowMs: 6000,
    focusWindowMs: 3000,
    abandonWindowMs: 8000,
    minSampleRateHz: 6,
    minStateMs: 1500,
    focus: { minTopShare: 0.6, minTopDwellMs: 1000, maxTransitions: 2, exitTopShare: 0.4 }, // PILOT
    struggle: { minTransitions: 6, maxDistinct: 4, minRevisits: 2, exitTransitions: 3 }, // PILOT
    abandon: { minNullFraction: 0.7, minInactivityMs: 6000, exitNullFraction: 0.4 }, // PILOT
  },

  stage: {
    windowMs: 60000,
    adaptAllowed: { browsing: true, refining: true, evaluating: true, deciding: true, committing: false },
  },

  // Simulate-before-morph cost model (seconds). PILOT: measure Fitts a,b and page costs on the lab machine.
  cost: {
    fitts: { a: 0.2, b: 0.15 },
    pageNavSec: 1.2,
    backSec: 0.8,
    wantDetails: { midSec: 2.0, slopeSec: 0.8, struggleBoost: 1.15 }, // logistic on cumulative dwell
    surprise: { serial: 0.1, foraging: 0.25, recall: 0.6 },
    occlusion: { serial: 0.1, foraging: 0.15, recall: 0.4 },
    fallbackDistancePx: 300,
  },

  // Decision-support assists (adaptive arm shows them; static arm logs them as counterfactuals)
  // A ↔ B ↔ A / A → B → C → A → B → C comparison pattern (lib/comparison) — fires well before 'struggle'
  comparison: { windowMs: 14000, minVisitMs: 250, minSwitches: 3, maxCards: 4 },
  assist: {
    cooldownMs: 45000, // at most one compare suggestion per 45 s
    minCardDwellMs: 400, // a card must have been looked at this long to be part of the suggestion
    maxCards: 4,
  },
  hesitation: {
    watchTypes: ["cart-summary", "checkout-cta"],
    actions: ["checkout_start", "add_to_cart", "cart_open", "assist_dismiss"],
    gazeMs: 2500, // PILOT: looking at the total / checkout button this long without acting
    idleMs: 20000, // PILOT: or no action at all on the cart page
  },

  gate: {
    fixationMs: 900, // continuous dwell on the card (>> 350ms Midas guard)
    // Stare path: a sustained, continuous look counts as intent even before a search strategy is known
    // (participants expect "I stared at it → it opened"). The cost model still has to agree (≈2 s in practice).
    stareMs: 1500, // PILOT
    cumulativeMs: 1500,
    allowedIntents: ["focus", "struggle"],
    allowedStrategies: ["serial", "foraging"],
    minStrategyConfidence: 0.5,
    minDeltaSec: 0.3,
    cooldownMs: 2500,
    closeGraceMs: 1500, // look away this long before the panel retracts (700 felt jumpy with webcam noise)
    maxOpenMs: 20000,
    falseTriggerMs: 3000, // closed by glance-away within this => counted as false trigger
    suppressAfterFalseMs: 15000,
    suppressAfterDismissMs: 60000,
    pointer: { movingPxPerMs: 0.8, nearCtaPx: 120 },
  },
};
