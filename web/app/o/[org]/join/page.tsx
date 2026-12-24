import { FormScreen } from "@/components/Loader";
import { Join } from "@/components/staff/AuthPages";
import { MessageScreen } from "@/components/ui";
import { OrgPage, orgTitle } from "@/lib/org-page";

export const generateMetadata = orgTitle("Join the repair team");
export default function Page({ params }: PageProps<"/o/[org]/join">) {
  return (
    <OrgPage params={params} wait={<FormScreen />}>
      {(org, base, key) =>
        org.features.includes("techSignup") ? (
          <Join org={org} base={base} orgKey={key} />
        ) : (
          <MessageScreen title="Ask for an invite">Your manager can send you a link to join {org.name}.</MessageScreen>
        )
      }
    </OrgPage>
  );
}
