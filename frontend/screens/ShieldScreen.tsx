"use client";

import Link from "next/link";
import { useState } from "react";

import { AudioRecorder } from "@/components/AudioRecorder";
import { CallResult } from "@/components/CallResult";
import { MemberSelect } from "@/components/MemberSelect";
import { PagedList } from "@/components/PagedList";
import { StatusBadge, VERDICT_TONE } from "@/components/StatusBadge";
import { usePaged } from "@/components/usePaged";
import { headingClass, inlinePrimaryButtonClass, mutedClass, panelClass, shortDate } from "@/components/ui";
import { useServices } from "@/lib/apiContext";
import { useUiStore } from "@/store/uiStore";
import type { CallDetail, CallSummary } from "@/types/api";

/** Scam Shield: record or upload a suspicious call, get the verdict, and see past checks. */
export function ShieldScreen() {
  const { api, useFamily } = useServices();
  const members = useFamily((s) => s.members);
  const refresh = useFamily((s) => s.refresh);
  const notifyError = useUiStore((s) => s.notifyError);
  const history = usePaged<CallSummary>("/calls");
  const [memberId, setMemberId] = useState<number | null>(members[0]?.id ?? null);
  const [audio, setAudio] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<CallDetail | null>(null);
  const nameOf = (id: number) => members.find((m) => m.id === id)?.name ?? "Member";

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
      await refresh();
    } catch (err) {
      notifyError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
      <div className="flex flex-col gap-6">
        <section className={`${panelClass} flex flex-col gap-4`}>
          <h2 className={headingClass}>Check a call</h2>
          <p className={mutedClass}>Record the caller on speaker, or upload a recording. We check it for scam signs.</p>
          <MemberSelect members={members} value={memberId} onChange={setMemberId} />
          <AudioRecorder onAudio={setAudio} disabled={busy} />
          <button
            type="button"
            className={inlinePrimaryButtonClass}
            disabled={busy || !audio || memberId === null}
            onClick={() => void analyze()}
          >
            {busy ? "Listening…" : "Check this call"}
          </button>
        </section>
        {result && <CallResult call={result} />}
      </div>
      <PagedList
        title="Past checks"
        paged={history}
        empty="No calls checked yet."
        render={(c) => (
          <Link href={`/shield/${c.id}`} className="flex items-center justify-between hover:text-ember-300">
            <span>
              <span className="block">{nameOf(c.member_id)}</span>
              <span className={mutedClass}>{shortDate(c.created_at)}</span>
            </span>
            <StatusBadge tone={VERDICT_TONE[c.verdict]} label={c.verdict} />
          </Link>
        )}
      />
    </div>
  );
}
