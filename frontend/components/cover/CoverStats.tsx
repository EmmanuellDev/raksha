"use client";

import { StatTile } from "@/components/dash/parts";
import { usePaged } from "@/components/usePaged";
import type { Policy } from "@/types/api";

/** Family-wide policy totals by status (counted by the API). `version` reloads them after a change. */
export function CoverStats({ version }: { version: number }) {
  const active = usePaged<Policy>("/policies", `status=active&v=${version}`);
  const quoted = usePaged<Policy>("/policies", `status=quoted&v=${version}`);
  const paid = usePaged<Policy>("/policies", `status=paid&v=${version}`);
  const refused = usePaged<Policy>("/policies", `status=refused&v=${version}`);
  const count = (p: typeof active) => String(p.data?.total ?? "–");
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatTile i={1} featured label="Active cover" value={count(active)} hint="Protecting income this week." />
      <StatTile i={2} label="Paid out" value={count(paid)} hint="Policies that paid when the weather hit." />
      <StatTile i={3} label="Quotes waiting" value={count(quoted)} hint="Pay from the wallet to start cover." />
      <StatTile i={4} label="Refused" value={count(refused)} hint="With the reason in plain words." />
    </div>
  );
}
