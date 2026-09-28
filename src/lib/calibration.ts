export interface CalibrationPoint { id: number; x: number; y: number } // x/y in viewport %
export interface CapturedSample { pointId: number; clientX: number; clientY: number; t: number; clicks: number }

export const CALIBRATION_POINTS: CalibrationPoint[] = [10, 50, 90].flatMap((y, row) =>
  [10, 50, 90].map((x, col) => ({ id: row * 3 + col, x, y })),
);
export const CLICKS_PER_POINT = 5;
