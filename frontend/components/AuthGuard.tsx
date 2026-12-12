"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import type { AuthState } from "@/store/authStore";

interface AuthGuardProps {
  useAuth: <T>(selector: (s: AuthState) => T) => T;
  loginPath: string;
  children: ReactNode;
}

/** Restores the session from the refresh cookie, then shows children or sends the user to the login page. */
export function AuthGuard({ useAuth, loginPath, children }: AuthGuardProps) {
  const router = useRouter();
  const status = useAuth((s) => s.status);
  const bootstrap = useAuth((s) => s.bootstrap);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  useEffect(() => {
    if (status === "anonymous") router.replace(loginPath);
  }, [status, router, loginPath]);

  if (status !== "authenticated") {
    return <p className="p-8 text-neutral-400">Checking your session…</p>;
  }
  return <>{children}</>;
}
