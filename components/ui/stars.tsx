"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface StarsProps {
  value: number;
  size?: number;
  className?: string;
}

export function Stars({ value, size = 16, className }: StarsProps) {
  const rounded = Math.round(Number(value) || 0);
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} aria-label={`${Number(value || 0).toFixed(1)} out of 5 stars`} role="img">
      {[1, 2, 3, 4, 5].map((index) => (
        <Star
          key={index}
          style={{ width: size, height: size }}
          className={cn(index <= rounded ? "fill-sun text-sun" : "fill-transparent text-line-strong")}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

interface StarInputProps {
  value: number;
  onChange: (value: number) => void;
  size?: number;
  disabled?: boolean;
}

export function StarInput({ value, onChange, size = 28, disabled = false }: StarInputProps) {
  return (
    <div className="inline-flex items-center gap-1" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((index) => (
        <button
          key={index}
          type="button"
          role="radio"
          aria-checked={value === index}
          aria-label={`${index} star${index > 1 ? "s" : ""}`}
          disabled={disabled}
          onClick={() => onChange(index)}
          className="rounded-full p-0.5 transition hover:scale-110 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Star
            style={{ width: size, height: size }}
            className={cn(index <= value ? "fill-sun text-sun" : "fill-transparent text-line-strong")}
            aria-hidden="true"
          />
        </button>
      ))}
    </div>
  );
}
