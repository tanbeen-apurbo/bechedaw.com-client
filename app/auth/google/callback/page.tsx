"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { dashboardPathForUser, useAuth } from "@/context/auth-context";
import { useToast } from "@/context/toast-context";
import { clearToken, setToken } from "@/lib/api";
import { safeNextPath } from "@/lib/format";
import { buttonClasses } from "@/components/ui/button";
import { PageLoader } from "@/components/ui/spinner";

function GoogleCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next");
  const { refreshUser } = useAuth();
  const { success } = useToast();
  const [error, setError] = useState<string | null>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    const finish = async () => {
      const rawHash = window.location.hash.startsWith("#")
        ? window.location.hash.slice(1)
        : window.location.hash;
      const params = new URLSearchParams(rawHash);
      const token = params.get("token");

      if (!token) {
        setError("Google sign-in did not return a session token. Please try again.");
        return;
      }

      // Store the JWT and strip it from the address bar/history immediately.
      setToken(token);
      if (typeof window !== "undefined") {
        window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
      }

      try {
        const user = await refreshUser();
        if (!user) {
          clearToken();
          setError("We could not verify your Google session. Please try signing in again.");
          return;
        }
        success(`Welcome, ${user.name.split(" ")[0]}!`);
        router.replace(safeNextPath(nextParam, dashboardPathForUser(user)));
      } catch {
        clearToken();
        setError("We could not complete Google sign-in. Please try again.");
      }
    };

    void finish();
  }, [nextParam, refreshUser, router, success]);

  if (error) {
    return (
      <div className="container-page flex min-h-[60vh] items-center justify-center py-16">
        <div className="w-full max-w-md rounded-4xl border border-line bg-paper p-7 text-center shadow-card">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-danger-soft text-danger">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-display text-xl font-bold text-ink">Google sign-in failed</h1>
          <p className="mt-2 text-sm leading-6 text-muted">{error}</p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Link href="/login" className={buttonClasses({})}>
              Back to login
            </Link>
            <Link href="/" className={buttonClasses({ variant: "outline" })}>
              Go to home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <PageLoader label="Signing you in with Google…" />;
}

export default function GoogleCallbackPage() {
  return (
    <Suspense fallback={<PageLoader label="Signing you in with Google…" />}>
      <GoogleCallbackContent />
    </Suspense>
  );
}
