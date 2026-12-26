import type { Metadata } from "next";
import Link from "next/link";
import { Home, LogIn, ShieldAlert } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Access denied",
  description: "You do not have permission to view this page on Bechedaw.com.",
};

export default function UnauthorizedPage() {
  return (
    <div className="container-page flex min-h-[60vh] items-center justify-center py-14">
      <div className="w-full max-w-lg rounded-4xl border border-line bg-paper p-8 text-center shadow-card sm:p-10">
        <span className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-3xl bg-danger-soft text-danger-dark">
          <ShieldAlert className="h-8 w-8" aria-hidden="true" />
        </span>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">403 · Access denied</p>
        <h1 className="mt-2 font-display text-2xl font-bold text-ink sm:text-3xl">
          You do not have permission to view this page.
        </h1>
        <p className="mt-3 text-sm leading-7 text-muted">
          This area belongs to a different account role. Sign in with the right account, or head back to the
          marketplace to keep browsing.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/login" className={buttonClasses({ variant: "primary" })}>
            <LogIn className="h-4 w-4" aria-hidden="true" />
            Sign in
          </Link>
          <Link href="/" className={buttonClasses({ variant: "outline" })}>
            <Home className="h-4 w-4" aria-hidden="true" />
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
