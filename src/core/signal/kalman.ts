export interface KalmanParams {
  processNoise: number; // Q
  measurementNoise: number; // R
}

export interface Point {
  x: number;
  y: number;
}

/** Linear Kalman filter for 2D gaze smoothing. TODO(core): implement predict/update + tuning. */
export function createKalman2D(_params: KalmanParams = { processNoise: 1e-3, measurementNoise: 1e-1 }) {
  return {
    filter(p: Point): Point {
      return p; // pass-through until implemented
    },
    reset() {},
  };
}
