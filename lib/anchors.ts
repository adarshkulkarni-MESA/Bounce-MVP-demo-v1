export type Hot = { key: string; label: string; value: string; tone: "good" | "warn" | "bad"; x: number; y: number };

/** Anchor points on the 700×360 scooter drawing, by component category. */
export const ANCHORS: Record<string, [number, number]> = {
  Brakes: [150, 236], Tyres: [545, 316], Battery: [386, 258], "Motor & Controller": [545, 262], Suspension: [176, 168],
  Electrical: [430, 190], Lights: [200, 128], Display: [243, 70], Charging: [330, 232], Body: [520, 150],
};

