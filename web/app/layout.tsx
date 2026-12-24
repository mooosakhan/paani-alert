import type { Metadata } from "next";
import { DM_Sans, Noto_Nastaliq_Urdu } from "next/font/google";
import "./globals.css";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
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
    <html lang="en" className={`${dmSans.variable} ${nastaliq.variable} antialiased`}>
      <body className="font-sans">{children}</body>
    </html>
  );
}
