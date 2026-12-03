/**
 * Service work presets. Deliberately no default intervals: the right interval depends on the
 * car and oil, so the owner enters the one from their manual.
 */
export const SERVICE_TYPE_IDS = [
  "engine_oil",
  "oil_filter",
  "air_filter",
  "cabin_filter",
  "tire_rotation",
  "tires",
  "brake_pads",
  "brake_fluid",
  "coolant",
  "transmission_fluid",
  "spark_plugs",
  "battery",
  "wipers",
  "inspection",
  "alignment",
  "other",
] as const;

export type ServiceTypeId = (typeof SERVICE_TYPE_IDS)[number];

/** English keywords used to recognise imported service titles. Order matters: first match wins. */
const KEYWORDS: [ServiceTypeId, RegExp][] = [
  ["oil_filter", /oil\s*filter/i],
  ["cabin_filter", /cabin|pollen/i],
  ["air_filter", /air\s*filter|engine\s*filter/i],
  ["transmission_fluid", /transmission|gearbox|\batf\b/i],
  ["engine_oil", /oil/i],
  ["tire_rotation", /rotat/i],
  ["alignment", /align/i],
  ["tires", /\btyres?\b|\btires?\b/i],
  ["brake_fluid", /brake\s*fluid/i],
  ["brake_pads", /brake/i],
  ["coolant", /coolant|antifreeze|radiator/i],
  ["spark_plugs", /spark|plug/i],
  ["battery", /battery/i],
  ["wipers", /wiper/i],
  ["inspection", /\bmot\b|inspection|smog|\btüv\b|\btuv\b|\bitv\b|safety\s*check|roadworthy/i],
];

export function matchServiceType(title: string): ServiceTypeId | null {
  for (const [id, pattern] of KEYWORDS) {
    if (pattern.test(title)) return id;
  }
  return null;
}
