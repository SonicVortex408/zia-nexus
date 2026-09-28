import type { TelemetryEvent } from "./schema";

type Handler<T extends TelemetryEvent = TelemetryEvent> = (e: T) => void;

const MAX_QUEUE_SIZE = 5000;

/** Client-side bounded event broker. Oldest events are discarded under sustained load. */
class EventBroker {
  private queue: TelemetryEvent[] = [];
  private handlers = new Map<TelemetryEvent["type"], Set<Handler>>();

  publish(e: TelemetryEvent) {
    this.queue.push(e);
    if (this.queue.length > MAX_QUEUE_SIZE) this.queue.splice(0, this.queue.length - MAX_QUEUE_SIZE);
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
