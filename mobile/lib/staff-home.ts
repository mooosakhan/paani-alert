import type { Me } from "@paani/shared";

export const staffHome = (me: Me) => (me.role !== "technician" ? "/staff" : me.status === "active" ? "/jobs" : "/pending");
export const hasMap = (me: Me) => !!me.org?.features.includes("publicMap");
