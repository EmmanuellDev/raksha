import { AudioPlayer } from "@/components/AudioPlayer";
import { RegionalText } from "@/components/RegionalText";
import { POLICY_TONE, StatusBadge } from "@/components/StatusBadge";
import { rupees } from "@/components/ui";
import type { Policy, RefusalReason } from "@/types/api";

export const REFUSAL_TEXT: Record<RefusalReason, string> = {
  REGION_NOT_SERVED: "We don't offer cover in this district yet.",
  PERIL_NOT_COVERED: "We don't cover this risk.",
  DUPLICATE_ACTIVE_POLICY: "This member already has active cover for this risk.",
  OVER_INSURED: "The cover asked for is more than four weeks of income.",
  UNAFFORDABLE: "The premium would be too large a share of weekly income.",
  EVENT_IMMINENT: "The forecast already shows this event coming, so it can't be insured now.",
};

export const PERIL_LABEL: Record<string, string> = {
  cyclone: "Cyclone",
  heavy_rain: "Heavy rain",
  heatwave: "Heatwave",
  scam: "Scam loss",
};

/** A quote (premium, discount, cover, trigger) or a refusal in plain words, with the message in the family's language. */
export function QuoteCard({ policy, playAudio = true }: { policy: Policy; playAudio?: boolean }) {
  const refused = policy.status === "refused";
  const trigger = policy.trigger_threshold;
  return (
    <article data-testid="quote" className="flex flex-col gap-4 rounded-xs border border-line-700 bg-ink-900 p-5">
      <header className="flex items-center justify-between">
        <h3 className="font-display text-lg">{PERIL_LABEL[policy.peril] ?? policy.peril} cover</h3>
        <StatusBadge tone={POLICY_TONE[policy.status]} label={policy.status} />
      </header>
      {refused ? (
        <p className="text-danger-500">
          {policy.refusal_reason ? REFUSAL_TEXT[policy.refusal_reason] : "This cover can't be offered."}
        </p>
      ) : (
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Fact label="Weekly premium" value={rupees(policy.weekly_premium)} strong />
          <Fact label="Cover" value={rupees(policy.coverage_amount)} />
          <Fact label="Safety discount" value={`${policy.discount_pct}%`} />
          <Fact
            label="Pays when"
            value={trigger.threshold !== undefined ? `≥ ${trigger.threshold} ${trigger.unit ?? ""}` : "Scam loss"}
          />
        </dl>
      )}
      <RegionalText className="text-text-300">{policy.quote_text}</RegionalText>
      {playAudio && policy.audio_file && <AudioPlayer file={policy.audio_file} label="Spoken quote" />}
    </article>
  );
}

function Fact({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div>
      <dt className="text-xs text-text-500">{label}</dt>
      <dd className={strong ? "text-xl font-semibold text-ember-300" : "text-text-100"}>{value}</dd>
    </div>
  );
}
