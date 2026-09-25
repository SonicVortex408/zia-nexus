import type { TelemetryEvent } from "./schema";

type Handler<T extends TelemetryEvent = TelemetryEvent> = (e: T) => void;

/** Client-side in-memory event broker. TODO(core): bounded ring-buffer queue + aggregation. */
class EventBroker {
  private queue: TelemetryEvent[] = [];
  private handlers = new Map<TelemetryEvent["type"], Set<Handler>>();

  publish(e: TelemetryEvent) {
    this.queue.push(e);
    this.handlers.get(e.type)?.forEach((h) => h(e));
  }

  subscribe<K extends TelemetryEvent["type"]>(type: K, h: Handler<Extract<TelemetryEvent, { type: K }>>) {
    if (!this.handlers.has(type)) this.handlers.set(type, new Set());
    this.handlers.get(type)!.add(h as Handler);
    return () => this.handlers.get(type)!.delete(h as Handler);
  }

  /** Drain buffered events for batch persistence. */
  drain(): TelemetryEvent[] {
    const out = this.queue;
    this.queue = [];
    return out;
  }
}

export const broker = new EventBroker();
