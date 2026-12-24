import { OrgHome } from "@/components/OrgHome";
import { OrgPage, orgTitle } from "@/lib/org-page";

export const generateMetadata = orgTitle("");
export default function Page({ params }: PageProps<"/o/[org]">) {
  return <OrgPage params={params}>{(org, base) => <OrgHome org={org} base={base} />}</OrgPage>;
}
