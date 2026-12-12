"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { describeError } from "@/lib/describeError";
import { api, useAuthStore } from "@/lib/session";
import type { HealthStatus } from "@/types/api";

type Health = { kind: "loading" } | { kind: "ok"; health: HealthStatus } | { kind: "error"; message: string };

export default function Home() {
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
    <main className="min-h-screen flex flex-col items-center justify-center gap-4 p-8">
      <h1 className="text-4xl font-bold tracking-wider uppercase">Raksha</h1>
      <p>Namaskar, {user?.name}.</p>
      {family && (
        <p data-testid="family">
          {family.name} · {family.district} · safety score {family.safety_score}
        </p>
      )}
      <p data-testid="health" className="text-sm text-neutral-400">
        {health.kind === "loading" && "Checking backend…"}
        {health.kind === "ok" && `Backend: ${health.health.status}, database: ${health.health.database}`}
        {health.kind === "error" && `Backend error: ${health.message}`}
      </p>
      <button type="button" onClick={onLogout} className="rounded-sm bg-neutral-800 px-4 py-2">
        Log out
      </button>
    </main>
  );
}
