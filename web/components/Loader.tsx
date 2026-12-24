import type { ReactNode } from "react";
import { Body, PhotoBox, Screen, Sheet } from "./ui";

// Har loader yahin: poori screen ke liye bharti hui boond, aur baqi jagah aane wale safhe ki shakal.
// Screen reader ko sirf "Loading..." sunai deta hai.
export const Spinner = ({ className = "" }: { className?: string }) => <span aria-hidden="true" className={`spinner ${className}`} />;

const DROP = "M10.8 1.8c4.9 5.6 7.7 9.4 7.7 13a7.7 7.7 0 0 1-15.4 0c0-3.6 2.8-7.4 7.7-13z";
export function DropLoader({ text = "Loading...", size = 76, light = false }: { text?: string; size?: number; light?: boolean }) {
  const drop = (className: string) => <svg viewBox="2 1 17.6 22.2" className={`absolute inset-0 size-full ${className}`} fill="currentColor"><path d={DROP} /></svg>;
  return (
    <div role="status" className="flex flex-col items-center gap-4 text-center">
      <span aria-hidden="true" className="relative block" style={{ height: size, width: size * 0.79 }}>
        {drop(light ? "text-white/35" : "text-tint2")}
        {drop(`drop-fill ${light ? "text-white" : "text-primary"}`)}
      </span>
      <p className={`text-base font-medium ${light ? "text-white" : ""}`}>{text}</p>
      <SlowNote className={light ? "text-white/90" : ""} />
    </div>
  );
}
export const SlowNote = ({ className = "" }: { className?: string }) => (
  <p className={`appear-slow text-[15px] leading-[1.45] text-muted ${className}`}>This is taking longer than usual. Please keep the page open.</p>
);

export const Bone = ({ className }: { className: string }) => <span aria-hidden="true" className={`bone block rounded-full ${className}`} />;

// Skeleton ka khol: aik hi "Loading..." sunai de, aur der ho to likha aa jaye
export function Waiting({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">Loading...</span>
      {children}
    </div>
  );
}

// Safed khane mein photo, do line, aur chaho to waqt ki lakeer
export const RowBone = ({ thumb = "size-[66px] rounded-[20px]", bar = false }: { thumb?: string; bar?: boolean }) => (
  <div className="rounded-[28px] bg-white p-3">
    <div className="flex items-center gap-3.5">
      <span aria-hidden="true" className={`bone flex-none ${thumb}`} />
      <div className="flex-1 space-y-2.5"><Bone className="h-4 w-3/5" /><Bone className="h-3 w-2/5" /></div>
    </div>
    {bar && <Bone className="mx-1.5 mt-4 mb-2 h-4" />}
  </div>
);
export const RowBones = ({ count = 3, bar, thumb }: { count?: number; bar?: boolean; thumb?: string }) => (
  <div className="flex flex-col gap-2">{Array.from({ length: count }, (_, i) => <RowBone key={i} bar={bar} thumb={thumb} />)}</div>
);
const HeadBones = () => <div className="space-y-3"><Bone className="h-8 w-3/4" /><Bone className="h-4 w-1/2" /></div>;

// QR scan, tracking: upar photo, neeche likhai aur button
export function LoadingScreen() {
  return (
    <Screen split>
      <PhotoBox className="h-[330px]">{null}</PhotoBox>
      <Body>
        <Waiting className="flex flex-1 flex-col px-1.5">
          <HeadBones />
          <div className="mt-6 flex gap-2">{[0, 1].map((i) => <div key={i} className="flex-1 space-y-3 rounded-[24px] bg-white p-[18px]"><Bone className="h-6 w-2/3" /><Bone className="h-3 w-full" /></div>)}</div>
          <div className="mt-6 space-y-2.5"><Bone className="h-3.5 w-full" /><Bone className="h-3.5 w-4/5" /></div>
          <SlowNote className="mt-6" />
          <Bone className="mt-auto h-[58px]" />
        </Waiting>
      </Body>
    </Screen>
  );
}
// My reports, find: surkhi aur list
export function ListScreen() {
  return (
    <Screen>
      <Waiting className="px-3 pt-[30px]">
        <div className="px-2 pb-7"><HeadBones /></div>
        <RowBones />
        <SlowNote className="px-2 pt-5" />
      </Waiting>
    </Screen>
  );
}
// Ask, login, join: surkhi aur form
export function FormScreen() {
  return (
    <Screen>
      <Waiting className="flex flex-1 flex-col">
        <div className="px-[22px] pt-[92px] pb-3"><HeadBones /></div>
        <Sheet>
          <div className="space-y-5">
            {[0, 1, 2].map((i) => <div key={i} className="space-y-2.5"><Bone className="h-3 w-24" /><Bone className="h-[54px]" /></div>)}
            <SlowNote className="px-1" />
          </div>
          <Bone className="mt-auto h-[58px]" />
        </Sheet>
      </Waiting>
    </Screen>
  );
}
// Map aur ride: poori screen par boond
export const FullLoader = ({ text, light }: { text?: string; light?: boolean }) => (
  <main className={`flex h-dvh items-center justify-center px-8 ${light ? "bg-primary" : "bg-tint"}`}><DropLoader text={text} light={light} /></main>
);
