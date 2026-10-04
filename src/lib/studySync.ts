/**
 * Uploads study recordings to the central `study_uploads` table so researchers see every participant from every lab
 * machine and browser profile. Video is never involved: these are the same events the browser already records.
 *
 * Only sessions recorded under the consent version that allows uploading are sent (registered below with the account
 * that recorded them); recordings made under the earlier "stays in this browser" consent are never uploaded.
 * Uploads are incremental (a per-session cursor), batched, retried on the next tick, and duplicates are harmless
 * (`mergeEvents` drops them on read).
 */
import { supabase } from "@/integrations/supabase/client";
import { getQueue } from "@/zia/lib/runtime.js";
import { hasCurrentConsent, readStudy } from "@/lib/study";
import { ensureZiaStore } from "@/lib/ziaData";

const SESSIONS_KEY = "nexus.sync.sessions.v1"; // sessionId → { userId, participantId }
const CURSOR_KEY = "nexus.sync.cursor.v1"; // sessionId → last uploaded epochMs
const BATCH = 500;
const EVERY_MS = 15000;

type Ev = { sessionId?: string | null; participantId?: string | null; role?: string; epochMs?: number; t?: number };
type Sessions = Record<string, { userId: string; participantId: string | null }>;
const read = <T,>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k) ?? "") as T; } catch { return d; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* quota: retried later */ } };
const table = () => supabase.from("study_uploads" as never);

export type SyncState = { status: "idle" | "syncing" | "ok" | "error" | "off"; lastAt?: number; pending?: number; error?: string };
let state: SyncState = { status: "idle" };
const listeners = new Set<() => void>();
const set = (s: SyncState) => { state = s; listeners.forEach((l) => l()); };
export const getSyncState = () => state;
export const subscribeSync = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };

/** Mark the current tab's session as uploadable by this account (called while consent allows uploading). */
function registerCurrentSession(userId: string) {
  const sid = sessionStorage.getItem("zia:sessionId");
  if (!sid) return;
  const sessions = read<Sessions>(SESSIONS_KEY, {});
  const pid = readStudy().participantId ?? null;
  if (!sessions[sid] || sessions[sid].participantId !== pid) {
    sessions[sid] = { userId, participantId: pid };
    write(SESSIONS_KEY, sessions);
  }
}

let running = false;
export async function syncNow(): Promise<SyncState> {
  if (running || typeof window === "undefined") return state;
  // after a reload the tracker may not be running yet: open the saved recording directly so nothing is stranded
  if (!getQueue() && localStorage.getItem("zia:events:index")) ensureZiaStore();
  const queue = getQueue();
  if (!queue) return state;
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) { set({ status: "off", error: "Not signed in" }); return state; }
  if (hasCurrentConsent()) registerCurrentSession(session.user.id);
  const mine = Object.entries(read<Sessions>(SESSIONS_KEY, {})).filter(([, v]) => v.userId === session.user.id).map(([k]) => k);
  if (!mine.length) { set({ status: "idle" }); return state; }

  running = true;
  try {
    const cursor = read<Record<string, number>>(CURSOR_KEY, {});
    const all = (queue.drain() as Ev[]).filter((e) => e.sessionId && mine.includes(e.sessionId));
    const time = (e: Ev) => e.epochMs ?? e.t ?? 0;
    let pending = 0;
    for (const sid of mine) {
      const fresh = all.filter((e) => e.sessionId === sid && time(e) > (cursor[sid] ?? -Infinity)).sort((a, b) => time(a) - time(b));
      pending += fresh.length;
      for (let i = 0; i < fresh.length; i += BATCH) {
        const batch = fresh.slice(i, i + BATCH);
        set({ status: "syncing", lastAt: state.lastAt, pending });
        const pid = batch.find((e) => e.participantId)?.participantId ?? null;
        const { error } = await table().insert({ session_id: sid, participant_id: pid, role: batch.find((e) => e.role)?.role ?? null, n: batch.length, events: batch } as never);
        if (error) throw new Error(error.message);
        cursor[sid] = time(batch[batch.length - 1]);
        write(CURSOR_KEY, cursor);
        pending -= batch.length;
      }
    }
    set({ status: "ok", lastAt: Date.now(), pending: 0 });
  } catch (e) {
    set({ status: "error", lastAt: state.lastAt, error: e instanceof Error ? e.message : String(e) });
  } finally {
    running = false;
  }
  return state;
}

let started = false;
export function startStudySync() {
  if (started || typeof window === "undefined") return;
  started = true;
  const tick = () => { void syncNow(); };
  setInterval(tick, EVERY_MS);
  window.addEventListener("pagehide", tick);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") tick(); });
  tick();
}

/** Withdrawal: remove this account's uploads for the given participant (or all of this browser's sessions of it). */
export async function deleteMyUploads(participantId: string | null) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) return { ok: false };
  const sessions = read<Sessions>(SESSIONS_KEY, {});
  const sids = Object.entries(sessions).filter(([, v]) => v.userId === session.user.id && (!participantId || v.participantId === participantId)).map(([k]) => k);
  let q = table().delete().eq("user_id" as never, session.user.id as never);
  q = participantId ? q.or(`participant_id.eq.${participantId}${sids.length ? `,session_id.in.(${sids.join(",")})` : ""}`) : q;
  const { error } = await q;
  if (!error) {
    for (const s of sids) delete sessions[s];
    write(SESSIONS_KEY, sessions);
    const cursor = read<Record<string, number>>(CURSOR_KEY, {});
    for (const s of sids) delete cursor[s];
    write(CURSOR_KEY, cursor);
  }
  return { ok: !error, error: error?.message };
}

/** Researcher dashboard: every uploaded event (RLS returns rows only to researchers). */
export async function fetchAllUploads(): Promise<{ events: Ev[]; rows: number; participants: number; lastAt: string | null; error?: string }> {
  const out: Ev[] = [];
  let rows = 0, lastAt: string | null = null;
  const pids = new Set<string>();
  for (let from = 0; ; from += 200) {
    const { data, error } = await table().select("participant_id, events, created_at").order("id", { ascending: true }).range(from, from + 199);
    if (error) return { events: out, rows, participants: pids.size, lastAt, error: error.message };
    const page = (data ?? []) as { participant_id: string | null; events: Ev[]; created_at: string }[];
    for (const r of page) { out.push(...r.events); rows++; if (r.participant_id) pids.add(r.participant_id); lastAt = r.created_at; }
    if (page.length < 200) break;
  }
  return { events: out, rows, participants: pids.size, lastAt };
}
