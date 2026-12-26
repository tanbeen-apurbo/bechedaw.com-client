import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-3xl border border-dashed border-line-strong bg-paper/70 px-6 py-12 text-center",
        className,
      )}
    >
      {Icon && (
        <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          <Icon className="h-6 w-6" aria-hidden="true" />
        </span>
      )}
      <h3 className="font-display text-lg font-bold text-ink">{title}</h3>
      {description && <p className="mt-1.5 max-w-md text-sm leading-6 text-muted">{description}</p>}
      {action && <div className="mt-5 flex flex-wrap items-center justify-center gap-2">{action}</div>}
    </div>
  );
}

export function InlineAlert({
  tone = "info",
  children,
  className,
}: {
  tone?: "info" | "error" | "warning" | "success";
  children: ReactNode;
  className?: string;
}) {
  const tones: Record<string, string> = {
    info: "border-info/20 bg-info-soft text-info",
    error: "border-danger/20 bg-danger-soft text-danger-dark",
    warning: "border-accent/25 bg-accent-soft text-accent-dark",
    success: "border-brand/20 bg-brand-soft text-brand-dark",
  };
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("rounded-2xl border px-4 py-3 text-sm leading-6", tones[tone], className)}
    >
      {children}
    </div>
  );
}
