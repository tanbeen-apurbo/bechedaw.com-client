"use client";

import type { ReactNode } from "react";
import { AuthGate } from "@/components/auth/auth-guard";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default function AdminDashboardLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGate roles={["admin"]}>
      <DashboardShell role="admin">{children}</DashboardShell>
    </AuthGate>
  );
}
