"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AuthGate } from "@/components/auth/auth-guard";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { useAuth } from "@/context/auth-context";
import { PageLoader } from "@/components/ui/spinner";

const SELLER_ROOT = "/dashboard/seller";

/**
 * Pending or rejected sellers may only see the seller overview page, which explains their
 * application status. Every other seller route requires an approved seller account.
 */
function SellerArea({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const approved = user?.role === "seller" && user.sellerStatus === "approved";
  const isSellerRoot = pathname === SELLER_ROOT;

  useEffect(() => {
    if (!approved && !isSellerRoot) {
      router.replace(SELLER_ROOT);
    }
  }, [approved, isSellerRoot, router]);

  if (!approved && !isSellerRoot) {
    return <PageLoader label="Redirecting to your seller overview…" />;
  }

  return <DashboardShell role="seller">{children}</DashboardShell>;
}

export default function SellerDashboardLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGate roles={["seller"]}>
      <SellerArea>{children}</SellerArea>
    </AuthGate>
  );
}
