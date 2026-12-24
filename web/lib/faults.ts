// Har kharabi ka naam ek hi jagah. IDs schema.sql ke fault_type se milti hain.
export const FAULTS = [
  { id: "leak", label: "Leaking", title: "Leaking tap", ur: "نل ٹپک رہا ہے" },
  { id: "no_water", label: "No water", title: "No water", ur: "پانی نہیں آ رہا" },
  { id: "broken_tap", label: "Broken tap", title: "Broken tap", ur: "نل ٹوٹا ہوا ہے" },
  { id: "dirty_water", label: "Dirty water", title: "Dirty water", ur: "پانی گندا ہے" },
  { id: "filter", label: "Filter", title: "Filter problem", ur: "فلٹر خراب ہے" },
  { id: "power", label: "No power", title: "No power", ur: "بجلی نہیں ہے" },
  { id: "other", label: "Other", title: "Other problem", ur: "کوئی اور مسئلہ" },
] as const;

export type FaultId = (typeof FAULTS)[number]["id"];

export function isFault(value: unknown): value is FaultId {
  return FAULTS.some((f) => f.id === value);
}

export function faultTitle(id: FaultId) {
  return FAULTS.find((f) => f.id === id)?.title ?? "Problem";
}
