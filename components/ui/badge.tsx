import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import type { BadgeTone } from "@/lib/format";

const TONES: Record<BadgeTone, string> = {
  neutral: "border-line bg-cream text-muted",
  green: "border-brand/15 bg-brand-soft text-brand-dark",
  amber: "border-accent/25 bg-accent-soft text-accent-dark",
  red: "border-danger/15 bg-danger-soft text-danger-dark",
  blue: "border-info/15 bg-info-soft text-info",
  ink: "border-brand-deep bg-brand-deep text-white",
  plum: "border-plum/15 bg-[#f1eaf7] text-plum",
  outline: "border-line-strong bg-transparent text-ink",
};

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

export function Badge({ tone = "neutral", className, children, ...rest }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold leading-5 tracking-wide",
        TONES[tone],
        className,
      )}
      {...rest}
    >
      {children}
    </span>
  );
}
