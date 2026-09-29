// Client singleton: wires telemetry → queue → localStorage, and exposes export/delete for the study pages.
import { createEventQueue, attachPageLifecycle } from "./eventQueue.js";
import { setTelemetryContext, setTelemetrySink, getTelemetryContext } from "./telemetry.js";
import { clearStudyMode } from "./studyMode.js";
import { packageCorpus } from "./corpus.js";

let queue = null;

export function initRuntime({ participantId = null, catalogVersion = "1.0.0", studyMode = "adaptive", demo = false } = {}) {
  if (typeof window === "undefined") return null;
  if (!queue) {
    queue = createEventQueue({ storage: window.localStorage, onError: (e) => console.warn("[zia queue]", e.message) });
    setTelemetrySink(queue.push);
    attachPageLifecycle(queue);
  }
  let sessionId = sessionStorage.getItem("zia:sessionId");
  if (!sessionId) {
    sessionId = crypto.randomUUID ? crypto.randomUUID() : String(Date.now());
    sessionStorage.setItem("zia:sessionId", sessionId);
  }
  setTelemetryContext({ sessionId, participantId, catalogVersion, studyMode, demo });
  return queue;
}
export const setParticipant = (participantId) => setTelemetryContext({ participantId });
export const getQueue = () => queue;

/** For the researcher export page. Demo sessions are excluded unless includeDemo is true. */
export const exportCorpus = (opts) => (queue ? packageCorpus(queue.drain(), opts) : null);

/** Thank-you page "Delete my data": removes THIS participant's events only (browser may be shared). */
export function deleteMyData() {
  const { participantId, sessionId } = getTelemetryContext();
  const removed = queue ? queue.removeWhere((e) => (participantId ? e.participantId === participantId : e.sessionId === sessionId)) : 0;
  clearStudyMode(sessionStorage);
  localStorage.removeItem("zia:recentSearches");
  sessionStorage.removeItem("zia:sessionId");
  return { removed };
}
