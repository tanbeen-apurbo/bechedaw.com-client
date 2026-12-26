"use client";

import type { ReactNode } from "react";
import { AuthGate } from "@/components/auth/auth-guard";

/** Any signed-in role may enter /dashboard; nested layouts and pages enforce role-specific access. */
export default function DashboardRootLayout({ children }: { children: ReactNode }) {
  return <AuthGate>{children}</AuthGate>;
}
