import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-sm flex flex-col gap-4">
        <h1 className="text-3xl font-bold tracking-wider uppercase text-center">Raksha</h1>
        {children}
      </div>
    </main>
  );
}
