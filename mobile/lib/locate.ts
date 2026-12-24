import * as Location from "expo-location";

export class LocationBlocked extends Error {}

// Ijazat na ho to phone ka apna sawal khulta hai. null: bande ne abhi mana kiya.
// LocationBlocked: pehle mana kar chuka hai, phone ab khud nahi poochta, settings kholni hongi.
export async function locate() {
  const answer = await Location.requestForegroundPermissionsAsync();
  if (!answer.granted) {
    if (!answer.canAskAgain) throw new LocationBlocked();
    return null;
  }
  const recent = await Location.getLastKnownPositionAsync({ maxAge: 60_000, requiredAccuracy: 500 }).catch(() => null);
  if (recent) return recent.coords;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => (timer = setTimeout(() => reject(new Error("location timed out")), 20_000)));
  try {
    return (await Promise.race([Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }), late])).coords;
  } finally {
    clearTimeout(timer);
  }
}
