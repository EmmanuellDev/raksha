import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen flex items-center justify-center bg-ink-950 p-6">
      <div className="w-full max-w-sm overflow-hidden rounded-xs border border-line-700 bg-ink-900">
        <div className="bg-dusk flex h-24 items-end px-6 pb-3">
          <h1 className="font-display text-3xl font-bold text-text-100">Raksha</h1>
        </div>
        <div className="flex flex-col gap-5 p-6">{children}</div>
      </div>
    </main>
  );
}
