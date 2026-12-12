"use client";

import { useState, type FormEvent } from "react";

import { AudioPlayer } from "@/components/AudioPlayer";
import { PagedList } from "@/components/PagedList";
import { StatusBadge, TX_TONE } from "@/components/StatusBadge";
import { usePaged } from "@/components/usePaged";
import {
  fieldClass,
  headingClass,
  inlinePrimaryButtonClass,
  labelClass,
  mutedClass,
  panelClass,
  rupees,
  shortDate,
} from "@/components/ui";
import { useServices } from "@/lib/apiContext";
import { useUiStore } from "@/store/uiStore";
import type { Balance, Payout, WalletTx } from "@/types/api";

const TX_LABEL = { topup: "Top-up", premium: "Premium", payout: "Payout" } as const;

/** The simulated wallet: balance, top-up, every transaction and every payout with its spoken notice. */
export function WalletScreen() {
  const { api, useFamily } = useServices();
  const family = useFamily((s) => s.family);
  const refresh = useFamily((s) => s.refresh);
  const notify = useUiStore((s) => s.notify);
  const notifyError = useUiStore((s) => s.notifyError);
  const transactions = usePaged<WalletTx>(family ? `/wallet/${family.id}/transactions` : null);
  const payouts = usePaged<Payout>("/payouts");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);

  async function onTopup(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const result = await api.post<Balance>("/wallet/topup", { amount: Number(amount) });
      notify("success", `Added ${rupees(Number(amount))}. Balance ${rupees(result.balance)}.`);
      setAmount("");
      transactions.reload();
      await refresh();
    } catch (err) {
      notifyError(err);
    } finally {
      setBusy(false);
    }
  }

  const valid = Number.isInteger(Number(amount)) && Number(amount) > 0;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form onSubmit={onTopup} className={`${panelClass} flex flex-col gap-4 lg:col-span-2`}>
        <h2 className={headingClass}>Balance {family && rupees(family.wallet_balance)}</h2>
        <p className={mutedClass}>A simulated wallet for the demo: premiums come out of it and payouts go into it.</p>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1.5">
            <span className={labelClass}>Top up (₹)</span>
            <input
              className={fieldClass}
              type="number"
              min={1}
              step={1}
              inputMode="numeric"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </label>
          <button type="submit" className={inlinePrimaryButtonClass} disabled={busy || !valid}>
            {busy ? "Adding…" : "Add money"}
          </button>
        </div>
      </form>
      <PagedList
        title="Transactions"
        paged={transactions}
        empty="No transactions yet."
        render={(t) => (
          <div className="flex items-center justify-between">
            <span>
              <span className="block">{TX_LABEL[t.type]}</span>
              <span className={mutedClass}>{shortDate(t.created_at)}</span>
            </span>
            <span className="flex items-center gap-3">
              <span className={t.amount < 0 ? "text-text-300" : "text-safe-500"}>
                {t.amount < 0 ? "−" : "+"}
                {rupees(Math.abs(t.amount))}
              </span>
              <StatusBadge tone={TX_TONE[t.type]} label={t.type} />
            </span>
          </div>
        )}
      />
      <PagedList
        title="Payouts"
        paged={payouts}
        empty="No payouts yet. They arrive here automatically when a trigger is met."
        render={(p) => (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-display text-safe-500">+{rupees(p.amount)}</span>
              <span className={mutedClass}>
                Policy #{p.policy_id} · {shortDate(p.created_at)}
              </span>
            </div>
            {p.audio_file && <AudioPlayer file={p.audio_file} label="Payout notice" />}
          </div>
        )}
      />
    </div>
  );
}
