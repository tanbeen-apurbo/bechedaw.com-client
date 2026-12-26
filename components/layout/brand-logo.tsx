import Link from "next/link";
import { cn } from "@/lib/utils";

export function BrandLogo({
  href = "/",
  light = false,
  className,
}: {
  href?: string;
  light?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn("group inline-flex shrink-0 items-center gap-2.5 rounded-xl", className)}
      aria-label="Bechedaw.com home"
    >
      <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white shadow-soft transition duration-300 group-hover:-rotate-6">
        <span className="font-display text-lg font-extrabold leading-none">B</span>
        <span
          aria-hidden="true"
          className={cn(
            "absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 bg-sun",
            light ? "border-brand-deep" : "border-cream",
          )}
        />
      </span>
      <span
        className={cn(
          "font-display text-[19px] font-extrabold tracking-tight",
          light ? "text-white" : "text-ink",
        )}
      >
        Bechedaw<span className={light ? "text-sun" : "text-accent"}>.com</span>
      </span>
    </Link>
  );
}
