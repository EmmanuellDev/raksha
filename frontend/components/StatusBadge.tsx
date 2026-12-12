import type { PolicyStatus, Verdict, WalletTxType } from "@/types/api";

type Tone = "safe" | "warn" | "danger" | "info" | "muted";
const TONES: Record<Tone, string> = {
  safe: "border-safe-500 text-safe-500",
  warn: "border-warn-500 text-warn-500",
  danger: "border-danger-500 text-danger-500",
  info: "border-info-500 text-info-500",
  muted: "border-line-700 text-text-500",
};

export const VERDICT_TONE: Record<Verdict, Tone> = { scam: "danger", suspicious: "warn", safe: "safe" };
export const POLICY_TONE: Record<PolicyStatus, Tone> = {
  quoted: "info",
  active: "safe",
  paid: "safe",
  expired: "muted",
  refused: "danger",
};
export const TX_TONE: Record<WalletTxType, Tone> = { topup: "info", premium: "muted", payout: "safe" };

/** Status colour carries meaning only (scam, suspicious, safe, active...). */
export function StatusBadge({ tone, label }: { tone: Tone; label: string }) {
  return (
    <span className={`inline-block rounded-xs border px-2 py-0.5 font-display text-xs ${TONES[tone]}`}>{label}</span>
  );
}
