import type { Metadata } from "next";

import { LandingRoute } from "./LandingRoute";

export const metadata: Metadata = {
  title: "Raksha · Some voices lie. Raksha hears them.",
  description:
    "A voice-first safety net for families in Odisha: it catches scam calls and pays weekly weather cover into the family wallet, in Odia, Hindi or English.",
};

export default function Landing() {
  return <LandingRoute />;
}
