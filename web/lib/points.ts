import "server-only";
import { supabaseServer } from "./supabase-server";

export type Point = {
  code: string;
  name: string;
  area: string;
  isSample: boolean;
  lastRepairHours: number | null;
};

export async function getPoint(rawCode: string): Promise<Point | null> {
  const code = rawCode.trim().toUpperCase();
  if (!/^[A-Z0-9-]{1,32}$/.test(code)) return null;

  const db = supabaseServer();
  const { data: point, error } = await db
    .from("water_points")
    .select("id, code, name, area, is_sample")
    .eq("code", code)
    .maybeSingle();
  if (error) throw error;
  if (!point) return null;

  const { data: last, error: lastError } = await db
    .from("reports")
    .select("created_at, fixed_at")
    .eq("water_point_id", point.id)
    .eq("status", "fixed")
    .order("fixed_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (lastError) throw lastError;

  return {
    code: point.code,
    name: point.name,
    area: point.area,
    isSample: point.is_sample,
    lastRepairHours: last
      ? Math.max(1, Math.round((Date.parse(last.fixed_at) - Date.parse(last.created_at)) / 3_600_000))
      : null,
  };
}
