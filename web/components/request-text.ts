import type { Kind, RequestStatus } from "@paani/shared";

export const STEP_NAMES: Record<Kind, Record<RequestStatus, string>> = {
  water_point: { received: "Received", visit: "Site visit", approved: "Approved", running: "Running", declined: "Declined" },
  truck: { received: "Received", visit: "Being checked", approved: "Approved", running: "Delivered", declined: "Declined" },
};
