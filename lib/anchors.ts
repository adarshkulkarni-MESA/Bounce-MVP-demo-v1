export type Hot = { key: string; label: string; value: string; tone: "good" | "warn" | "bad"; x: number; y: number };

/** Anchor points on the 1062×886 scooter photo, by component category. */
export const ANCHORS: Record<string, [number, number]> = {
  Brakes: [205, 712], Tyres: [858, 668], Battery: [610, 560], "Motor & Controller": [815, 596], Suspension: [312, 520],
  Electrical: [760, 420], Lights: [362, 100], Display: [505, 112], Charging: [690, 575], Body: [330, 410],
};

