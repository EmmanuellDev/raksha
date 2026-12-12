"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { SignedIn } from "@/components/SignedIn";
import { secondaryButtonClass } from "@/components/ui";
import { describeError } from "@/lib/describeError";
import { api, useAuthStore } from "@/lib/session";
import type { HealthStatus } from "@/types/api";

type Health = { kind: "loading" } | { kind: "ok"; health: HealthStatus } | { kind: "error"; message: string };

export default function Home() {
  return (
    <SignedIn useAuth={useAuthStore}>
      <Dashboard />
    </SignedIn>
  );
}

function Dashboard() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const family = useAuthStore((s) => s.family);
  const logout = useAuthStore((s) => s.logout);
  const [health, setHealth] = useState<Health>({ kind: "loading" });

  useEffect(() => {
    api
      .get<HealthStatus>("/health")
      .then((h) => setHealth({ kind: "ok", health: h }))
      .catch((err: unknown) => setHealth({ kind: "error", message: describeError(err) }));
  }, []);

  async function onLogout() {
    await logout().catch(() => undefined);
    router.replace("/login");
  }

  return (
    <main className="min-h-screen bg-ink-950">
      <header className="bg-dusk px-8 pb-6 pt-16">
        <div className="mx-auto flex max-w-3xl items-end justify-between">
          <div>
            <h1 className="font-mono text-4xl font-bold uppercase tracking-[0.08em]">Raksha</h1>
            <p className="mt-1 text-text-100/90">Namaskar, {user?.name}.</p>
          </div>
          <button type="button" onClick={onLogout} className={secondaryButtonClass}>
            Log out
          </button>
        </div>
      </header>
      <section className="mx-auto mt-8 grid max-w-3xl gap-4 px-8 sm:grid-cols-2">
        {family && (
          <div data-testid="family" className="rounded-xs border border-line-700 bg-ink-900 p-5">
            <p className="text-sm text-text-500">Family</p>
            <p className="mt-1 text-lg font-semibold">{family.name}</p>
            <p className="text-sm text-text-300">{family.district}</p>
          </div>
        )}
        {family && (
          <div className="rounded-xs border border-line-700 bg-ink-900 p-5">
            <p className="text-sm text-text-500">Safety score</p>
            <p className="mt-1 font-mono text-3xl text-ember-300">{family.safety_score}</p>
          </div>
        )}
      </section>
      <p data-testid="health" className="mx-auto mt-6 max-w-3xl px-8 text-sm text-text-500">
        {health.kind === "loading" && "Checking backend…"}
        {health.kind === "ok" && `Backend: ${health.health.status}, database: ${health.health.database}`}
        {health.kind === "error" && `Backend error: ${health.message}`}
      </p>
    </main>
  );
}
