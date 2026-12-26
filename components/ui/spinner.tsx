import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function Spinner({ className, label }: { className?: string; label?: string }) {
  return (
    <span className="inline-flex items-center gap-2" role={label ? "status" : undefined}>
      <Loader2 className={cn("h-5 w-5 animate-spin text-brand", className)} aria-hidden="true" />
      {label && <span className="text-sm font-medium text-muted">{label}</span>}
    </span>
  );
}

export function PageLoader({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex min-h-[45vh] w-full flex-col items-center justify-center gap-3 px-4 py-16">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft">
        <Loader2 className="h-6 w-6 animate-spin text-brand" aria-hidden="true" />
      </span>
      <p className="text-sm font-medium text-muted" role="status">
        {label}
      </p>
    </div>
  );
}
