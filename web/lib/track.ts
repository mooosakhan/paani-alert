import "server-only";
import type { FaultId } from "./faults";
import { PHOTO_BUCKET, supabaseServer } from "./supabase-server";

// Public tracking page ko sirf yeh cheezein jati hain. Technician ka naam nahi.
export type Track = {
  status: "new" | "assigned" | "fixed";
  fault: FaultId;
  affected: number;
  createdAt: string;
  assignedAt: string | null;
  fixedAt: string | null;
  dueAt: string;
  now: string; // server ka waqt, taake phone ki ghari ghalat ho to bhi countdown sahi rahe
  photoUrl: string | null;
  fixPhotoUrl: string | null;
  point: { code: string; name: string; area: string; isSample: boolean };
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type PointRow = { code: string; name: string; area: string; is_sample: boolean };

export async function getTrack(token: string): Promise<Track | null> {
  if (!UUID.test(token)) return null;

  const { data: r, error } = await supabaseServer()
    .from("reports")
    .select(
      "status, fault, affected_count, created_at, assigned_at, fixed_at, due_at, photo_path, fix_photo_path, water_points(code, name, area, is_sample)",
    )
    .eq("tracking_token", token)
    .maybeSingle();
  if (error) throw error;
  if (!r) return null;

  const point = r.water_points as unknown as PointRow;
  const [photoUrl, fixPhotoUrl] = await Promise.all([
    signedUrl(r.photo_path),
    signedUrl(r.fix_photo_path),
  ]);

  return {
    status: r.status,
    fault: r.fault,
    affected: r.affected_count,
    createdAt: r.created_at,
    assignedAt: r.assigned_at,
    fixedAt: r.fixed_at,
    dueAt: r.due_at,
    now: new Date().toISOString(),
    photoUrl,
    fixPhotoUrl,
    point: { code: point.code, name: point.name, area: point.area, isSample: point.is_sample },
  };
}

// Photo na khule to bhi tracking chalni chahiye, is liye yahan error throw nahi hota.
async function signedUrl(path: string | null) {
  if (!path) return null;
  const { data, error } = await supabaseServer().storage.from(PHOTO_BUCKET).createSignedUrl(path, 3600);
  if (error) {
    console.error("signed url failed", error.message);
    return null;
  }
  return data.signedUrl;
}
