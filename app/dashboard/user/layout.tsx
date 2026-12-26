"use client";

import type { ReactNode } from "react";
import { AuthGate } from "@/components/auth/auth-guard";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default function UserDashboardLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGate roles={["user"]}>
      <DashboardShell role="user">{children}</DashboardShell>
    </AuthGate>
  );
}
