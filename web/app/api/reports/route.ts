import { randomUUID } from "node:crypto";
import { isFault } from "@/lib/faults";
import { MAX_NOTE, MAX_PHOTO_BYTES } from "@/lib/limits";
import { PHOTO_BUCKET, supabaseServer } from "@/lib/supabase-server";

const fail = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(request: Request) {
  // Body parhne se pehle hi bohat bari request rok do.
  if (Number(request.headers.get("content-length") ?? 0) > MAX_PHOTO_BYTES + 64 * 1024) {
    return fail(413, "The photo is too large.");
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(400, "The report could not be read.");
  }

  const code = String(form.get("code") ?? "").trim().toUpperCase();
  const fault = form.get("fault");
  const note = String(form.get("note") ?? "").trim();
  const photo = form.get("photo");

  if (!/^[A-Z0-9-]{1,32}$/.test(code)) return fail(400, "The water point code is not valid.");
  if (!isFault(fault)) return fail(400, "Choose what is wrong.");
  if (note.length > MAX_NOTE) return fail(400, `Keep the note under ${MAX_NOTE} characters.`);

  let bytes: Uint8Array | null = null;
  if (photo !== null) {
    if (typeof photo === "string") return fail(400, "The photo could not be read.");
    if (photo.size > MAX_PHOTO_BYTES) return fail(413, "The photo is too large.");
    bytes = new Uint8Array(await photo.arrayBuffer());
    // Browser hamesha JPEG bhejta hai. Naam ya type par nahi, asli bytes par bharosa karo.
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
      return fail(415, "The photo must be a JPEG image.");
    }
  }

  try {
    const db = supabaseServer();
    const bucket = db.storage.from(PHOTO_BUCKET);

    const { data: point, error: pointError } = await db
      .from("water_points")
      .select("id")
      .eq("code", code)
      .maybeSingle();
    if (pointError) throw pointError;
    if (!point) return fail(404, "We do not know this water point.");

    let photoPath: string | null = null;
    if (bytes) {
      photoPath = `reports/${randomUUID()}.jpg`;
      const { error } = await bucket.upload(photoPath, bytes, { contentType: "image/jpeg" });
      if (error) throw error;
    }

    const { data, error } = await db
      .rpc("submit_report", {
        p_code: code,
        p_fault: fault,
        p_severity: "medium",
        p_note: note || null,
        p_ai_summary_ur: null,
        p_photo_path: photoPath,
      })
      .single<{ tracking_token: string; merged: boolean }>();
    if (error) {
      if (photoPath) await bucket.remove([photoPath]);
      throw error;
    }

    // Khuli report mein pehle se photo thi to nayi photo kisi row se nahi juri: use mita do.
    if (photoPath && data.merged) {
      const { data: row } = await db
        .from("reports")
        .select("photo_path")
        .eq("tracking_token", data.tracking_token)
        .maybeSingle();
      if (row && row.photo_path !== photoPath) await bucket.remove([photoPath]);
    }

    return Response.json({ token: data.tracking_token, merged: data.merged }, { status: 201 });
  } catch (error) {
    console.error("report failed", error);
    return fail(500, "We could not save your report. Please try again.");
  }
}
