"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { dashboardPathForUser, useAuth } from "@/context/auth-context";
import { PageLoader } from "@/components/ui/spinner";

export default function DashboardIndexPage() {
  const router = useRouter();
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;
    router.replace(dashboardPathForUser(user));
  }, [router, user]);

  return <PageLoader label="Opening your dashboard…" />;
}
