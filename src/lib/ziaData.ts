/** Opens the local ZIA event store (no camera) so study/admin pages can export or delete data. */
import { getQueue, initRuntime } from "@/zia/lib/runtime.js";
import { CATALOG_VERSION } from "@/data/catalog";
import { readStudy } from "@/lib/study";

export function ensureZiaStore() {
  if (!getQueue()) initRuntime({ participantId: (readStudy().participantId ?? null) as never, catalogVersion: CATALOG_VERSION });
}

export function downloadText(text: string, name: string, type = "application/x-ndjson") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; a.click(); URL.revokeObjectURL(a.href);
}
