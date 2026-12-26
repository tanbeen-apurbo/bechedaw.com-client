import Link from "next/link";
import { Compass, Home, Search } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="container-page flex min-h-[60vh] items-center justify-center py-14">
      <div className="w-full max-w-lg rounded-4xl border border-line bg-paper p-8 text-center shadow-card sm:p-10">
        <span className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-3xl bg-brand-soft text-brand">
          <Compass className="h-8 w-8" aria-hidden="true" />
        </span>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">404 · Page not found</p>
        <h1 className="mt-2 font-display text-2xl font-bold text-ink sm:text-3xl">
          We could not find that page.
        </h1>
        <p className="mt-3 text-sm leading-7 text-muted">
          The page may have moved, or the listing may have been sold or removed. Let&apos;s get you back to something
          useful.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/listings" className={buttonClasses({ variant: "primary" })}>
            <Search className="h-4 w-4" aria-hidden="true" />
            Browse listings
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
