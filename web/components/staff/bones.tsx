import { Bone, DropLoader, RowBones, SlowNote, Waiting } from "../Loader";
import { page } from "./kit";

// Dashboard ke har safhe ki khali shakal, jab tak data na aaye
const block = "rounded-[40px] max-md:rounded-[28px]";
const Head = () => <div className="space-y-4 px-2 pt-3 pb-[22px]"><Bone className="h-11 w-3/5 max-md:h-8" /><Bone className="h-4 w-2/5" /></div>;
const Card = ({ lines, className = "" }: { lines: number; className?: string }) => (
  <div className={`${block} space-y-6 bg-white p-7 max-md:p-5 ${className}`}>
    <Bone className="h-6 w-44" />
    {Array.from({ length: lines }, (_, i) => <div key={i} className="flex items-center gap-4"><Bone className="size-12 flex-none" /><Bone className="h-4 flex-1" /><Bone className="h-4 w-1/6" /></div>)}
  </div>
);
const late = "appear-late flex min-w-0 flex-1 gap-5 max-lg:flex-col";

export const FullPage = () => <main className="appear-late flex min-h-dvh items-center justify-center px-8"><DropLoader /></main>;

// Repairs: list aur map
export const BoardBones = () => (
  <Waiting className={late}>
    <div className="w-[340px] flex-none max-lg:order-2 max-lg:w-full"><Bone className="mt-3 mb-8 ml-1 h-9 w-44" /><RowBones count={5} thumb="size-[76px] rounded-[18px]" /><SlowNote className="p-3" /></div>
    <div className={`${block} flex flex-1 items-center justify-center bg-tint max-lg:order-1 max-lg:h-[62vh] max-lg:flex-none`}><DropMark /></div>
  </Waiting>
);
const DropMark = () => <span className="contents [&_p]:hidden"><DropLoader /></span>;

// Surkhi aur neeche khane: Insights, Team, Settings, tanker ki reports
export const PageBones = () => (
  <Waiting className={`appear-late ${page}`}>
    <Head />
    <div className="flex gap-3 max-xl:flex-col"><Card lines={5} className="flex-[1.9]" /><Card lines={3} className="flex-1" /></div>
    <SlowNote className="p-3" />
  </Waiting>
);
// Baen list ya form, daen neela khana: Requests aur Plates
export const SplitBones = ({ form }: { form?: boolean }) => (
  <Waiting className={late}>
    <div className={`${form ? "w-[460px]" : "w-[390px]"} flex-none max-lg:w-full`}>
      <Head />
      {form ? <div className={`${block} space-y-5 bg-white p-6`}>{[0, 1, 2, 3].map((i) => <div key={i} className="space-y-2.5"><Bone className="h-3 w-24" /><Bone className="h-[54px]" /></div>)}</div> : <RowBones count={4} thumb="size-[72px] rounded-3xl" />}
      <SlowNote className="p-3" />
    </div>
    <div aria-hidden="true" className={`photo-wait ${block} min-h-[300px] flex-1 bg-tint2 lg:h-[calc(100dvh-40px)]`} />
  </Waiting>
);
export const ReportBones = () => (
  <Waiting className={late}>
    <div aria-hidden="true" className={`photo-wait ${block} min-h-[360px] flex-1 bg-tint2 lg:h-[calc(100dvh-40px)]`} />
    <div className="flex flex-1 flex-col gap-3"><Head /><Card lines={3} /><Card lines={2} /><SlowNote className="p-3" /></div>
  </Waiting>
);
export const OrgsBones = () => (
  <Waiting className="appear-late min-h-dvh p-5 max-md:p-3">
    <div aria-hidden="true" className="h-[76px] rounded-full bg-white max-md:h-[68px]" />
    <div className="mx-auto max-w-[1200px] pt-[72px] max-md:pt-9"><Head /><Card lines={4} className="mt-6" /><SlowNote className="p-3" /></div>
  </Waiting>
);
export const JobsBones = () => (
  <Waiting className="appear-late">
    <div className="space-y-3 px-[18px] pt-7 pb-6"><Bone className="h-3.5 w-28" /><Bone className="h-9 w-3/5" /><Bone className="h-9 w-2/5" /></div>
    <div className="space-y-2 px-3">
      <div className="rounded-[34px] bg-white p-2.5 pb-5"><div className="photo-wait h-[296px] rounded-[26px] bg-tint2" /><div className="space-y-3 px-2 pt-5"><Bone className="h-6 w-3/5" /><Bone className="h-4 w-2/5" /></div></div>
      <RowBones count={2} bar />
      <SlowNote className="p-3" />
    </div>
  </Waiting>
);
export const JobBones = () => (
  <Waiting className="appear-late flex flex-1 flex-col px-3 pt-[88px] pb-[18px]">
    <div className="space-y-3 px-2 pb-6"><Bone className="h-9 w-3/5" /><Bone className="h-4 w-2/5" /></div>
    <div className="grid grid-cols-2 gap-2"><div className="photo-wait h-[300px] rounded-[28px] bg-tint2" /><div className="h-[300px] rounded-[28px] bg-white" /></div>
    <SlowNote className="px-2 pt-5" />
    <Bone className="mt-auto h-[58px]" />
  </Waiting>
);
