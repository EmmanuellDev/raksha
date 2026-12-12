"use client";

import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";

import { AudioRecorder } from "@/components/AudioRecorder";
import { CoverStats } from "@/components/cover/CoverStats";
import { perilIcon, withPeril } from "@/components/cover/perils";
import { order } from "@/components/dash/parts";
import { DemoPanel } from "@/components/DemoPanel";
import { PagedList } from "@/components/PagedList";
import { Icon } from "@/components/shell/icons";
import { MemberPicker } from "@/components/shield/MemberPicker";
import { PERIL_LABEL, QuoteCard } from "@/components/QuoteCard";
import { POLICY_TONE, StatusBadge } from "@/components/StatusBadge";
import { usePaged } from "@/components/usePaged";
import { fieldClass, linkClass, mutedClass, primaryButtonClass, rupees } from "@/components/ui";
import { ApiError } from "@/lib/apiClient";
import { useServices } from "@/lib/apiContext";
import { useUiStore } from "@/store/uiStore";
import type { Policy, PolicyStatus } from "@/types/api";

const STATUSES: PolicyStatus[] = ["quoted", "active", "paid", "expired", "refused"];
const PERIL_CHIPS = ["cyclone", "heavy_rain", "heatwave", "scam"] as const;

/** Cover: totals, the three-step quote studio (who, what by voice or text, price), the quote with payment,
 *  the family's policies filtered by status, and the demo weather lab. */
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
  const [version, setVersion] = useState(0);
  const request = useRef<HTMLTextAreaElement>(null);
  const changed = () => {
    policies.reload();
    setVersion((v) => v + 1);
  };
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
      changed();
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
      changed();
      await refresh();
    } catch (err) {
      if (err instanceof ApiError && err.code === "INSUFFICIENT_WALLET_BALANCE") setLowBalance(true);
      notifyError(err);
    } finally {
      setBusy(false);
    }
  }

  async function onPaid() {
    changed();
    try {
      if (quote) setQuote(await api.get<Policy>(`/policies/${quote.id}`));
      await refresh();
    } catch (err) {
      notifyError(err);
    }
  }

  function pickPeril(peril: string) {
    setMode("text");
    setText((t) => withPeril(t, PERIL_LABEL[peril]));
    requestAnimationFrame(() => request.current?.focus());
  }

  return (
    <div className="flex flex-col gap-4">
      <CoverStats version={version} />
      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <div className="flex flex-col gap-4">
          <section className="dash-card dash-in shield-studio flex flex-col gap-5 p-6" style={order(5)}>
            <header>
              <h2 className="text-xl font-semibold text-text-100">Get cover</h2>
              <p className={`${mutedClass} mt-1`}>Weather cover pays out by itself when the reading is hit in your district. Ask in your own words, by voice or text.</p>
            </header>
            <Step n={1} title="Who is it for?">
              <MemberPicker members={members} value={memberId} onChange={setMemberId} />
            </Step>
            <Step n={2} title="What should it cover?">
              <div className="flex flex-wrap gap-2">
                {PERIL_CHIPS.map((p) => (
                  <button key={p} type="button" className="shield-member py-1.5 pl-2" onClick={() => pickPeril(p)}>
                    <span className="quote-peril h-7 w-7"><Icon name={perilIcon(p)} className="h-4 w-4" /></span>
                    <span className="text-sm text-text-100">{PERIL_LABEL[p]}</span>
                  </button>
                ))}
              </div>
              <div role="tablist" aria-label="How to ask" className="inline-flex w-fit gap-1 rounded-full border border-line-700 bg-ink-850 p-1">
                {(["text", "voice"] as const).map((m) => (
                  <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)}
                    className={`rounded-full px-4 py-1 text-sm transition-colors ${mode === m ? "bg-ember-500 font-semibold text-ink-950" : "text-text-300 hover:text-text-100"}`}>
                    {m === "text" ? "Type" : "Speak"}
                  </button>
                ))}
              </div>
              {mode === "text" ? (
                <label className="flex flex-col gap-1.5">
                  <span className="sr-only">Your request</span>
                  <textarea ref={request} className={`${fieldClass} min-h-24`} aria-label="Your request"
                    placeholder="e.g. 10000 cyclone cover, I earn 4000 a week" value={text} onChange={(e) => setText(e.target.value)} />
                  <span className="text-xs text-text-500">Say the risk, the cover amount and the weekly income.</span>
                </label>
              ) : (
                <AudioRecorder large onAudio={setAudio} disabled={busy} />
              )}
            </Step>
            <Step n={3} title="See your price">
              <button type="button" className={`${primaryButtonClass} rounded-full`} disabled={busy || !ready} onClick={askQuote}>
                {busy && !quote ? <span className="inline-flex items-center gap-2"><span className="shield-dots" aria-hidden><i /><i /><i /></span>Working out your price…</span> : "Get a quote"}
              </button>
            </Step>
          </section>
          {quote && (
            <div className="flex flex-col gap-3">
              <QuoteCard policy={quote} />
              {quote.status === "quoted" && (
                <button type="button" className="dash-cta justify-center py-3 text-base" disabled={busy} onClick={() => activate(quote)}>
                  Pay {rupees(quote.weekly_premium)} and start 7-day cover
                </button>
              )}
              {lowBalance && (
                <p className="text-sm text-warn-500">
                  Not enough in the wallet.{" "}
                  <Link href="/wallet" className={linkClass}>Top up</Link>
                </p>
              )}
            </div>
          )}
        </div>
        <div className="dash-in flex flex-col gap-4" style={order(6)}>
          <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
            {(["", ...STATUSES] as const).map((st) => (
              <button key={st || "all"} type="button" aria-pressed={status === st} onClick={() => setStatus(st)}
                className={`dash-chip capitalize ${status === st ? "cover-filter-on" : ""}`}>
                {st || "All"}
              </button>
            ))}
          </div>
          <PagedList
            title="Policies"
            paged={policies}
            empty="No policies yet."
            render={(p) => (
              <button type="button" className="shield-row flex w-full items-center gap-3 text-left" onClick={() => setQuote(p)}>
                <span className="quote-peril h-9 w-9"><Icon name={perilIcon(p.peril)} className="h-4 w-4" /></span>
                <span className="flex-1">
                  <span className="block text-sm text-text-100">{PERIL_LABEL[p.peril] ?? p.peril} · {rupees(p.coverage_amount)}</span>
                  <span className={mutedClass}>{p.status === "refused" ? "Refused" : `${rupees(p.weekly_premium)} a week`}</span>
                </span>
                <StatusBadge tone={POLICY_TONE[p.status]} label={p.status} />
              </button>
            )}
          />
          {family && <DemoPanel district={family.district} onPaid={() => void onPaid()} />}
        </div>
      </div>
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <div className="flex gap-4">
      <span className="shield-step" aria-hidden>{n}</span>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <h3 className="text-sm font-semibold text-text-100">{title}</h3>
        {children}
      </div>
    </div>
  );
}
