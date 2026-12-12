"use client";

import type { ReactNode } from "react";

import { AuthGuard } from "@/components/AuthGuard";
import { useAuthStore } from "@/lib/session";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGuard useAuth={useAuthStore} loginPath="/login">
      {children}
    </AuthGuard>
  );
}
