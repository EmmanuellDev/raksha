"use client";

import { useState, type FormEvent } from "react";

import { AudioPlayer } from "@/components/AudioPlayer";
import { PagedList } from "@/components/PagedList";
import { StatusBadge, TX_TONE } from "@/components/StatusBadge";
import { usePaged } from "@/components/usePaged";
import { order } from "@/components/dash/parts";
import { Icon, type IconName } from "@/components/shell/icons";
import { mutedClass, primaryButtonClass, rupees, shortDate } from "@/components/ui";
import { useServices } from "@/lib/apiContext";
import { useUiStore } from "@/store/uiStore";
import type { Balance, Payout, WalletTx } from "@/types/api";

const TX_LABEL = { topup: "Top-up", premium: "Premium", payout: "Payout" } as const;
const TX_ICON: Record<WalletTx["type"], IconName> = { topup: "plus", premium: "cover", payout: "wallet" };

/** The simulated wallet: a dusk balance card, the top-up, every transaction and every payout with its spoken notice. */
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
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="wallet-card dash-in flex flex-col justify-between gap-8 p-6" style={order(1)} aria-label="Balance">
        <div aria-hidden className="wallet-waves" />
        <header className="relative flex items-center justify-between">
          <span className="flex items-center gap-2 text-sm text-text-100">
            <Icon name="wallet" className="h-5 w-5" />Raksha wallet
          </span>
          <span className="dash-chip border-text-100/30 text-text-100">Simulated</span>
        </header>
        <div className="relative">
          <p className="text-sm text-text-100/80">Balance</p>
          <p className="font-display text-5xl text-text-100">{family ? rupees(family.wallet_balance) : "–"}</p>
        </div>
        <footer className="relative flex items-end justify-between text-sm text-text-100/80">
          <span>{family?.name}</span>
          <span>{family?.district}</span>
        </footer>
      </section>

      <form onSubmit={onTopup} className="dash-card dash-in shield-studio flex flex-col justify-between gap-4 p-6" style={order(2)}>
        <header>
          <h2 className="text-xl font-semibold text-text-100">Add money</h2>
          <p className={`${mutedClass} mt-1`}>Premiums come out of this wallet and payouts land in it. This is a demo wallet, so no real money moves.</p>
        </header>
        <label className="wallet-amount">
          <span className="sr-only">Top up (₹)</span>
          <span aria-hidden className="font-display text-3xl text-text-300">₹</span>
          <input aria-label="Top up (₹)" className="w-full bg-transparent font-display text-3xl text-text-100 placeholder:text-text-500 focus:outline-none"
            type="number" min={1} step={1} inputMode="numeric" placeholder="0" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </label>
        <button type="submit" className={`${primaryButtonClass} rounded-full`} disabled={busy || !valid}>
          {busy ? "Adding…" : "Add money"}
        </button>
      </form>

      <div className="dash-in" style={order(3)}>
        <PagedList
          title="Transactions"
          paged={transactions}
          empty="No transactions yet."
          render={(t) => (
            <div className="shield-row flex items-center gap-3">
              <span className={`wallet-tx ${t.amount < 0 ? "wallet-tx-out" : "wallet-tx-in"}`}><Icon name={TX_ICON[t.type]} className="h-4 w-4" /></span>
              <span className="flex-1">
                <span className="block text-sm text-text-100">{TX_LABEL[t.type]}</span>
                <span className={mutedClass}>{shortDate(t.created_at)}</span>
              </span>
              <span className={`font-semibold ${t.amount < 0 ? "text-text-300" : "text-safe-500"}`}>
                {t.amount < 0 ? "−" : "+"}
                {rupees(Math.abs(t.amount))}
              </span>
              <StatusBadge tone={TX_TONE[t.type]} label={t.type} />
            </div>
          )}
        />
      </div>
      <div className="dash-in" style={order(4)}>
        <PagedList
          title="Payouts"
          paged={payouts}
          empty="No payouts yet. They arrive here automatically when a trigger is met."
          render={(p) => (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <span className="wallet-tx wallet-tx-in"><Icon name="wallet" className="h-4 w-4" /></span>
                <span className="flex-1">
                  <span className="block font-semibold text-safe-500">+{rupees(p.amount)}</span>
                  <span className={mutedClass}>Policy #{p.policy_id} · {shortDate(p.created_at)}</span>
                </span>
              </div>
              {p.audio_file && <AudioPlayer file={p.audio_file} label="Payout notice" />}
            </div>
          )}
        />
      </div>
    </div>
  );
}
