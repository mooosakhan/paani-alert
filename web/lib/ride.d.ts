export type RideStatus = "ok" | "repair" | "broken";
export type RideKey = "up" | "down" | "left" | "right";
export type Ride = { start(): void; stop(): void; press(key: RideKey, on: boolean): void; go(i: number): void; jump(i: number): void; destroy(): void };
// null: is browser mein WebGL nahi
export function createRide(canvas: HTMLCanvasElement, options: {
  points: { name: string; s: RideStatus }[];
  mini?: HTMLCanvasElement;
  onHud?: (h: { kmh: number; dist: number; target: number; name: string }) => void;
  onNear?: (i: number) => void;
}): Ride | null;
