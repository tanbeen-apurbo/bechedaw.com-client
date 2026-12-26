"use client";

import { useAuth } from "@/context/auth-context";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { ProfileForm } from "@/components/dashboard/profile-form";

export default function SharedProfilePage() {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <DashboardShell role={user.role}>
      <ProfileForm role={user.role} />
    </DashboardShell>
  );
}
