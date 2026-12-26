import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface ChartDatum {
  label: string;
  value: number;
}

interface BarChartProps {
  data: ChartDatum[];
  formatValue?: (value: number) => string;
  height?: number;
  className?: string;
  emptyLabel?: string;
}

/** Dependency-free vertical bar chart; values are exposed to assistive tech via each bar's label. */
export function BarChart({
  data,
  formatValue = formatNumber,
  height = 190,
  className,
  emptyLabel = "No data for this period yet.",
}: BarChartProps) {
  const max = Math.max(...data.map((item) => item.value), 0);
  if (data.length === 0 || max <= 0) {
    return (
      <div
        className={cn("flex items-center justify-center rounded-2xl border border-dashed border-line bg-cream/50 text-sm text-muted", className)}
        style={{ height }}
      >
        {emptyLabel}
      </div>
    );
  }

  return (
    <div className={cn("w-full", className)}>
      <div className="flex items-end gap-1 sm:gap-1.5" style={{ height }}>
        {data.map((item) => {
          const pct = item.value > 0 ? Math.max(4, (item.value / max) * 100) : 0;
          const shortLabel = item.label.split(" ")[0];
          return (
            <div key={item.label} className="group relative flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
              <div className="pointer-events-none absolute -top-1 left-1/2 z-10 hidden -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-brand-deep px-2 py-1 text-[11px] font-semibold text-white shadow-pop group-hover:block">
                {item.label}: {formatValue(item.value)}
              </div>
              <div
                role="img"
                aria-label={`${item.label}: ${formatValue(item.value)}`}
                title={`${item.label}: ${formatValue(item.value)}`}
                tabIndex={0}
                className={cn(
                  "w-full max-w-[34px] rounded-t-md transition-all duration-300 group-hover:opacity-100",
                  item.value > 0 ? "bg-brand/75 group-hover:bg-brand" : "bg-line",
                )}
                style={{ height: `${pct}%` }}
              />
              <span className="w-full truncate text-center text-[10px] font-medium text-muted" aria-hidden="true">
                {shortLabel}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export interface HorizontalDatum {
  label: string;
  value: number;
  hint?: string;
}

interface HorizontalBarsProps {
  data: HorizontalDatum[];
  formatValue?: (value: number) => string;
  className?: string;
  emptyLabel?: string;
}

export function HorizontalBars({
  data,
  formatValue = formatNumber,
  className,
  emptyLabel = "No data yet.",
}: HorizontalBarsProps) {
  const max = Math.max(...data.map((item) => item.value), 0);
  if (data.length === 0) {
    return <p className={cn("text-sm text-muted", className)}>{emptyLabel}</p>;
  }
  return (
    <ul className={cn("space-y-3.5", className)}>
      {data.map((item) => {
        const pct = max > 0 ? Math.max(3, (item.value / max) * 100) : 0;
        return (
          <li key={item.label}>
            <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate font-medium text-ink">{item.label}</span>
              <span className="shrink-0 text-xs font-semibold text-muted">
                {item.hint ? `${item.hint} · ` : ""}
                {formatValue(item.value)}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-cream">
              <div className="h-full rounded-full bg-brand transition-all duration-500" style={{ width: `${pct}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
