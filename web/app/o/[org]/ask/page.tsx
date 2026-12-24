import { AskForm } from "@/components/AskForm";
import { FormScreen } from "@/components/Loader";
import { MessageScreen } from "@/components/ui";
import { OrgPage, orgTitle } from "@/lib/org-page";

export const generateMetadata = orgTitle("Send a request");
export default function Page({ params }: PageProps<"/o/[org]/ask">) {
  return (
    <OrgPage params={params} wait={<FormScreen />}>
      {(org, base) =>
        org.features.includes("requests") && org.acceptsReports ? (
          <AskForm org={org} base={base} />
        ) : (
          <MessageScreen title="Requests are closed">{org.name} is not taking new requests right now.</MessageScreen>
        )
      }
    </OrgPage>
  );
}
