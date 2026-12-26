"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { RefreshCw, ShieldAlert } from "lucide-react";
import { dashboardPathForUser, useAuth } from "@/context/auth-context";
import type { UserRole } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { PageLoader } from "@/components/ui/spinner";

interface AuthGateProps {
  /** Roles allowed to view the wrapped content. Omit to allow any signed-in user. */
  roles?: UserRole[];
  children: ReactNode;
}

/**
 * Client-side route guard for dashboard pages. It is a usability layer only —
 * every API call is still authorized server-side using the live user record.
 */
export function AuthGate({ roles, children }: AuthGateProps) {
  const { user, loading, authError, refreshUser } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const roleAllowed = !roles || (user ? roles.includes(user.role) : false);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      // A network/server error keeps the token; wait for the user to retry instead of logging out.
      if (authError) return;
      const next = `${pathname}${typeof window !== "undefined" ? window.location.search : ""}`;
      router.replace(`/login?next=${encodeURIComponent(next)}`);
      return;
    }
    if (!roleAllowed) {
      router.replace(dashboardPathForUser(user));
    }
  }, [authError, loading, pathname, roleAllowed, router, user]);

  if (loading) {
    return <PageLoader label="Checking your session…" />;
  }

  if (!user) {
    if (authError) {
      return (
        <div className="container-page flex min-h-[55vh] items-center justify-center py-16">
          <div className="w-full max-w-md rounded-3xl border border-line bg-paper p-7 text-center shadow-card">
            <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft text-accent-dark">
              <ShieldAlert className="h-7 w-7" aria-hidden="true" />
            </span>
            <h1 className="font-display text-xl font-bold text-ink">We could not verify your session</h1>
            <p className="mt-2 text-sm leading-6 text-muted">
              {authError} You are still signed in — check your connection and try again.
            </p>
            <Button className="mt-5" onClick={() => void refreshUser()}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Try again
            </Button>
          </div>
        </div>
      );
    }
    return <PageLoader label="Redirecting to login…" />;
  }

  if (!roleAllowed) {
    return <PageLoader label="Redirecting to your dashboard…" />;
  }

  return <>{children}</>;
}
