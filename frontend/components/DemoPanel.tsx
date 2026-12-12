"use client";

import { useState } from "react";

import { PERIL_LABEL } from "@/components/QuoteCard";
import { fieldClass, headingClass, labelClass, mutedClass, rupees, secondaryButtonClass } from "@/components/ui";
import { ApiError } from "@/lib/apiClient";
import { useServices } from "@/lib/apiContext";
import { useUiStore } from "@/store/uiStore";
import type { TriggerResult } from "@/types/api";

const PERILS = ["cyclone", "heavy_rain", "heatwave"] as const;

/** Demo only: fakes a weather reading in the family's district so a payout can be shown live.
 *  Disappears when the backend has simulation turned off. */
export function DemoPanel({ district, onPaid }: { district: string; onPaid: () => void }) {
  const { api } = useServices();
  const notifyError = useUiStore((s) => s.notifyError);
  const [peril, setPeril] = useState<(typeof PERILS)[number]>("cyclone");
  const [busy, setBusy] = useState(false);
  const [disabled, setDisabled] = useState(false);
  const [result, setResult] = useState<TriggerResult | null>(null);

  async function simulate() {
    setBusy(true);
    try {
      const r = await api.post<TriggerResult>("/triggers/simulate", { district, peril });
      setResult(r);
      if (r.payouts.length > 0) onPaid();
    } catch (err) {
      if (err instanceof ApiError && err.code === "TRIGGER_SIMULATION_DISABLED") setDisabled(true);
      else notifyError(err);
    } finally {
      setBusy(false);
    }
  }

  if (disabled) return null;
  const paid = result?.payouts.reduce((sum, p) => sum + p.amount, 0) ?? 0;
  return (
    <section data-testid="demo-panel" className="flex flex-col gap-3 rounded-3xl border border-dashed border-info-500 p-5">
      <h2 className={headingClass}>Demo: simulate weather</h2>
      <p className={mutedClass}>Pretend the trigger reading is hit in {district} today. Real cover uses Open-Meteo.</p>
      <label className="flex flex-col gap-1.5">
        <span className={labelClass}>Event</span>
        <select className={fieldClass} value={peril} onChange={(e) => setPeril(e.target.value as typeof peril)}>
          {PERILS.map((p) => (
            <option key={p} value={p}>
              {PERIL_LABEL[p]}
            </option>
          ))}
        </select>
      </label>
      <button type="button" className={secondaryButtonClass} disabled={busy} onClick={() => void simulate()}>
        {busy ? "Simulating…" : `Simulate ${PERIL_LABEL[peril].toLowerCase()}`}
      </button>
      {result && (
        <p role="status" className="text-sm text-text-300">
          {result.value} {result.unit} recorded (trigger {result.threshold} {result.unit}).{" "}
          {result.payouts.length > 0
            ? `Paid ${rupees(paid)} to ${result.payouts.length} ${result.payouts.length === 1 ? "policy" : "policies"}.`
            : "No active cover here for this event, so nothing was paid."}
        </p>
      )}
    </section>
  );
}
