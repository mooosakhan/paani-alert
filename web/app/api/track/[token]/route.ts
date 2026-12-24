import { getTrack } from "@/lib/track";

export async function GET(_request: Request, ctx: RouteContext<"/api/track/[token]">) {
  const { token } = await ctx.params;
  const headers = { "Cache-Control": "no-store" };
  try {
    const track = await getTrack(token);
    if (!track) return Response.json({ error: "Report not found." }, { status: 404, headers });
    return Response.json(track, { headers });
  } catch (error) {
    console.error("track failed", error);
    return Response.json({ error: "Could not load the report." }, { status: 500, headers });
  }
}
