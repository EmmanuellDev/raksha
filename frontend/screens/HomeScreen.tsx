"use client";

import Link from "next/link";

import { PERIL_LABEL } from "@/components/QuoteCard";
import { StatusBadge, VERDICT_TONE } from "@/components/StatusBadge";
import { usePaged } from "@/components/usePaged";
import { headingClass, linkClass, mutedClass, panelClass, rupees, shortDate } from "@/components/ui";
import { useServices } from "@/lib/apiContext";
import type { CallSummary, Payout, Policy } from "@/types/api";

/** At a glance: safety score, wallet, active cover, latest calls and payouts. */
export function HomeScreen() {
  const { useFamily } = useServices();
  const family = useFamily((s) => s.family);
  const members = useFamily((s) => s.members);
  const active = usePaged<Policy>("/policies", "status=active");
  const calls = usePaged<CallSummary>("/calls");
  const payouts = usePaged<Payout>("/payouts");
  if (!family) return null;

  return (
    <div className="grid gap-6 md:grid-cols-3">
      <Stat label="Safety score" value={String(family.safety_score)} hint="Rises each time a scam is caught; lowers premiums." />
      <Stat label="Wallet" value={rupees(family.wallet_balance)} hint={<Link href="/wallet" className={linkClass}>Top up or see payouts</Link>} />
      <Stat
        label="Members"
        value={String(members.length)}
        hint={<Link href="/family" className={linkClass}>{members.length ? "Manage family" : "Add a member to start"}</Link>}
      />
      <Card title="Active cover" more="/cover">
        {active.data?.items.length ? (
          active.data.items.slice(0, 3).map((p) => (
            <p key={p.id} className="flex justify-between">
              <span>{PERIL_LABEL[p.peril] ?? p.peril}</span>
              <span className="text-text-300">{rupees(p.coverage_amount)}</span>
            </p>
          ))
        ) : (
          <p className={mutedClass}>No active cover.</p>
        )}
      </Card>
      <Card title="Latest calls" more="/shield">
        {calls.data?.items.length ? (
          calls.data.items.slice(0, 3).map((c) => (
            <Link key={c.id} href={`/shield/${c.id}`} className="flex items-center justify-between">
              <span className={mutedClass}>{shortDate(c.created_at)}</span>
              <StatusBadge tone={VERDICT_TONE[c.verdict]} label={c.verdict} />
            </Link>
          ))
        ) : (
          <p className={mutedClass}>No calls checked yet.</p>
        )}
      </Card>
      <Card title="Latest payouts" more="/wallet">
        {payouts.data?.items.length ? (
          payouts.data.items.slice(0, 3).map((p) => (
            <p key={p.id} className="flex justify-between">
              <span className="text-safe-500">+{rupees(p.amount)}</span>
              <span className={mutedClass}>{shortDate(p.created_at)}</span>
            </p>
          ))
        ) : (
          <p className={mutedClass}>No payouts yet.</p>
        )}
      </Card>
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint: React.ReactNode }) {
  return (
    <div className={panelClass}>
      <p className={mutedClass}>{label}</p>
      <p className="mt-1 font-display text-3xl">{value}</p>
      <div className="mt-2 text-sm text-text-300">{hint}</div>
    </div>
  );
}

function Card({ title, more, children }: { title: string; more: string; children: React.ReactNode }) {
  return (
    <section className={`${panelClass} flex flex-col gap-3`}>
      <header className="flex items-center justify-between">
        <h2 className={headingClass}>{title}</h2>
        <Link href={more} className={`${linkClass} text-sm`}>
          See all
        </Link>
      </header>
      {children}
    </section>
  );
}
