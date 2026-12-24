export const KINDS = ["water_point", "truck"] as const;
export type Kind = (typeof KINDS)[number];

export type Problem = {
  key: string; // organization ke andar unique
  kind: Kind;
  label: string; // button par: "Leaking"
  title: string; // heading mein: "Leaking tap"
  labelUr: string;
  targetHours: number;
  isUnsafe: boolean; // khuli report ho to har scan par "Do not drink"
  routing: "auto" | "manager_only";
  closeWith: "photo" | "answer";
  isOn: boolean;
};

type Row = [key: string, label: string, title: string, labelUr: string, targetHours: number, extra?: Partial<Problem>];

const build = (kind: Kind, closeWith: Problem["closeWith"], rows: Row[]): Problem[] =>
  rows.map(([key, label, title, labelUr, targetHours, extra]) => ({
    key, kind, label, title, labelUr, targetHours, closeWith,
    isUnsafe: false, routing: "auto", isOn: true, ...extra,
  }));

// Nayi organization ke tayyar masle. Baad mein owner inhein apni settings mein badalta hai.
export const PRESET_PROBLEMS: Record<Kind, Problem[]> = {
  water_point: build("water_point", "photo", [
    ["leak", "Leaking", "Leaking tap", "نل ٹپک رہا ہے", 72],
    ["no_water", "No water", "No water", "پانی نہیں آ رہا", 24],
    ["broken_tap", "Broken tap", "Broken tap", "نل ٹوٹا ہوا ہے", 72],
    ["dirty_water", "Dirty water", "Dirty water", "پانی گندا ہے", 24, { isUnsafe: true }],
    ["filter", "Filter", "Filter problem", "فلٹر خراب ہے", 72],
    ["power", "No power", "No power", "بجلی نہیں ہے", 72],
    ["other", "Something else", "Other problem", "کوئی اور مسئلہ", 72],
  ]),
  truck: build("truck", "answer", [
    ["truck_no_show", "Did not arrive", "Did not arrive", "ٹینکر نہیں آیا", 4],
    ["truck_late", "Arrived late", "Arrived late", "ٹینکر دیر سے آیا", 24],
    ["truck_dirty", "Dirty water", "Dirty water", "پانی گندا ہے", 4, { isUnsafe: true }],
    ["truck_leak", "Leaking truck", "Leaking truck", "ٹینکر ٹپک رہا ہے", 24],
    // Driver ki shikayat driver tak na jaye
    ["truck_money", "Asked for extra money", "Asked for extra money", "زیادہ پیسے مانگے", 24, { routing: "manager_only" }],
    ["truck_other", "Something else", "Other problem", "کوئی اور مسئلہ", 24],
  ]),
};
