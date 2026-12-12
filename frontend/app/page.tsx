"use client";

import { useEffect, useState } from "react";

import { ApiError, createApiClient } from "@/lib/apiClient";
import { loadConfig } from "@/lib/config";
import type { HealthStatus } from "@/types/api";

type State = { kind: "loading" } | { kind: "ok"; health: HealthStatus } | { kind: "error"; message: string };

export default function Home() {
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    const api = createApiClient(loadConfig().apiBaseUrl);
    api
      .get<HealthStatus>("/health")
      .then((health) => setState({ kind: "ok", health }))
      .catch((err: unknown) =>
        setState({ kind: "error", message: err instanceof ApiError ? err.message : String(err) }),
      );
  }, []);

  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-4 p-8">
      <h1 className="text-4xl font-bold tracking-wider uppercase">Raksha</h1>
      <p>Voice-first financial safety net for Odisha families.</p>
      <p data-testid="health">
        {state.kind === "loading" && "Checking backend…"}
        {state.kind === "ok" && `Backend: ${state.health.status}, database: ${state.health.database}`}
        {state.kind === "error" && `Backend error: ${state.message}`}
      </p>
    </main>
  );
}
