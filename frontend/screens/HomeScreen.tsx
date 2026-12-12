"use client";

import Link from "next/link";

import { Card, RiskBars, StatTile, order } from "@/components/dash/parts";
import { heardIn } from "@/components/info/rules";
import { useRules } from "@/components/info/useRules";
import { PERIL_LABEL } from "@/components/QuoteCard";
import { initials } from "@/components/shell/FamilyRail";
import { Icon } from "@/components/shell/icons";
import { StatusBadge, VERDICT_TONE } from "@/components/StatusBadge";
import { usePaged } from "@/components/usePaged";
import { linkClass, mutedClass, rupees, shortDate } from "@/components/ui";
import { useServices } from "@/lib/apiContext";
import type { CallSummary, Payout, Policy } from "@/types/api";

/** Bento dashboard: four headline tiles, recent call risk, the call check, payouts, family, cover and calls. */
export function HomeScreen() {
  const { useFamily } = useServices();
  const { rules } = useRules();
  const family = useFamily((s) => s.family);
  const members = useFamily((s) => s.members);
  const active = usePaged<Policy>("/policies", "status=active");
  const calls = usePaged<CallSummary>("/calls");
  const payouts = usePaged<Payout>("/payouts");
  const scams = usePaged<CallSummary>("/calls", "verdict=scam");
  const quoted = usePaged<Policy>("/policies", "status=quoted");
  const paid = usePaged<Policy>("/policies", "status=paid");
  if (!family) return null;
  const total = (p: { data: { total: number } | null }) => p.data?.total ?? 0;

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <StatTile i={1} featured label="Safety score" value={String(family.safety_score)} href="/shield"
        hint="Rises each time a scam is caught; lowers premiums." />
      <StatTile i={2} label="Wallet" value={rupees(family.wallet_balance)} href="/wallet" hint="Top up or see payouts" />
      <StatTile i={3} label="Members" value={String(members.length)} href="/family"
        hint={members.length ? "Manage family" : "Add a member to start"} />
      <StatTile i={4} label="Active cover" value={String(active.data?.total ?? 0)} href="/cover"
        hint={`${total(paid)} paid out · ${total(quoted)} quotes waiting`} />

      <Card i={5} title="Recent call risk" more="/shield" className="md:col-span-2">
        {calls.data?.items.length ? (
          <>
            <RiskBars calls={calls.data.items} />
            <p className="flex flex-wrap gap-4 text-xs text-text-300">
              <Legend tone="dash-bar-scam" label="Scam" /><Legend tone="dash-bar-warn" label="Suspicious" />
              <Legend tone="dash-bar-safe" label="Safe" />
              <span className="ml-auto">{total(scams)} scams caught in {total(calls)} checks</span>
            </p>
          </>
        ) : (
          <p className={mutedClass}>No calls checked yet.</p>
        )}
      </Card>

      <section className="dash-card dash-in dash-glow flex flex-col justify-between gap-4 p-5" style={order(6)}>
        <div>
          <h2 className="font-semibold text-text-100">Got a strange call?</h2>
          <p className="mt-2 text-sm text-text-300">Record or upload it. Raksha listens for scam signs{rules && ` in ${heardIn(rules)}`} and warns the family.</p>
        </div>
        <Link href="/shield" className="dash-cta justify-center"><Icon name="phone" className="h-4 w-4" />Check a call</Link>
      </section>

      <Card i={7} title="Latest payouts" more="/wallet">
        {payouts.data?.items.length ? (
          <ul className="flex flex-col gap-3">
            {payouts.data.items.slice(0, 4).map((p) => (
              <li key={p.id} className="flex items-center justify-between">
                <span className="font-semibold text-safe-500">+{rupees(p.amount)}</span>
                <span className={mutedClass}>{shortDate(p.created_at)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className={mutedClass}>No payouts yet.</p>
        )}
      </Card>

      <Card i={8} title="Family" more="/family" className="md:col-span-2">
        {members.length ? (
          <ul className="flex flex-col gap-3">
            {members.slice(0, 4).map((m) => (
              <li key={m.id} className="flex items-center gap-3">
                <span className={`dash-avatar ${m.role === "elder" ? "dash-avatar-elder" : "dash-avatar-earner"}`}>{initials(m.name)}</span>
                <span className="flex-1">
                  <span className="block text-sm text-text-100">{m.name}</span>
                  <span className="block text-xs text-text-500">{m.occupation ?? (m.role === "elder" ? "Protected from scam calls" : "Earner")}</span>
                </span>
                <span className="dash-chip capitalize">{m.role}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className={mutedClass}>No members yet. <Link href="/family" className={linkClass}>Add one</Link></p>
        )}
      </Card>

      <Card i={9} title="Active cover" more="/cover">
        {active.data?.items.length ? (
          <ul className="flex flex-col gap-3">
            {active.data.items.slice(0, 3).map((p) => (
              <li key={p.id} className="flex justify-between text-sm">
                <span>{PERIL_LABEL[p.peril] ?? p.peril}</span>
                <span className="text-text-300">{rupees(p.coverage_amount)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className={mutedClass}>No active cover.</p>
        )}
      </Card>

      <Card i={10} title="Latest calls" more="/shield">
        {calls.data?.items.length ? (
          <ul className="flex flex-col gap-3">
            {calls.data.items.slice(0, 4).map((c) => (
              <li key={c.id}>
                <Link href={`/shield/${c.id}`} className="flex items-center justify-between">
                  <span className={mutedClass}>{shortDate(c.created_at)}</span>
                  <StatusBadge tone={VERDICT_TONE[c.verdict]} label={c.verdict} />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className={mutedClass}>No calls checked yet.</p>
        )}
      </Card>
    </div>
  );
}

function Legend({ tone, label }: { tone: string; label: string }) {
  return <span className="flex items-center gap-1.5"><span className={`dash-dot ${tone}`} />{label}</span>;
}
