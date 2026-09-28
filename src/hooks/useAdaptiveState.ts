export type AdaptiveState = "default" | "expanded";

/** TODO(core): derive from intent events + study mode + gating decision. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function useAdaptiveState(_productId: string): AdaptiveState {
  // LOGIC-SEAM: Intent states — subscribe to broker "ui" actions for this AOI id; return "expanded" when the Decision gate allows. Static study mode must always return "default".
  return "default";
}
