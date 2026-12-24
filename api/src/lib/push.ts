import type { Types } from "mongoose";
import { PushDevice } from "../models";

// Khabar na ja sake to bhi report ka kaam nahi rukta, is liye yeh kabhi error nahi deta.
export async function pushTo(userId: Types.ObjectId, title: string, body: string, data: Record<string, string> = {}) {
  try {
    const devices = await PushDevice.find({ userId });
    if (devices.length === 0) return;
    const response = await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(devices.map((d) => ({ to: d.token, title, body, data, sound: "default", priority: "high" }))),
      signal: AbortSignal.timeout(10_000),
    });
    const tickets = ((await response.json()) as { data?: { status: string; details?: { error?: string } }[] }).data ?? [];
    const gone = devices.filter((_, i) => tickets[i]?.details?.error === "DeviceNotRegistered").map((d) => d._id);
    if (gone.length) await PushDevice.deleteMany({ _id: { $in: gone } });
  } catch (error) {
    console.error("push failed", error);
  }
}
