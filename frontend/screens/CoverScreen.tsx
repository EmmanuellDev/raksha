"use client";

import Link from "next/link";
import { useState } from "react";

import { AudioRecorder } from "@/components/AudioRecorder";
import { DemoPanel } from "@/components/DemoPanel";
import { MemberSelect } from "@/components/MemberSelect";
import { PagedList } from "@/components/PagedList";
import { PERIL_LABEL, QuoteCard } from "@/components/QuoteCard";
import { POLICY_TONE, StatusBadge } from "@/components/StatusBadge";
import { usePaged } from "@/components/usePaged";
import {
  fieldClass,
  headingClass,
  inlinePrimaryButtonClass,
  labelClass,
  linkClass,
  mutedClass,
  panelClass,
  rupees,
} from "@/components/ui";
import { ApiError } from "@/lib/apiClient";
import { useServices } from "@/lib/apiContext";
import { useUiStore } from "@/store/uiStore";
import type { Policy, PolicyStatus } from "@/types/api";

const STATUSES: PolicyStatus[] = ["quoted", "active", "paid", "expired", "refused"];

/** Cover: ask by voice or text, see the quote or refusal, pay from the wallet; list of the family's policies. */
export function CoverScreen() {
  const { api, useFamily } = useServices();
  const family = useFamily((s) => s.family);
  const members = useFamily((s) => s.members);
  const refresh = useFamily((s) => s.refresh);
  const notify = useUiStore((s) => s.notify);
  const notifyError = useUiStore((s) => s.notifyError);
  const [memberId, setMemberId] = useState<number | null>(members[0]?.id ?? null);
  const [mode, setMode] = useState<"text" | "voice">("text");
  const [text, setText] = useState("");
  const [audio, setAudio] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const [quote, setQuote] = useState<Policy | null>(null);
  const [lowBalance, setLowBalance] = useState(false);
  const [status, setStatus] = useState<PolicyStatus | "">("");
  const policies = usePaged<Policy>("/policies", status ? `status=${status}` : "");

  const ready = memberId !== null && (mode === "text" ? text.trim().length > 0 : audio !== null);

  async function askQuote() {
    if (!ready || memberId === null) return;
    const form = new FormData();
    form.append("member_id", String(memberId));
    if (mode === "text") form.append("text", text.trim());
    else if (audio) form.append("audio", audio, audio instanceof File ? audio.name : "request.wav");
    setBusy(true);
    setQuote(null);
    setLowBalance(false);
    try {
      setQuote(await api.postForm<Policy>("/policies/quote", form));
      policies.reload();
    } catch (err) {
      notifyError(err);
    } finally {
      setBusy(false);
    }
  }

  async function activate(policy: Policy) {
    setBusy(true);
    try {
      setQuote(await api.post<Policy>(`/policies/${policy.id}/activate`));
      notify("success", `Cover active. ${rupees(policy.weekly_premium)} paid from the wallet.`);
      policies.reload();
      await refresh();
    } catch (err) {
      if (err instanceof ApiError && err.code === "INSUFFICIENT_WALLET_BALANCE") setLowBalance(true);
      notifyError(err);
    } finally {
      setBusy(false);
    }
  }

  async function onPaid() {
    policies.reload();
    try {
      if (quote) setQuote(await api.get<Policy>(`/policies/${quote.id}`));
      await refresh();
    } catch (err) {
      notifyError(err);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
      <div className="flex flex-col gap-6">
        <section className={`${panelClass} flex flex-col gap-4`}>
          <h2 className={headingClass}>Get cover</h2>
          <p className={mutedClass}>
            Say or type what to insure against (cyclone, heavy rain, heatwave or scam loss), the cover amount and your
            weekly income.
          </p>
          <MemberSelect members={members} value={memberId} onChange={setMemberId} />
          <div role="tablist" className="inline-flex w-fit gap-1 rounded-full border border-line-700 bg-ink-850 p-1">
            {(["text", "voice"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => setMode(m)}
                className={`rounded-full px-4 py-1 text-sm ${mode === m ? "bg-ember-500 font-semibold text-ink-950" : "text-text-300"}`}
              >
                {m === "text" ? "Type" : "Speak"}
              </button>
            ))}
          </div>
          {mode === "text" ? (
            <label className="flex flex-col gap-1.5">
              <span className={labelClass}>Your request</span>
              <textarea
                className={`${fieldClass} min-h-24`}
                placeholder="e.g. 10000 cyclone cover, I earn 4000 a week"
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </label>
          ) : (
            <AudioRecorder onAudio={setAudio} disabled={busy} />
          )}
          <button type="button" className={inlinePrimaryButtonClass} disabled={busy || !ready} onClick={askQuote}>
            {busy && !quote ? "Working out your price…" : "Get a quote"}
          </button>
        </section>
        {quote && (
          <div className="flex flex-col gap-3">
            <QuoteCard policy={quote} />
            {quote.status === "quoted" && (
              <button type="button" className={inlinePrimaryButtonClass} disabled={busy} onClick={() => activate(quote)}>
                Pay {rupees(quote.weekly_premium)} and start 7-day cover
              </button>
            )}
            {lowBalance && (
              <p className="text-sm text-warn-500">
                Not enough in the wallet.{" "}
                <Link href="/wallet" className={linkClass}>
                  Top up
                </Link>
              </p>
            )}
          </div>
        )}
      </div>
      <div className="flex flex-col gap-6">
        <label className="flex flex-col gap-1.5">
          <span className={labelClass}>Show</span>
          <select className={fieldClass} value={status} onChange={(e) => setStatus(e.target.value as PolicyStatus | "")}>
            <option value="">All policies</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s[0].toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>
        </label>
        <PagedList
          title="Policies"
          paged={policies}
          empty="No policies yet."
          render={(p) => (
            <button type="button" className="flex w-full items-center justify-between text-left" onClick={() => setQuote(p)}>
              <span>
                <span className="block">
                  {PERIL_LABEL[p.peril] ?? p.peril} · {rupees(p.coverage_amount)}
                </span>
                <span className={mutedClass}>
                  {p.status === "refused" ? "Refused" : `${rupees(p.weekly_premium)} a week`}
                </span>
              </span>
              <StatusBadge tone={POLICY_TONE[p.status]} label={p.status} />
            </button>
          )}
        />
        {family && <DemoPanel district={family.district} onPaid={() => void onPaid()} />}
      </div>
    </div>
  );
}
