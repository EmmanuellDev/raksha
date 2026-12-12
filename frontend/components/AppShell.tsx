"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, type ReactNode } from "react";

import { DuneCurve } from "@/components/DuneCurve";
import { rupees, secondaryButtonClass } from "@/components/ui";
import { useServices } from "@/lib/apiContext";
import { useAuthStore } from "@/lib/session";
import { useUiStore } from "@/store/uiStore";

export const NAV = [
  { href: "/", label: "Home" },
  { href: "/shield", label: "Scam Shield" },
  { href: "/cover", label: "Cover" },
  { href: "/wallet", label: "Wallet" },
  { href: "/family", label: "Family" },
] as const;

/** Hero header (family, safety score, wallet), the pill nav and the page. Loads the family once signed in. */
export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { useFamily } = useServices();
  const familyId = useAuthStore((s) => s.family?.id ?? null);
  const logout = useAuthStore((s) => s.logout);
  const family = useFamily((s) => s.family);
  const load = useFamily((s) => s.load);
  const notifyError = useUiStore((s) => s.notifyError);

  useEffect(() => {
    if (familyId !== null) load(familyId).catch(notifyError);
  }, [familyId, load, notifyError]);

  async function onLogout() {
    await logout().catch(() => undefined);
    router.replace("/login");
  }

  return (
    <div className="min-h-screen bg-ink-950">
      <header className="bg-dusk px-6 pb-12 pt-8">
        <div className="mx-auto flex max-w-5xl flex-wrap items-start justify-between gap-4">
          <Link href="/" className="flex items-center gap-3">
            <Image src="/logo.svg" alt="" width={40} height={40} priority />
            <span className="font-display text-3xl font-bold">Raksha</span>
          </Link>
          <div className="flex items-center gap-6">
            {family && (
              <dl className="flex gap-6 text-right">
                <div>
                  <dt className="text-xs text-text-100/80">{family.name}</dt>
                  <dd data-testid="safety-score" className="font-display text-lg">
                    Safety {family.safety_score}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-text-100/80">Wallet</dt>
                  <dd data-testid="wallet-balance" className="font-display text-lg">
                    {rupees(family.wallet_balance)}
                  </dd>
                </div>
              </dl>
            )}
            <button type="button" onClick={onLogout} className={secondaryButtonClass}>
              Log out
            </button>
          </div>
        </div>
        <DuneCurve />
      </header>
      <nav aria-label="Sections" className="mx-auto -mt-4 max-w-5xl px-6">
        <Suspense fallback={<NavPills pathname={null} />}>
          <CurrentNav />
        </Suspense>
      </nav>
      <main className="mx-auto max-w-5xl px-6 py-8">{children}</main>
    </div>
  );
}

/** The current path is only known at request time, so the highlighted nav streams in behind Suspense. */
function CurrentNav() {
  return <NavPills pathname={usePathname()} />;
}

function NavPills({ pathname }: { pathname: string | null }) {
  const active = (href: string) =>
    pathname !== null && (href === "/" ? pathname === "/" : pathname.startsWith(href));
  return (
    <ul className="inline-flex flex-wrap gap-1 rounded-xs border border-line-700 bg-ink-850 p-1">
      {NAV.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            aria-current={active(item.href) ? "page" : undefined}
            className={`block rounded-xs px-4 py-1.5 text-sm ${
              active(item.href) ? "bg-ink-800 text-text-100" : "text-text-300 hover:text-text-100"
            }`}
          >
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
