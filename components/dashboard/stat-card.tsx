import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type StatTone = "brand" | "amber" | "blue" | "plum" | "red" | "neutral";

const TONE_STYLES: Record<StatTone, string> = {
  brand: "bg-brand-soft text-brand-dark",
  amber: "bg-accent-soft text-accent-dark",
  blue: "bg-info-soft text-info",
  plum: "bg-[#f1eaf7] text-plum",
  red: "bg-danger-soft text-danger-dark",
  neutral: "bg-cream text-muted",
};

interface StatCardProps {
  label: string;
  value: ReactNode;
  hint?: string;
  icon?: LucideIcon;
  tone?: StatTone;
  href?: string;
  className?: string;
}

export function StatCard({ label, value, hint, icon: Icon, tone = "brand", href, className }: StatCardProps) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
        {Icon && (
          <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", TONE_STYLES[tone])}>
            <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
        )}
      </div>
      <p className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-[26px]">{value}</p>
      {hint && <p className="mt-1 text-xs leading-5 text-muted">{hint}</p>}
    </>
  );

  const classes = cn(
    "block rounded-2xl border border-line bg-paper p-4 shadow-soft transition sm:p-5",
    href && "hover:-translate-y-0.5 hover:border-brand/25 hover:shadow-card",
    className,
  );

  if (href) {
    return (
      <Link href={href} className={classes}>
        {body}
      </Link>
    );
  }
  return <div className={classes}>{body}</div>;
}
