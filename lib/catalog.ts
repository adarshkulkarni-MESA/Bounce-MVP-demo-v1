// Static reference data shared by the seed script and the app.
export type Part = {
  code: string; name: string; category: Category; cost: number; lifeKm: number; k: number; supplier: string;
};
export const CATEGORIES = [
  "Brakes", "Tyres", "Battery", "Motor & Controller", "Suspension", "Electrical", "Lights", "Display", "Charging", "Body",
] as const;
export type Category = (typeof CATEGORIES)[number];

// Illustrative retail costs / lives (INR, km). To be replaced with Bounce BOM + warranty data.
const RETAIL_PARTS: Part[] = [
  { code: "BRK-PAD", name: "Brake pad set", category: "Brakes", cost: 280, lifeKm: 5500, k: 2.2, supplier: "Apex Friction Co." },
  { code: "BRK-CBL", name: "Brake cable", category: "Brakes", cost: 160, lifeKm: 14000, k: 2.0, supplier: "Apex Friction Co." },
  { code: "BRK-DSC", name: "Front brake disc", category: "Brakes", cost: 950, lifeKm: 26000, k: 2.5, supplier: "Apex Friction Co." },
  { code: "TYR-FR", name: "Front tyre", category: "Tyres", cost: 1250, lifeKm: 11000, k: 2.8, supplier: "RoadGrip Tyres" },
  { code: "TYR-RR", name: "Rear tyre", category: "Tyres", cost: 1450, lifeKm: 9000, k: 2.8, supplier: "RoadGrip Tyres" },
  { code: "THR-SNS", name: "Throttle sensor", category: "Motor & Controller", cost: 640, lifeKm: 16000, k: 1.6, supplier: "Nimbus Electronics" },
  { code: "CTL-MAIN", name: "Motor controller", category: "Motor & Controller", cost: 5200, lifeKm: 42000, k: 1.8, supplier: "VoltEdge Components" },
  { code: "MTR-HUB", name: "Hub motor", category: "Motor & Controller", cost: 11800, lifeKm: 70000, k: 2.0, supplier: "VoltEdge Components" },
  { code: "HAL-SNS", name: "Hall sensor set", category: "Motor & Controller", cost: 780, lifeKm: 30000, k: 1.7, supplier: "Nimbus Electronics" },
  { code: "BMS-UNT", name: "BMS board", category: "Battery", cost: 3600, lifeKm: 38000, k: 1.7, supplier: "VoltEdge Components" },
  { code: "BAT-CON", name: "Battery connector", category: "Battery", cost: 420, lifeKm: 15000, k: 1.5, supplier: "Nimbus Electronics" },
  { code: "BAT-PCK", name: "Battery pack", category: "Battery", cost: 31500, lifeKm: 52000, k: 3.0, supplier: "VoltEdge Cells" },
  { code: "CHG-PRT", name: "Charging port", category: "Charging", cost: 360, lifeKm: 20000, k: 1.6, supplier: "Nimbus Electronics" },
  { code: "SUS-FRK", name: "Front fork seal kit", category: "Suspension", cost: 520, lifeKm: 18000, k: 2.0, supplier: "Stride Dynamics" },
  { code: "SUS-SHK", name: "Rear shock absorber", category: "Suspension", cost: 1150, lifeKm: 20000, k: 2.2, supplier: "Stride Dynamics" },
  { code: "ELC-HRN", name: "Wiring harness", category: "Electrical", cost: 980, lifeKm: 40000, k: 1.5, supplier: "Nimbus Electronics" },
  { code: "ELC-DCDC", name: "DC-DC converter", category: "Electrical", cost: 1450, lifeKm: 36000, k: 1.6, supplier: "VoltEdge Components" },
  { code: "ELC-FUS", name: "Fuse / relay kit", category: "Electrical", cost: 90, lifeKm: 12000, k: 1.2, supplier: "Nimbus Electronics" },
  { code: "LGT-HD", name: "Headlight assembly", category: "Lights", cost: 540, lifeKm: 25000, k: 1.5, supplier: "Lumina Auto" },
  { code: "LGT-TL", name: "Tail light", category: "Lights", cost: 260, lifeKm: 25000, k: 1.5, supplier: "Lumina Auto" },
  { code: "LGT-IND", name: "Indicator set", category: "Lights", cost: 210, lifeKm: 22000, k: 1.4, supplier: "Lumina Auto" },
  { code: "DSP-CLS", name: "Display cluster", category: "Display", cost: 1650, lifeKm: 38000, k: 1.6, supplier: "Nimbus Electronics" },
  { code: "BDY-PNL", name: "Body panel", category: "Body", cost: 780, lifeKm: 60000, k: 1.2, supplier: "Shell Works" },
];
// Bounce builds its own scooters, so the workshop draws parts at OEM transfer cost, assumed ~55% of retail.
export const OEM_TRANSFER_FACTOR = 0.55;
export const PARTS: Part[] = RETAIL_PARTS.map((p) => ({ ...p, cost: Math.round((p.cost * OEM_TRANSFER_FACTOR) / 10) * 10 }));
export const PART_BY_CODE = Object.fromEntries(PARTS.map((p) => [p.code, p]));
export const PARTS_BY_CATEGORY = (c: string) => PARTS.filter((p) => p.category === c);

// Three scooter variants by top speed. share = fleet mix, kmFactor = relative daily distance.
export const MODELS = [
  { name: "25 km/h", topKmh: 25, share: 0.2, kmFactor: 0.85 },
  { name: "45 km/h", topKmh: 45, share: 0.5, kmFactor: 1.0 },
  { name: "65 km/h", topKmh: 65, share: 0.3, kmFactor: 1.2 },
] as const;
export const LABOR_INR_PER_MIN = 2.4;
export const RENT_INR_PER_DAY = 260; // Bounce Daily public pricing ~INR 230-285/day
export const AVG_KM_PER_DAY = 80;

export const SYMPTOMS: Record<string, string[]> = {
  Brakes: ["Rear brake feels spongy", "Brake lever travel too long", "Squeal when braking", "Scooter pulls on braking"],
  Tyres: ["Rear tyre losing air", "Front tyre worn unevenly", "Puncture – repeated", "Vibration at speed"],
  Battery: ["Range dropped sharply", "Battery cut-off at 30%", "BMS error E-14", "Pack not locking properly"],
  "Motor & Controller": ["Throttle jerks around 20 km/h", "Scooter cuts out under load", "Motor noise / whine", "Limp mode triggered"],
  Suspension: ["Knocking noise over bumps", "Front fork oil seep", "Rear feels bouncy", "Handle wobble"],
  Electrical: ["Intermittent power loss", "DC-DC fault light", "Fuse blowing repeatedly", "Wiring chafe near deck"],
  Lights: ["Headlight dim", "Tail light flickers", "Indicator not working", "Brake light stuck on"],
  Display: ["Display flickers", "Speedo reads zero", "Display dead after wash", "Wrong battery %"],
  Charging: ["Charging port loose", "Not charging on swap dock", "Charger LED blinking red"],
  Body: ["Cracked panel after fall", "Footboard loose", "Mirror broken"],
};
export const DIAGNOSES: Record<string, string[]> = {
  Brakes: ["Pad glazed / worn below limit", "Air in cable housing, lever play high", "Disc scored"],
  Tyres: ["Bead leak at rim", "Tread worn past indicator", "Sidewall damage"],
  Battery: ["Cell imbalance flagged by BMS", "Connector pin oxidised", "Latch worn"],
  "Motor & Controller": ["Throttle sensor drift", "Hall sensor intermittent", "Controller over-temp fault"],
  Suspension: ["Fork seal worn", "Rear shock damper weak", "Loose headset bearing"],
  Electrical: ["Harness chafed to frame", "Converter output unstable", "Relay contact pitted"],
  Lights: ["Bulb/LED driver failure", "Loose connector", "Water ingress"],
  Display: ["Cluster water ingress", "Loose CAN connector", "Firmware mismatch"],
  Charging: ["Port contact worn", "Dock contact misaligned", "Charger fault"],
  Body: ["Fall damage", "Fastener sheared", "Panel crack"],
};
export const COMPLAINT_TEXT: Record<string, string[]> = {
  Brakes: ["Brake feels weak after service", "Rear brake still spongy", "Squeaking when I stop"],
  Tyres: ["Rear tyre going soft again", "Wobble at 40 km/h"],
  Battery: ["Battery % jumping around", "Range much lower than yesterday"],
  "Motor & Controller": ["Throttle jerks when I pull away", "Scooter feels weak on flyover", "Sudden cut-out near signal"],
  Suspension: ["Knocking sound from front", "Handle feels loose"],
  Electrical: ["Power flickered at a signal", "Warning light on"],
  Lights: ["Headlight too dim at night", "Indicator not blinking"],
  Display: ["Display keeps flickering", "Speedometer stuck"],
  Charging: ["Swap dock rejects the scooter", "Port feels loose"],
  Body: ["Footboard rattles"],
};
