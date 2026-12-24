import type { Pin } from "@paani/shared";
import { FullLoader } from "@/components/Loader";
import { RideLoader } from "@/components/RideLoader";
import { MessageScreen } from "@/components/ui";
import { getMap } from "@/lib/api";
import { OrgPage, orgTitle } from "@/lib/org-page";
import { RIDE_STOPS } from "@/lib/ride-stops";

// Shehar mein jagah kam hai: pehle woh points jinhein madad chahiye, phir baqi
const FIRST = { broken: 0, repair: 1, running: 2 };
function stops(pins: Pin[]) {
  const by = (s: Pin["status"]) => pins.filter((p) => p.status === s);
  const some = [...by("broken").slice(0, 1), ...by("repair").slice(0, 1), ...by("running").slice(0, 3)];
  const rest = pins.filter((p) => !some.includes(p)).sort((a, b) => FIRST[a.status] - FIRST[b.status]);
  return [...some, ...rest].slice(0, RIDE_STOPS);
}

export const generateMetadata = orgTitle("Ride to a water point");
export default function Page({ params }: PageProps<"/o/[org]/ride">) {
  return (
    <OrgPage params={params} wait={<FullLoader text="Getting the ride ready..." />}>
      {async (org, base) => {
        const map = org.features.includes("ride") ? await getMap(org.slug) : null;
        return map?.pins.length ? <RideLoader pins={stops(map.pins)} base={base} /> : <MessageScreen title="There is no ride here">{org.name} does not have a 3D ride.</MessageScreen>;
      }}
    </OrgPage>
  );
}
