"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, use, useEffect, type ReactNode } from "react";
import type { Feature, Me } from "@paani/shared";
import { forgetAll, homeFor, staffApi, useAction, useApi } from "@/lib/staff";
import { Spinner } from "../Loader";
import { Icon, LogoMark, outlineButton, type IconName } from "../ui";
import { FullPage } from "./bones";
import { Loading } from "./kit";

type Staff = { me: Me; reload: () => Promise<void> };
const StaffContext = createContext<Staff | null>(null);
export function useStaff() {
  const staff = use(StaffContext);
  if (!staff) throw new Error("useStaff needs StaffShell");
  return staff;
}
export const useOrg = () => useStaff().me.org!;

export function useSignOut() {
  const { busy: leaving, run, go } = useAction();
  const signOut = () =>
    run(async () => {
      await staffApi("/auth/logout", "POST", {}).catch(() => {});
      forgetAll();
      go("/login");
    });
  return { signOut, leaving };
}

type Area = "manage" | "tech" | "platform";
const AREA_ROLES: Record<Area, Me["role"][]> = { manage: ["org_owner", "manager"], tech: ["technician"], platform: ["platform_owner"] };

// Yahan sirf sahi safha dikhaya jata hai. Asli rok API par hai.
export function StaffShell({ area, children }: { area: Area; children: ReactNode }) {
  const { data: me, error, reload } = useApi<Me>("/auth/me", 60_000);
  const router = useRouter();
  const path = usePathname();
  const signedOut = error?.code === "signed_out";
  const wrong = !!me && !AREA_ROLES[area].includes(me.role);

  useEffect(() => {
    if (signedOut) {
      forgetAll();
      router.replace(`/login?next=${encodeURIComponent(path)}`);
    } else if (wrong) router.replace(homeFor(me));
  }, [signedOut, wrong, me, path, router]);

  if (!me || wrong || signedOut) return <Loading error={signedOut ? undefined : error} retry={reload}><FullPage /></Loading>;
  const paused = me.org?.status === "suspended" ? `${me.org.name} is paused. Ask Paani Alert to turn it on again.` : null;
  const removed = me.status === "disabled" || me.status === "declined" ? "Your manager has not given you access." : null;

  return (
    <StaffContext value={{ me, reload }}>
      {paused || removed ? <Stopped>{paused ?? removed}</Stopped> : area === "manage" ? <Rail me={me}>{children}</Rail> : children}
    </StaffContext>
  );
}

function Stopped({ children }: { children: ReactNode }) {
  const { signOut, leaving } = useSignOut();
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-6">
      <h1 className="display text-[38px]">You cannot use this right now</h1>
      <p className="mb-3 text-[17px] leading-[1.45] text-muted">{children}</p>
      <button type="button" disabled={leaving} aria-busy={leaving} onClick={signOut} className={outlineButton}>Sign out</button>
    </main>
  );
}

const NAV: { href: string; text: string; icon: IconName; feature?: Feature; owner?: boolean }[] = [
  { href: "/dashboard", text: "Repairs", icon: "repairs" },
  { href: "/dashboard/insights", text: "Insights", icon: "insights" },
  { href: "/dashboard/plates", text: "Plates", icon: "plates" },
  { href: "/dashboard/requests", text: "Requests", icon: "requests", feature: "requests" },
  { href: "/dashboard/team", text: "Team", icon: "team" },
  { href: "/dashboard/settings", text: "Settings", icon: "settings", owner: true },
];

function Rail({ me, children }: { me: Me; children: ReactNode }) {
  const path = usePathname();
  const { signOut, leaving } = useSignOut();
  const org = me.org!;
  const items = NAV.filter((n) => (!n.feature || org.features.includes(n.feature)) && (!n.owner || me.role === "org_owner"));
  const truck = !org.kinds.includes("water_point");
  const item = "group flex flex-none cursor-pointer flex-col items-center gap-1.5 text-xs leading-[1.2] font-medium text-muted aria-[current=page]:text-ink max-md:min-w-0 max-md:flex-1 max-md:gap-0.5 max-md:text-[11px]";
  const round = `flex size-14 items-center justify-center rounded-full bg-white text-ink max-md:h-10 max-md:w-full ${truck ? "group-aria-[current=page]:bg-primary group-aria-[current=page]:text-on-primary" : "group-aria-[current=page]:bg-night group-aria-[current=page]:text-white"}`;
  return (
    <div className="flex min-h-dvh gap-5 p-5 max-md:p-3 max-md:pb-24">
      <nav aria-label="Sections"
        className="z-20 flex w-[72px] flex-none flex-col items-center gap-4 max-md:fixed max-md:inset-x-3 max-md:bottom-3 max-md:w-auto max-md:flex-row max-md:gap-0 max-md:rounded-[30px] max-md:bg-white max-md:p-1.5 max-md:shadow-float md:sticky md:top-5 md:h-[calc(100dvh-40px)] md:overflow-y-auto md:[scrollbar-width:none]">
        <span title={org.name} aria-hidden="true" className="mb-[22px] flex size-14 flex-none items-center justify-center rounded-full bg-primary text-on-primary max-md:hidden">
          {truck ? <Icon name="truck" size={26} /> : <LogoMark size={30} />}
        </span>
        {items.map((n) => {
          const on = n.href === "/dashboard" ? path === n.href || path.startsWith("/dashboard/reports") : path.startsWith(n.href);
          const [icon, text] = truck && n.icon === "repairs" ? (["list", "Reports"] as const) : truck && n.icon === "plates" ? (["truck", "Trucks"] as const) : [n.icon, n.text];
          return (
            <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} className={item}>
              <span className={round}><Icon name={icon} size={23} /></span>
              {text}
            </Link>
          );
        })}
        <button type="button" disabled={leaving} onClick={signOut} className={`${item} md:mt-auto`}>
          <span className={round}>{leaving ? <Spinner /> : <Icon name="logout" size={23} />}</span>
          Sign out
        </button>
      </nav>
      {children}
    </div>
  );
}
