import { FormScreen } from "@/components/Loader";
import { Login } from "@/components/staff/AuthPages";
import { OrgPage, orgTitle } from "@/lib/org-page";

export const generateMetadata = orgTitle("Staff sign in");
export default function Page({ params }: PageProps<"/o/[org]/login">) {
  return <OrgPage params={params} wait={<FormScreen />}>{(org, base, key) => <Login org={org} base={base} orgKey={key} />}</OrgPage>;
}
