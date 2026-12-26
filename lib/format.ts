import { API_ORIGIN } from "./api";

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function formatPrice(value: number | string | null | undefined): string {
  const amount = Number(value ?? 0);
  if (!Number.isFinite(amount)) return "৳0";
  const hasFraction = Math.abs(amount % 1) > 0.0001;
  return `৳${amount.toLocaleString("en-US", {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

export function formatNumber(value: number | null | undefined): string {
  return Number(value ?? 0).toLocaleString("en-US");
}

export function formatCompact(value: number | null | undefined): string {
  const amount = Number(value ?? 0);
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(amount >= 10_000_000 ? 0 : 1)}M`;
  if (amount >= 10_000) return `${(amount / 1_000).toFixed(amount >= 100_000 ? 0 : 1)}k`;
  return formatNumber(amount);
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return `${date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })}, ${date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
}

export function toDateInputValue(value: string | Date | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

export function timeAgo(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 45) return "Just now";
  if (seconds < 3600) return `${Math.max(1, Math.floor(seconds / 60))}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return formatDate(value);
}

export function initials(name: string | null | undefined): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "B";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/** Turns an API-relative upload path into a fully qualified URL. */
export function resolveImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/uploads/")) return `${API_ORIGIN}${trimmed}`;
  if (trimmed.startsWith("data:") || trimmed.startsWith("blob:")) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return trimmed;
}

export const CONDITION_LABELS: Record<string, string> = {
  new: "Brand new",
  "like-new": "Like new",
  used: "Used",
  refurbished: "Refurbished",
};

export function conditionLabel(value: string | null | undefined): string {
  if (!value) return "—";
  return CONDITION_LABELS[value] ?? value;
}

export function roleLabel(role: string | null | undefined): string {
  if (role === "admin") return "Admin";
  if (role === "seller") return "Seller";
  return "Buyer";
}

export function sellerStatusLabel(status: string | null | undefined): string {
  if (status === "approved") return "Approved";
  if (status === "pending") return "Pending approval";
  if (status === "rejected") return "Not approved";
  return "Not a seller";
}

export function listingStatusLabel(status: string | null | undefined): string {
  switch (status) {
    case "active":
    case "approved":
      return "Live";
    case "pending":
      return "Pending review";
    case "rejected":
      return "Needs changes";
    case "sold":
      return "Sold";
    default:
      return status ?? "Unknown";
  }
}

export function orderStatusLabel(status: string | null | undefined): string {
  switch (status) {
    case "pending":
      return "Pending payment";
    case "confirmed":
      return "Confirmed";
    case "shipped":
      return "Shipped";
    case "delivered":
      return "Delivered";
    case "cancelled":
      return "Cancelled";
    case "refunded":
      return "Refunded";
    default:
      return status ?? "Unknown";
  }
}

export function paymentStatusLabel(status: string | null | undefined): string {
  switch (status) {
    case "paid":
      return "Paid";
    case "unpaid":
      return "Unpaid";
    case "failed":
      return "Payment failed";
    case "refunded":
      return "Refunded";
    case "pending":
      return "Pending";
    default:
      return status ?? "Unknown";
  }
}

export function notificationTypeLabel(type: string | null | undefined): string {
  switch (type) {
    case "seller_application":
      return "Seller application";
    case "listing":
      return "Listing";
    case "order":
      return "Order";
    case "payment":
      return "Payment";
    case "review":
      return "Review";
    case "account":
      return "Account";
    default:
      return "Update";
  }
}

export type BadgeTone = "neutral" | "green" | "amber" | "red" | "blue" | "ink" | "plum" | "outline";

export function listingStatusTone(status: string | null | undefined): BadgeTone {
  switch (status) {
    case "active":
    case "approved":
      return "green";
    case "pending":
      return "amber";
    case "rejected":
      return "red";
    case "sold":
      return "ink";
    default:
      return "neutral";
  }
}

export function orderStatusTone(status: string | null | undefined): BadgeTone {
  switch (status) {
    case "confirmed":
      return "blue";
    case "shipped":
      return "plum";
    case "delivered":
      return "green";
    case "pending":
      return "amber";
    case "cancelled":
      return "neutral";
    case "refunded":
      return "red";
    default:
      return "neutral";
  }
}

export function paymentStatusTone(status: string | null | undefined): BadgeTone {
  switch (status) {
    case "paid":
      return "green";
    case "unpaid":
      return "amber";
    case "failed":
      return "red";
    case "refunded":
      return "plum";
    case "pending":
      return "amber";
    default:
      return "neutral";
  }
}

export function sellerStatusTone(status: string | null | undefined): BadgeTone {
  switch (status) {
    case "approved":
      return "green";
    case "pending":
      return "amber";
    case "rejected":
      return "red";
    default:
      return "neutral";
  }
}

export function roleTone(role: string | null | undefined): BadgeTone {
  switch (role) {
    case "admin":
      return "plum";
    case "seller":
      return "blue";
    case "user":
      return "green";
    default:
      return "neutral";
  }
}

/** Only allow in-app absolute paths as post-login redirect targets. */
export function safeNextPath(next: string | null | undefined, fallback = "/"): string {
  if (!next) return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
