export type AdaptiveState = "default" | "expanded";

/** TODO(core): derive from intent events + study mode + gating decision. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function useAdaptiveState(_productId: string | number): AdaptiveState {
  return "default";
}
