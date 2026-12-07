export type ScooterRow = {
  id: string; reg_no: string; vin: string; model: string; hub_id: string; hub_name: string; city: string; area: string;
  rider_id: string | null; rider_name: string | null; platform: string | null; tier: string | null;
  commissioned_on: string; odometer_km: number; status: string; battery_soh: number; battery_cycles: number;
  last_service_at: string | null; km_at_last_service: number;
};
export type CurrentPart = { scooter_id: string; part_code: string; batch: string; odometer_km: number; replaced_at: string };
export type Risk = {
  code: string; name: string; category: string; p14: number; kmOnPart: number; lifeKm: number; batch: string; batchMult: number;
  why: string[]; action: string;
};
export type ScooterModel = {
  s: ScooterRow; kmPerDay: number; ageDays: number;
  risks: Risk[]; expectedFailures: number; pAny: number;
  health: number; grade: "A" | "B" | "C" | "D"; gate: "READY" | "CHECK" | "HOLD"; gateWhy: string[];
  pmOverdueKm: number; repeats30: number; repeats90: number; complaintsSinceService: number; complaints14: number;
  lemon: boolean;
};
