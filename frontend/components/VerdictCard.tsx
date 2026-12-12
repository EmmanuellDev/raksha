import { StatusBadge, VERDICT_TONE } from "@/components/StatusBadge";
import type { Verdict } from "@/types/api";

const WORD: Record<Verdict, string> = { scam: "Scam", suspicious: "Suspicious", safe: "Safe" };
const BORDER: Record<Verdict, string> = {
  scam: "border-danger-500 text-danger-500",
  suspicious: "border-warn-500 text-warn-500",
  safe: "border-safe-500 text-safe-500",
};

const label = (scamType: string | null) => (scamType ? scamType.replaceAll("_", " ").toLowerCase() : null);

/** The big verdict word in pixel type, coloured by meaning, with the scam probability and type. */
export function VerdictCard({
  verdict,
  scamProbability,
  scamType,
}: {
  verdict: Verdict;
  scamProbability: number;
  scamType: string | null;
}) {
  return (
    <div data-testid="verdict" className={`@container rounded-3xl border-2 bg-ink-900 p-6 ${BORDER[verdict]}`}>
      {/* Sized to the card so the longest word (SUSPICIOUS) always fits. */}
      <p className="font-display text-[clamp(1.5rem,9cqw,3rem)] font-bold leading-tight">{WORD[verdict]}</p>
      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-text-300">
        <StatusBadge tone={VERDICT_TONE[verdict]} label={`${Math.round(scamProbability * 100)}% scam risk`} />
        {verdict !== "safe" && label(scamType) && <span>Looks like: {label(scamType)}</span>}
      </div>
    </div>
  );
}
