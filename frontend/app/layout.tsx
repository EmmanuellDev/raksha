import type { Metadata } from "next";
import { Instrument_Serif, Inter, Noto_Sans_Devanagari, Noto_Sans_Oriya, Silkscreen } from "next/font/google";

import { ErrorToast } from "@/components/ErrorToast";
import "./globals.css";

const pixel = Silkscreen({ variable: "--font-pixel", weight: ["400", "700"], subsets: ["latin"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const serif = Instrument_Serif({ variable: "--font-instrument", weight: "400", style: ["normal", "italic"], subsets: ["latin"] });
const oriya = Noto_Sans_Oriya({ variable: "--font-noto-oriya", subsets: ["oriya"] });
const devanagari = Noto_Sans_Devanagari({ variable: "--font-noto-devanagari", subsets: ["devanagari"] });

export const metadata: Metadata = {
  title: "Raksha",
  description: "Voice-first financial safety net for Odisha families",
  icons: { icon: "/logo.svg" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const fonts = [pixel, inter, serif, oriya, devanagari].map((f) => f.variable).join(" ");
  return (
    <html lang="en" className={`${fonts} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {children}
        <ErrorToast />
      </body>
    </html>
  );
}
