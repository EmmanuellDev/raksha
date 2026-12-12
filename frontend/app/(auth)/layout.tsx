import type { ReactNode } from "react";

import { LiquidPanel } from "@/components/auth/LiquidPanel";

/**
 * Login and signup share this card. On wide screens a dusk welcome panel fills one half and sweeps across, like
 * liquid, when you switch between the two pages (see LiquidPanel). On phones it is the compact dusk header.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-ink-950 p-6 md:p-10">
      <div aria-hidden className="auth-backdrop pointer-events-none absolute inset-0" />
      <h1 className="sr-only">Raksha</h1>
      <div className="group/auth relative w-full max-w-sm overflow-hidden rounded-xs border border-line-700 bg-ink-900 shadow-2xl shadow-ink-950 md:grid md:min-h-[600px] md:max-w-4xl md:grid-cols-2">
        <div aria-hidden className="bg-dusk flex h-24 items-end px-6 pb-3 md:hidden">
          <span className="font-display text-3xl font-bold text-text-100">Raksha</span>
        </div>
        <LiquidPanel />
        <div className="relative flex flex-col justify-center gap-5 p-6 md:col-start-2 md:row-start-1 md:p-12 md:signup-side:col-start-1">
          {children}
        </div>
      </div>
    </main>
  );
}
