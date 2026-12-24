import Image from "next/image";

// Aarzi safha. Asli landing page baad ke marhale mein banega.
export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-6">
      <Image src="/images/logo.svg" alt="" width={56} height={56} priority />
      <h1 className="text-4xl leading-none font-semibold tracking-[-0.04em]">Paani Alert</h1>
      <p className="text-lg text-muted">
        See a broken tap? Scan the QR plate on the wall to report it.
      </p>
    </main>
  );
}
