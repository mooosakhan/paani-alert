import { FullLoader } from "@/components/Loader";
import { PublicMap } from "@/components/PublicMap";
import { MessageScreen } from "@/components/ui";
import { getMap } from "@/lib/api";
import { OrgPage, orgTitle } from "@/lib/org-page";

export const generateMetadata = orgTitle("Water points");
export default function Page({ params, searchParams }: PageProps<"/o/[org]/map">) {
  return (
    <OrgPage params={params} wait={<FullLoader text="Loading the map..." />}>
      {async (org, base) => {
        const map = await getMap(org.slug);
        const { app, staff, jobs } = await searchParams;
        return map ? <PublicMap org={org} base={base} first={map} app={app === "1"} jobs={staff === "1" ? String(jobs ?? "").split(",").filter(Boolean) : undefined} /> : <MessageScreen title="There is no map here">{org.name} does not show its points on a map.</MessageScreen>;
      }}
    </OrgPage>
  );
}
