/** Opens the local ZIA event store (no camera) so study/admin pages can export or delete data. */
import { getQueue, initRuntime } from "@/zia/lib/runtime.js";
import { getTelemetryContext } from "@/zia/lib/telemetry.js";
import { CATALOG_VERSION } from "@/data/catalog";
import { readStudy } from "@/lib/study";

export function ensureZiaStore() {
  if (getQueue()) return;
  // keep the arm/demo flags StudyModeProvider + GazeProvider already set; initRuntime would otherwise reset them
  const { studyMode, demo } = getTelemetryContext();
  initRuntime({ participantId: (readStudy().participantId ?? null) as never, catalogVersion: CATALOG_VERSION, studyMode, demo });
}

export function downloadText(text: string, name: string, type = "application/x-ndjson") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; a.click(); URL.revokeObjectURL(a.href);
}
