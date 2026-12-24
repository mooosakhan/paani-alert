import type { Metadata } from "next";
import { Instrument_Sans, Noto_Nastaliq_Urdu } from "next/font/google";
import "./globals.css";

const instrument = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
});

const nastaliq = Noto_Nastaliq_Urdu({
  variable: "--font-nastaliq",
  subsets: ["arabic"],
  preload: false,
});

export const metadata: Metadata = {
  title: "Paani Alert",
  description: "Scan a broken tap, send one photo, and follow the repair.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${instrument.variable} ${nastaliq.variable} antialiased`}>
      <body className="font-sans">{children}</body>
    </html>
  );
}
