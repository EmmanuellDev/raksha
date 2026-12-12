"use client";

import Link from "next/link";
import { useState } from "react";

import { AudioRecorder } from "@/components/AudioRecorder";
import { CallResult } from "@/components/CallResult";
import { order } from "@/components/dash/parts";
import { PagedList } from "@/components/PagedList";
import { initials } from "@/components/shell/FamilyRail";
import { MemberPicker } from "@/components/shield/MemberPicker";
import { ShieldStats } from "@/components/shield/ShieldStats";
import { StatusBadge, VERDICT_TONE } from "@/components/StatusBadge";
import { usePaged } from "@/components/usePaged";
import { mutedClass, primaryButtonClass, shortDate } from "@/components/ui";
import { useServices } from "@/lib/apiContext";
import { useUiStore } from "@/store/uiStore";
import type { CallDetail, CallSummary } from "@/types/api";

const RISK_TEXT = { scam: "text-danger-500", suspicious: "text-warn-500", safe: "text-safe-500" } as const;

/** Scam Shield: totals, the call studio (who, record or upload, check), the verdict, and past checks. */
export function ShieldScreen() {
  const { api, useFamily } = useServices();
  const members = useFamily((s) => s.members);
  const refresh = useFamily((s) => s.refresh);
  const notifyError = useUiStore((s) => s.notifyError);
  const history = usePaged<CallSummary>("/calls");
  const [version, setVersion] = useState(0);
  const [memberId, setMemberId] = useState<number | null>(members[0]?.id ?? null);
  const [audio, setAudio] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<CallDetail | null>(null);
  const member = (id: number) => members.find((m) => m.id === id);

  async function analyze() {
    if (memberId === null || !audio) return;
    const form = new FormData();
    form.append("member_id", String(memberId));
    form.append("audio", audio, audio instanceof File ? audio.name : "recording.wav");
    setBusy(true);
    setResult(null);
    try {
      setResult(await api.postForm<CallDetail>("/calls/analyze", form));
      history.reload();
      setVersion((v) => v + 1);
      await refresh();
    } catch (err) {
      notifyError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <ShieldStats version={version} />
      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <div className="flex flex-col gap-4">
          <section className="dash-card dash-in shield-studio flex flex-col gap-5 p-6" style={order(5)}>
            <header>
              <h2 className="text-xl font-semibold text-text-100">Check a call</h2>
              <p className={`${mutedClass} mt-1`}>Put the caller on speaker and record, or upload a recording. Raksha listens for scam signs in Odia, Hindi or English.</p>
            </header>
            <Step n={1} title="Who was called?">
              <MemberPicker members={members} value={memberId} onChange={setMemberId} />
            </Step>
            <Step n={2} title="Let Raksha listen">
              <AudioRecorder large onAudio={setAudio} disabled={busy} />
            </Step>
            <Step n={3} title="Get the verdict">
              <button type="button" className={`${primaryButtonClass} rounded-full`} disabled={busy || !audio || memberId === null}
                onClick={() => void analyze()}>
                {busy ? <span className="inline-flex items-center gap-2"><span className="shield-dots" aria-hidden><i /><i /><i /></span>Listening…</span> : "Check this call"}
              </button>
            </Step>
          </section>
          {result && <CallResult call={result} />}
        </div>
        <div className="dash-in" style={order(6)}>
          <PagedList
            title="Past checks"
            paged={history}
            empty="No calls checked yet."
            render={(c) => {
              const m = member(c.member_id);
              return (
                <Link href={`/shield/${c.id}`} className="shield-row flex items-center gap-3">
                  <span className={`dash-avatar h-9 w-9 text-xs ${m?.role === "elder" ? "dash-avatar-elder" : "dash-avatar-earner"}`}>{initials(m?.name ?? "?")}</span>
                  <span className="flex-1">
                    <span className="block text-sm text-text-100">{m?.name ?? "Member"}</span>
                    <span className={mutedClass}>{shortDate(c.created_at)}</span>
                  </span>
                  <span className={`text-sm font-semibold ${RISK_TEXT[c.verdict]}`}>{Math.round(c.scam_probability * 100)}%</span>
                  <StatusBadge tone={VERDICT_TONE[c.verdict]} label={c.verdict} />
                </Link>
              );
            }}
          />
        </div>
      </div>
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4">
      <span className="shield-step" aria-hidden>{n}</span>
      <div className="flex flex-1 flex-col gap-3">
        <h3 className="text-sm font-semibold text-text-100">{title}</h3>
        {children}
      </div>
    </div>
  );
}
