"use client";

import { StatTile } from "@/components/dash/parts";
import { usePaged } from "@/components/usePaged";
import type { CallSummary } from "@/types/api";

/** Family-wide totals: every check, and how many came back scam, suspicious or safe (counted by the API). */
export function ShieldStats({ version }: { version: number }) {
  const all = usePaged<CallSummary>("/calls", `v=${version}`);
  const scam = usePaged<CallSummary>("/calls", `verdict=scam&v=${version}`);
  const suspicious = usePaged<CallSummary>("/calls", `verdict=suspicious&v=${version}`);
  const safe = usePaged<CallSummary>("/calls", `verdict=safe&v=${version}`);
  const count = (p: typeof all) => String(p.data?.total ?? "–");
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatTile i={1} featured label="Scams caught" value={count(scam)} hint="Each one raised the family's safety score." />
      <StatTile i={2} label="Calls checked" value={count(all)} hint="Every recording the family sent in." />
      <StatTile i={3} label="Suspicious" value={count(suspicious)} hint="Worth a second look before acting." />
      <StatTile i={4} label="Safe" value={count(safe)} hint="No scam signs heard." />
    </div>
  );
}
