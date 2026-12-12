"use client";

import { useState } from "react";

import { perilIcon } from "@/components/cover/perils";
import { PERIL_LABEL } from "@/components/QuoteCard";
import { Icon } from "@/components/shell/icons";
import { mutedClass, rupees, secondaryButtonClass } from "@/components/ui";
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
    <section data-testid="demo-panel" className="dash-card demo-lab flex flex-col gap-4 p-5">
      <header className="flex items-center justify-between gap-2">
        <h2 className="font-semibold text-text-100">Weather lab</h2>
        <span className="dash-chip">Demo</span>
      </header>
      <p className={mutedClass}>Pretend the trigger reading is hit in {district} today. Real cover uses WeatherAPI.com forecasts.</p>
      <div role="radiogroup" aria-label="Event" className="grid grid-cols-3 gap-2">
        {PERILS.map((p) => (
          <button key={p} type="button" role="radio" aria-checked={peril === p} onClick={() => setPeril(p)}
            className={`demo-peril ${peril === p ? "demo-peril-on" : ""}`}>
            <Icon name={perilIcon(p)} className="h-6 w-6" />
            <span className="text-xs">{PERIL_LABEL[p]}</span>
          </button>
        ))}
      </div>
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
