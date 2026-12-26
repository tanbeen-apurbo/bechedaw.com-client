"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ImageOff, MapPin } from "lucide-react";
import {
  formatDate,
  formatPrice,
  orderStatusLabel,
  orderStatusTone,
  paymentStatusLabel,
  paymentStatusTone,
  resolveImageUrl,
} from "@/lib/format";
import type { Order } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface OrderCardProps {
  order: Order;
  /** Which side of the order the viewer is on — controls the default detail link and counterpart label. */
  viewer: "buyer" | "seller" | "admin";
  href?: string;
  actions?: React.ReactNode;
  className?: string;
}

export function OrderCard({ order, viewer, href, actions, className }: OrderCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const image = imgFailed ? null : resolveImageUrl(order.listing?.image);
  const detailHref =
    href ?? (viewer === "buyer" ? `/dashboard/user/orders/${order.id}` : `/dashboard/orders/${order.id}`);

  const counterpart =
    viewer === "buyer"
      ? order.seller?.businessName || order.seller?.name || "Seller"
      : order.buyer?.name || "Buyer";

  return (
    <article
      className={cn(
        "rounded-3xl border border-line bg-paper p-4 shadow-soft transition hover:border-brand/20 hover:shadow-card sm:p-5",
        className,
      )}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <Link
          href={detailHref}
          className="relative block h-24 w-full shrink-0 overflow-hidden rounded-2xl bg-cream sm:h-24 sm:w-28"
          aria-label={`View order ${order.orderNumber}`}
        >
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={image}
              alt={order.listing?.title ?? "Ordered item"}
              className="h-full w-full object-cover"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-muted">
              <ImageOff className="h-6 w-6" aria-hidden="true" />
            </span>
          )}
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={orderStatusTone(order.status)}>{orderStatusLabel(order.status)}</Badge>
            <Badge tone={paymentStatusTone(order.paymentStatus)}>{paymentStatusLabel(order.paymentStatus)}</Badge>
            {order.hasReview && <Badge tone="amber">Reviewed</Badge>}
          </div>
          <Link href={detailHref} className="mt-2 block">
            <h3 className="line-clamp-2 font-display text-base font-bold text-ink transition hover:text-brand">
              {order.listing?.title ?? "Listing"}
            </h3>
          </Link>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            <span className="font-mono font-semibold text-ink/70">{order.orderNumber}</span>
            <span>{formatDate(order.createdAt)}</span>
            {order.listing?.location && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {order.listing.location}
              </span>
            )}
          </div>
          <p className="mt-1.5 text-xs text-muted">
            {viewer === "buyer" ? "Sold by" : "Buyer"}: <span className="font-semibold text-ink/80">{counterpart}</span>
          </p>
        </div>

        <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
          <p className="font-display text-lg font-bold text-ink">{formatPrice(order.amount)}</p>
          <div className="flex flex-wrap items-center gap-2">
            {actions}
            <Link
              href={detailHref}
              className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-brand/30 hover:text-brand"
            >
              Details
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
