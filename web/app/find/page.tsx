import { askTitle, type PublicOrg } from "@paani/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { basePath } from "@/components/links";
import { ListScreen } from "@/components/Loader";
import { Icon, MessageScreen, Screen, TopBar, roundLight } from "@/components/ui";
import { getOrgs } from "@/lib/api";

export const metadata: Metadata = { title: "Find your water point | Paani Alert" };

// Landing ke buttons yahan aate hain: har organization ka apna map hai. Aik hi ho to seedha wahin.
const GOALS = { map: ["publicMap", "/map"], ride: ["ride", "/ride"], ask: ["requests", "/ask"] } as const;
type Goal = keyof typeof GOALS;

export default function Page({ searchParams }: PageProps<"/find">) {
  return <Suspense fallback={<ListScreen />}><Find searchParams={searchParams} /></Suspense>;
}

async function Find({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  const asked = (await searchParams).to;
  const goal: Goal = typeof asked === "string" && Object.hasOwn(GOALS, asked) ? (asked as Goal) : "map";
  const [feature, path] = GOALS[goal];
  let orgs: PublicOrg[];
  try {
    orgs = ((await getOrgs())?.orgs ?? []).filter((o) => o.features.includes(feature));
  } catch (error) {
    console.error("organizations failed", error);
    return <MessageScreen title="This page did not load">Something went wrong on our side. Please try again in a minute.</MessageScreen>;
  }
  if (orgs.length === 1) redirect(basePath(orgs[0].slug) + path);
  if (orgs.length === 0) return <MessageScreen title="Scan the plate on the wall">The QR plate beside the tap opens its report page.</MessageScreen>;
  return (
    <Screen>
      <TopBar left={<Link href="/" aria-label="Back to Paani Alert" className={roundLight}><Icon name="back" /></Link>} />
      <div className="flex flex-col gap-2 px-3 pt-3.5 pb-8">
        <h1 className="display px-2 text-[38px]">{goal === "ask" ? "What does your area need?" : "Who looks after your water?"}</h1>
        <p className="mb-3 px-2 text-base leading-[1.45] text-muted">{goal === "ask" ? "Choose who to ask. It is free, with no account, and you can follow the answer." : "Standing at a tap? Scan its plate instead. It opens the right page."}</p>
        {orgs.map((o) => (
          <Link key={o.slug} href={basePath(o.slug) + path} className="flex items-center gap-3.5 rounded-[28px] bg-white p-3 pr-5 text-lg font-medium tracking-[-0.02em]">
            <span className="flex size-14 items-center justify-center rounded-full bg-primary text-on-primary"><Icon name={o.kinds.includes("water_point") ? "drop" : "truck"} /></span>
            <span className="min-w-0 flex-1">
              {goal === "ask" ? askTitle(o) : o.name}
              {goal === "ask" && <span className="block text-[15px] font-normal tracking-normal text-muted">From {o.name}</span>}
            </span>
            <Icon name="next" size={20} />
          </Link>
        ))}
      </div>
    </Screen>
  );
}
