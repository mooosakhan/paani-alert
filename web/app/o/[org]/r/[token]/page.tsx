import { RequestStatus } from "@/components/RequestStatus";
import { MessageScreen } from "@/components/ui";
import { getRequest } from "@/lib/api";
import { OrgPage, orgTitle } from "@/lib/org-page";

export const generateMetadata = orgTitle("Your request");
export default function Page({ params }: PageProps<"/o/[org]/r/[token]">) {
  return (
    <OrgPage params={params}>
      {async (org, base, _key, { token }) => {
        const request = await getRequest(token);
        // Doosri organization ka link yahan na khule
        if (!request || request.orgSlug !== org.slug) return <MessageScreen title="We could not find this request">Check that you opened the whole link.</MessageScreen>;
        return <RequestStatus org={org} base={base} token={token} first={request} />;
      }}
    </OrgPage>
  );
}
