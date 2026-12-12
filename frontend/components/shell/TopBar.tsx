"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useSyncExternalStore } from "react";

import { Icon } from "@/components/shell/icons";
import { titleFor } from "@/components/shell/nav";
import { rupees } from "@/components/ui";
import type { FamilyWithWallet } from "@/types/api";

export function greetingFor(hour: number): string {
  if (hour < 5) return "Good night";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

const noSubscribe = () => () => undefined;

/** Greeting, page title, the family's safety and wallet pills, and the main action. */
export function TopBar({ family, onLogout }: { family: FamilyWithWallet | null; onLogout: () => void }) {
  // The hour is only known in the browser; the server renders a neutral greeting.
  const greeting = useSyncExternalStore(noSubscribe, () => greetingFor(new Date().getHours()), () => "Namaskar");
  const bar = useRef<HTMLElement>(null);
  // Publishes the bar's height as --topbar-h so things pinned below it (e.g. the Info topics) sit just under it.
  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    const root = document.documentElement;
    const observer = new ResizeObserver(() => root.style.setProperty("--topbar-h", `${el.offsetHeight}px`));
    observer.observe(el);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--topbar-h");
    };
  }, []);
  const today = useSyncExternalStore(noSubscribe,
    () => new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" }), () => "");
  return (
    // The wrapper pins the bar and paints the same dusk wash behind it (clipped to the wrapper), so the page
    // scrolling up disappears under the strip above the bar instead of showing through the gap.
    <div className="dash-topbar-wrap sticky top-0 z-20 -mt-4 pt-4">
      <div aria-hidden className="dash-topbar-backdrop"><div className="dash-wash" /></div>
    <header ref={bar} data-topbar className="dash-glass dash-in dash-topbar relative flex flex-wrap items-center justify-between gap-4 rounded-3xl px-6 py-4" style={{ "--i": 0 } as React.CSSProperties}>
      <div>
        <p className="text-sm text-text-300">
          {greeting}, <span className="font-semibold text-text-100">{family?.name ?? "family"}</span>
        </p>
        <h1 className="font-display mt-1 text-2xl text-text-100 md:text-3xl">
          <Suspense fallback="Raksha"><PageTitle /></Suspense>
        </h1>
        <p className="mt-1 text-xs text-text-500">{[today, family?.district].filter(Boolean).join(" · ")}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {family && (
          <>
            <span data-testid="safety-score" className="dash-pill"><Icon name="shield" className="h-4 w-4 text-ember-300" />Safety {family.safety_score}</span>
            <span data-testid="wallet-balance" className="dash-pill"><Icon name="wallet" className="h-4 w-4 text-ember-300" />{rupees(family.wallet_balance)}</span>
          </>
        )}
        <Link href="/shield" className="dash-cta"><Icon name="phone" className="h-4 w-4" />Check a call</Link>
        <button type="button" onClick={onLogout} className="dash-pill lg:hidden" aria-label="Log out"><Icon name="logout" className="h-4 w-4" /></button>
      </div>
    </header>
    </div>
  );
}

function PageTitle() {
  return <>{titleFor(usePathname())}</>;
}
