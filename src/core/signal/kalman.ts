export interface KalmanParams {
  processNoise: number; // Q
  measurementNoise: number; // R
}

export interface Point {
  x: number;
  y: number;
}

/** Independent scalar Kalman filters for low-latency 2D gaze smoothing. */
// LOGIC-SEAM: Kalman — tune noise parameters / swap filter here.
export function createKalman2D(params: KalmanParams = { processNoise: 1e-3, measurementNoise: 1e-1 }) {
  let estimate: Point | null = null;
  let covariance = { x: 1, y: 1 };
  return {
    filter(p: Point): Point {
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return estimate ?? { x: 0, y: 0 };
      if (!estimate || Math.hypot(p.x - estimate.x, p.y - estimate.y) > 280) {
        estimate = { ...p };
        covariance = { x: 1, y: 1 };
        return { ...estimate };
      }
      covariance.x += params.processNoise;
      covariance.y += params.processNoise;
      const gainX = covariance.x / (covariance.x + params.measurementNoise);
      const gainY = covariance.y / (covariance.y + params.measurementNoise);
      estimate.x += gainX * (p.x - estimate.x);
      estimate.y += gainY * (p.y - estimate.y);
      covariance.x *= 1 - gainX;
      covariance.y *= 1 - gainY;
      return { ...estimate };
    },
    reset() { estimate = null; covariance = { x: 1, y: 1 }; },
  };
}
