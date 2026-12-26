import type {
  InputHTMLAttributes,
  LabelHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/utils";

const FIELD_BASE =
  "w-full rounded-xl border border-line bg-white px-3.5 text-sm text-ink placeholder:text-muted/60 transition focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10 disabled:cursor-not-allowed disabled:bg-cream disabled:text-muted aria-[invalid=true]:border-danger aria-[invalid=true]:ring-danger/10";

export function inputClasses(className?: string): string {
  return cn(FIELD_BASE, "h-11", className);
}

export function textareaClasses(className?: string): string {
  return cn(FIELD_BASE, "min-h-[110px] resize-y py-2.5 leading-6", className);
}

export function selectClasses(className?: string): string {
  return cn(FIELD_BASE, "h-11 cursor-pointer appearance-none bg-no-repeat pr-9", className);
}

export function Label({
  children,
  required,
  hint,
  className,
  ...rest
}: LabelHTMLAttributes<HTMLLabelElement> & { required?: boolean; hint?: string }) {
  return (
    <label className={cn("mb-1.5 flex items-center justify-between gap-2 text-sm font-semibold text-ink", className)} {...rest}>
      <span>
        {children}
        {required && <span className="ml-0.5 text-danger" aria-hidden="true">*</span>}
      </span>
      {hint && <span className="text-xs font-normal text-muted">{hint}</span>}
    </label>
  );
}

export function FieldError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return <p className="mt-1.5 text-xs font-medium text-danger">{children}</p>;
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export function Input({ className, invalid, ...rest }: InputProps) {
  return <input className={inputClasses(className)} aria-invalid={invalid || undefined} {...rest} />;
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export function Textarea({ className, invalid, ...rest }: TextareaProps) {
  return <textarea className={textareaClasses(className)} aria-invalid={invalid || undefined} {...rest} />;
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean;
  wrapperClassName?: string;
}

export function Select({ className, invalid, wrapperClassName, children, ...rest }: SelectProps) {
  return (
    <span className={cn("relative block", wrapperClassName)}>
      <select className={selectClasses(className)} aria-invalid={invalid || undefined} {...rest}>
        {children}
      </select>
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        fill="none"
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
      >
        <path d="M5.5 7.5 10 12l4.5-4.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
