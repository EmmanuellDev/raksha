import type { Metadata } from "next";
import { Instrument_Serif, Inter, Noto_Sans_Devanagari, Noto_Sans_Oriya, Silkscreen } from "next/font/google";

import { ErrorToast } from "@/components/ErrorToast";
import { siteOrigin } from "@/lib/site";
import "./globals.css";

const pixel = Silkscreen({ variable: "--font-pixel", weight: ["400", "700"], subsets: ["latin"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const serif = Instrument_Serif({ variable: "--font-instrument", weight: "400", style: ["normal", "italic"], subsets: ["latin"] });
const oriya = Noto_Sans_Oriya({ variable: "--font-noto-oriya", subsets: ["oriya"] });
const devanagari = Noto_Sans_Devanagari({ variable: "--font-noto-devanagari", subsets: ["devanagari"] });

const DESCRIPTION =
  "A voice-first safety net for families in Odisha: it catches scam calls and pays weekly weather cover into the family wallet, in Odia, Hindi or English.";

export const metadata: Metadata = {
  metadataBase: siteOrigin(),
  title: "Raksha",
  description: DESCRIPTION,
  icons: { icon: "/logo.svg" },
  // The share card image comes from app/opengraph-image.tsx.
  openGraph: { type: "website", siteName: "Raksha", title: "Raksha · Some voices lie. Raksha hears them.", description: DESCRIPTION },
  twitter: { card: "summary_large_image" },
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
