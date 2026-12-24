import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { Icon, Logo } from "../ui";
import { CityMap } from "./CityMap";
import { HeroFan } from "./HeroFan";
import { Reveal } from "./Reveal";

const STUDY = "https://www.smithschool.ox.ac.uk/sites/default/files/2022-03/From-Rights-to-Results.pdf";
// Animation ki bari: globals.css mein har ginti par thori der
const turn = (i: number) => ({ "--i": i }) as CSSProperties;
const wrap = "mx-auto w-full max-w-[1280px] px-4 md:px-8";
const h2 = "text-[40px] leading-[1.06] font-medium tracking-[-0.05em] text-balance md:text-[64px]";
const sub = "mx-auto mt-[18px] max-w-[560px] text-lg leading-[1.45] text-muted md:text-xl";

const STEPS: [title: string, text: string, image: string, alt: string][] = [
  ["Scan the plate", "The plate knows the place. No login and nothing to download.", "point", "The page of a water point with a Take a photo button"],
  ["Send one photo", "We suggest the fault. You check it and send.", "send", "A photo of a leaking tap with the fault already chosen"],
  ["Watch the clock", "A technician who covers the area gets the job and 3 days start counting.", "track", "A report with 2 days and 23 hours left"],
  ["See it running", "A job only closes with a photo of the repair.", "fixed", "A photo of the tap running after the repair"],
];
const FAQ: [string, ReactNode][] = [
  ["Do I need to install an app?", "No. The plate opens a web page. Technicians use the app to receive jobs."],
  ["Do I need an account?", "No. Your report has its own private link, so you can follow it without signing in."],
  ["Somebody already reported this tap. Should I still scan?", "Yes. Press the same fault and you are counted. The manager sees how many people are waiting."],
  ["What if the photo is read wrongly?", "You check the suggestion before you send. You can always choose the fault yourself."],
  ["There is no water plant in my area. Can I ask for one?", <>Yes. Tell us the place and how many people would use it, then follow the answer on your own link. <Link href="/find?to=ask" className="font-medium text-ink underline underline-offset-3">Ask for a water plant</Link></>],
];

// night: kala button, neele daire ke sath. blue: neela button, kale daire ke sath.
function Go({ href, on = "night", children }: { href: string; on?: "night" | "blue"; children: string }) {
  return (
    <Link href={href} className={`group/go inline-flex h-[62px] items-center gap-4 rounded-full pr-1.5 pl-[26px] text-[17px] leading-none font-medium tracking-[-0.01em] whitespace-nowrap text-white transition-[scale] active:scale-[0.98] ${on === "night" ? "bg-night" : "bg-primary"}`}>
      {children}
      <span className={`flex size-[50px] items-center justify-center rounded-full ${on === "night" ? "bg-primary" : "bg-night"}`}><Icon name="arrow" size={20} stroke={1.8} className="transition-[translate] duration-300 group-hover/go:translate-x-1" /></span>
    </Link>
  );
}
const White = ({ href, children }: { href: string; children: string }) => (
  <Link href={href} className="inline-flex h-[62px] items-center rounded-full bg-white px-[30px] text-[17px] leading-none font-medium tracking-[-0.01em] whitespace-nowrap text-ink transition-[scale] active:scale-[0.98]">{children}</Link>
);
const SIZE = { "drops-a": [460, 478], ripple: [772, 619], rings: [1600, 521], "clay-tap": [860, 860] } as const;
const Art = ({ name, className }: { name: keyof typeof SIZE; className: string }) => (
  <Image src={`/images/${name}.webp`} alt="" width={SIZE[name][0]} height={SIZE[name][1]} className={`pointer-events-none absolute h-auto max-w-none ${className}`} />
);

export function Landing() {
  return (
    <div className="landing overflow-x-clip bg-white p-2 md:p-4">
      <Reveal />
      <section className="relative overflow-hidden rounded-[32px] bg-[linear-gradient(180deg,var(--color-primary)_0%,var(--color-primary)_45%,#A9C0FF_100%)] px-3 pt-3 pb-24 text-center text-white md:rounded-[48px] md:px-6 md:pt-5 md:pb-28">
        <header className="relative z-20 mx-auto flex h-16 max-w-[1160px] items-center justify-between rounded-full bg-white pr-2 pl-5 text-ink md:h-[72px] md:pl-[26px]">
          <Logo size={28} text={22} />
          <nav aria-label="Page" className="hidden text-base font-medium lg:flex">
            {[["#how", "How it works"], ["#map", "Live map"], ["#ride", "Ride"], ["#managers", "For managers"]].map(([href, text]) => <a key={href} href={href} className="flex h-[46px] items-center px-[18px]">{text}</a>)}
          </nav>
          <Link href="/login" className="flex h-12 items-center rounded-full bg-night px-5 text-base font-medium whitespace-nowrap text-white md:h-14 md:px-6">Staff sign in</Link>
        </header>
        <Art name="drops-a" className="bob top-[176px] left-[62px] hidden w-[156px] xl:block" />
        <Art name="ripple" className="bob [animation-delay:-3s] top-[138px] right-7 hidden w-[188px] xl:block" />
        <Art name="rings" className="-bottom-10 -left-[86px] w-[720px] md:-bottom-[60px] md:w-[112%]" />
        <div className="relative z-10 pt-14 md:pt-[70px]">
          <h1 className="rise text-[clamp(46px,7.6vw,104px)] leading-[0.98] font-medium tracking-[-0.06em] text-balance">One photo.<br />Water back in 3&nbsp;days.</h1>
          <p style={turn(1)} className="rise mx-auto mt-6 mb-[30px] max-w-[520px] px-3 text-lg leading-[1.45] md:text-xl">Scan the plate beside a broken tap, send a photo, and follow the repair until it runs again.</p>
          <div style={turn(2)} className="rise flex flex-wrap justify-center gap-2.5"><Go href="/find">Report a tap</Go><White href="/find?to=ride">Take a ride</White></div>
        </div>
        <HeroFan />
      </section>

      <main>
        <section className={`${wrap} py-20 text-center md:pt-[110px] md:pb-[100px]`}>
          <p data-reveal="" className="mx-auto max-w-[1060px] text-[36px] leading-[1.1] font-medium tracking-[-0.05em] text-balance text-muted md:text-[68px] md:leading-[1.08]">
            A water point can stay broken for days when nobody knows who to tell.{" "}
            <span className="text-ink">Now the tap <span aria-hidden="true" className="inline-flex size-10 items-center justify-center rounded-full bg-primary align-[-6px] md:size-[68px] md:align-[-10px]"><Image src="/images/clay-tap.webp" alt="" width={860} height={860} sizes="60px" className="block w-[84%]" /></span> itself tells you.</span>
          </p>
        </section>

        <section id="how" className={`${wrap} scroll-mt-6`}>
          <h2 data-reveal="" className={`${h2} mx-auto mb-11 max-w-[900px] text-center`}>From the wall to the repair</h2>
          <ol className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
            {STEPS.map(([title, text, image, alt], i) => (
              <li key={title} data-reveal="" style={turn(i)} className="flex h-[620px] flex-col overflow-hidden rounded-[40px] bg-field pt-7">
                <div className="px-[26px]">
                  <h3 className="text-[25px] leading-[1.15] font-medium tracking-[-0.04em]">{title}</h3>
                  <p className="mt-2 min-h-[70px] text-base leading-[1.45] text-muted">{text}</p>
                </div>
                <div className="mx-auto mt-[22px] w-[262px] flex-1 overflow-hidden rounded-t-[30px] bg-white shadow-[0_0_0_7px_var(--color-night)]">
                  <Image src={`/images/screens/${image}.webp`} alt={alt} width={585} height={1140} sizes="262px" className="h-auto w-full" />
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="map" className="relative mt-20 scroll-mt-4 overflow-hidden rounded-[32px] bg-linear-to-b from-tint from-55% to-tint2 md:mt-[100px] md:rounded-[48px]">
          <div data-reveal="" className="relative z-10 px-4 pt-16 text-center md:pt-24">
            <h2 className={`${h2} mx-auto max-w-[900px]`}>Every tap in the city, on one map</h2>
            <p className={sub}>Blue is running. Red needs help. Tap a pin to see what is happening there.</p>
            <div className="mt-7"><Go href="/find">Open the map</Go></div>
          </div>
          <div className="pt-14 pb-14 md:-mt-[130px] md:pt-0 md:pb-4"><CityMap /></div>
        </section>

        <section id="ride" className={`${wrap} scroll-mt-6 pt-20 md:pt-[110px]`}>
          <div data-reveal="" className="mb-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <h2 className={h2}>Get on a bicycle<br />and go see it</h2>
            <p className="max-w-[400px] text-lg leading-[1.45] text-muted md:text-[19px]">Ride through the city in 3D, follow the blue line, and stop at any water point to see how it looks and whether it is running.</p>
          </div>
          <Link href="/find?to=ride" data-reveal="" className="photo-wait group relative block bg-tint h-[420px] overflow-hidden rounded-[32px] md:h-[620px] md:rounded-[48px]">
            <Image src="/images/ride-point.jpg" alt="A cyclist beside a blue tiled water point with a red marker above it" fill sizes="(min-width: 1280px) 1216px, 100vw" className="object-cover object-[50%_12%] transition-[scale] duration-700 ease-out motion-safe:group-hover:scale-[1.03]" />
            <span className="absolute bottom-5 left-5 flex h-[72px] items-center gap-[18px] rounded-full bg-white pr-[30px] pl-2 text-[19px] font-medium md:bottom-7 md:left-7">
              <span className="flex size-14 items-center justify-center rounded-full bg-night text-white"><Icon name="play" size={24} /></span>Start riding
            </span>
          </Link>
        </section>

        <section className={`${wrap} grid gap-3.5 pt-3.5 lg:grid-cols-2`}>
          <div data-reveal="" className="flex min-h-[420px] flex-col justify-between gap-10 rounded-[32px] bg-night p-7 text-white md:rounded-[48px] md:p-11">
            <h2 className={h2}>Why 3 days?</h2>
            <div>
              <p className="text-lg leading-[1.45] tracking-[-0.01em] text-[#D5DBDF] md:text-[21px]">Because it has been done. In a trial in Kyuso, Kenya, live pump data and a repair team cut the average time a handpump stayed broken from 27 days to under 3. We set the same target.</p>
              <a href={STUDY} target="_blank" rel="noreferrer" className="mt-5 inline-block text-[17px] font-medium underline underline-offset-[5px]">From Rights to Results, University of Oxford</a>
            </div>
          </div>
          <div className="grid gap-3.5">
            <Days n={27} big="27 days" small="before" className="bg-field" dot="bg-[#C9D0D5]" />
            <Days n={3} big="Under 3 days" small="after" className="bg-primary text-white" dot="bg-night" />
          </div>
        </section>

        <section id="managers" className="mt-20 scroll-mt-4 overflow-hidden rounded-[32px] bg-field pt-16 text-center md:mt-[100px] md:rounded-[48px] md:pt-24">
          <div data-reveal="" className="px-4">
            <h2 className={h2}>For the people who fix it</h2>
            <p className={sub}>See what is late, choose who goes, and learn which part breaks most.</p>
            <div className="mt-7"><Go href="/login" on="blue">Open the dashboard</Go></div>
          </div>
          <div data-reveal="" className="mx-auto mt-12 max-h-[660px] max-w-[1240px] overflow-hidden px-3 md:px-6">
            <div className="rounded-t-[24px] bg-white p-2 pb-0 shadow-[0_30px_80px_rgba(16,20,24,.12)] md:rounded-t-[40px] md:p-2.5 md:pb-0">
              <Image src="/images/screens/dash.webp" alt="Dashboard with the list of repairs and a map of Karachi" width={1800} height={1125} sizes="(min-width: 1240px) 1220px, 100vw" className="photo-wait h-auto w-full rounded-t-[18px] bg-field md:rounded-t-[30px]" />
            </div>
          </div>
        </section>

        <section className={`${wrap} grid gap-3.5 pt-20 md:pt-[100px] lg:grid-cols-[1.35fr_1fr]`}>
          <div data-reveal="" className="photo-wait relative h-[320px] overflow-hidden bg-tint rounded-[32px] md:h-[560px] md:rounded-[48px]">
            <Image src="/images/qr-plate.jpg" alt="A QR plate fixed to a blue tiled wall beside a leaking tap" fill sizes="(min-width: 1024px) 700px, 100vw" className="object-cover object-[60%_50%]" />
          </div>
          <div data-reveal="" style={turn(1)} className="relative flex min-h-[520px] flex-col justify-between overflow-hidden rounded-[32px] bg-primary p-7 text-white md:rounded-[48px] md:p-11">
            <Art name="ripple" className="right-[34px] bottom-[116px] w-[230px] md:w-[280px]" />
            <div className="relative">
              <h2 className="text-[40px] leading-[1.06] font-medium tracking-[-0.05em] text-balance md:text-[56px]">Add a water point in a&nbsp;minute</h2>
              <p className="mt-[18px] max-w-[340px] text-lg leading-[1.45] md:text-[19px]">Type its name, print the plate, fix it to the wall. English, Urdu or both.</p>
            </div>
            <div className="relative"><Go href="/dashboard/plates">Make a QR plate</Go></div>
          </div>
        </section>

        <section className={`${wrap} grid gap-8 py-20 md:py-[100px] lg:grid-cols-[360px_1fr] lg:gap-[60px]`}>
          <h2 data-reveal="" className={h2}>Good to know</h2>
          <div data-reveal="" className="faq flex flex-col gap-2.5">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group rounded-[32px] bg-field">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-5 py-4 pr-4 pl-6 text-lg leading-[1.3] font-medium tracking-[-0.02em] md:py-[18px] md:pl-[30px] md:text-[21px] [&::-webkit-details-marker]:hidden">
                  {q}<span className="flex size-12 flex-none items-center justify-center rounded-full bg-night text-white transition-transform group-open:rotate-45 motion-reduce:transition-none"><Icon name="plus" /></span>
                </summary>
                <p className="px-6 pb-7 text-[17px] leading-[1.5] text-muted md:pr-24 md:pl-[30px] md:text-lg">{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <section className="relative overflow-hidden rounded-[32px] bg-linear-to-b from-primary to-[#A9C0FF] px-4 pt-20 pb-40 text-center text-white md:h-[600px] md:rounded-[48px] md:pt-[92px]">
        <Art name="drops-a" className="bob top-[150px] left-[120px] hidden w-[170px] xl:block" />
        <Art name="ripple" className="bob [animation-delay:-3s] top-[140px] right-[90px] hidden w-[240px] xl:block" />
        <Art name="rings" className="-bottom-20 -left-[86px] w-[720px] md:-bottom-[330px] md:w-[112%]" />
        <h2 data-reveal="" className="relative text-[clamp(44px,7.2vw,100px)] leading-[0.98] font-medium tracking-[-0.06em] text-balance">See a broken tap?<br />Scan it.</h2>
        <div className="relative mt-9 flex flex-wrap justify-center gap-2.5"><Go href="/find">Report a tap</Go><White href="/find?to=ask">Ask for a water plant</White></div>
      </section>
      <footer className="flex flex-col items-center justify-between gap-4 px-4 pt-[34px] pb-[30px] text-center md:flex-row md:px-7">
        <Logo size={28} text={22} /><p className="text-base leading-[1.45] text-muted">Built for Saylani water points at CodeStorm Hack Day Karachi</p>
      </footer>
    </div>
  );
}

const Days = ({ n, big, small, className, dot }: { n: number; big: string; small: string; className: string; dot: string }) => (
  <div data-reveal="" className={`flex flex-col justify-between gap-6 rounded-[32px] p-7 md:rounded-[48px] md:px-10 md:py-9 ${className}`}>
    <p className="flex flex-wrap items-baseline gap-x-3.5"><span className="text-[52px] leading-[0.9] font-medium tracking-[-0.06em] md:text-[80px]">{big}</span><span className="text-[19px]">{small}</span></p>
    <div aria-hidden className="flex flex-wrap gap-[9px]">{Array.from({ length: n }, (_, i) => <span key={i} style={turn(i)} className={`dot size-7 rounded-full md:size-8 ${dot}`} />)}</div>
  </div>
);
