"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  Heart,
  ImageOff,
  Package,
  RefreshCw,
  ShoppingBag,
  Star,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { api, getErrorMessage } from "@/lib/api";
import {
  formatDate,
  formatPrice,
  orderStatusLabel,
  orderStatusTone,
  paymentStatusLabel,
  paymentStatusTone,
  resolveImageUrl,
} from "@/lib/format";
import type { UserOverview } from "@/lib/types";
import { StatCard } from "@/components/dashboard/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState, InlineAlert } from "@/components/ui/empty-state";
import { StatCardSkeleton, TableSkeleton } from "@/components/ui/skeleton";
import { Stars } from "@/components/ui/stars";

export default function UserOverviewPage() {
  const { user } = useAuth();
  const [overview, setOverview] = useState<UserOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get<UserOverview>("/dashboard/user/overview");
      setOverview(data);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load your dashboard."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const firstName = (user?.name ?? "there").split(" ")[0];

  if (loading && !overview) {
    return (
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <StatCardSkeleton key={index} />
          ))}
        </div>
        <TableSkeleton rows={4} />
      </div>
    );
  }

  if (error && !overview) {
    return (
      <div className="rounded-3xl border border-line bg-paper p-8 text-center shadow-soft">
        <h2 className="font-display text-lg font-bold text-ink">Could not load your dashboard</h2>
        <p className="mt-1.5 text-sm text-muted">{error}</p>
        <Button className="mt-5" onClick={() => void load()}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Try again
        </Button>
      </div>
    );
  }

  if (!overview) return null;

  const stats = overview.orders;

  return (
    <div className="space-y-5">
      {/* Welcome banner */}
      <div className="hero-mesh relative overflow-hidden rounded-3xl p-6 text-white shadow-card sm:p-7">
        <div className="hero-grid absolute inset-0 opacity-50" aria-hidden="true" />
        <div className="absolute -right-10 -top-12 h-44 w-44 rounded-full bg-sun/25 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-mint">Buyer dashboard</p>
            <h2 className="mt-2 text-balance font-display text-2xl font-bold leading-tight sm:text-3xl">
              Welcome back, {firstName}!
            </h2>
            <p className="mt-2 text-sm leading-6 text-white/75">
              Track your orders, manage your wishlist and see updates from sellers — all in one place.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/listings" className={buttonClasses({ variant: "accent", size: "sm" })}>
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              Browse listings
            </Link>
            <Link
              href="/dashboard/user/orders"
              className={buttonClasses({
                variant: "outline",
                size: "sm",
                className: "border-white/25 bg-white/10 text-white hover:border-white/50 hover:bg-white/15",
              })}
            >
              My orders
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      {error && (
        <InlineAlert tone="error">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{error}</span>
            <Button size="sm" variant="outline" onClick={() => void load()}>
              Refresh
            </Button>
          </div>
        </InlineAlert>
      )}

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total orders"
          value={stats.totalOrders}
          hint={`${stats.activeOrders} active · ${stats.deliveredOrders} delivered`}
          icon={Package}
          tone="brand"
          href="/dashboard/user/orders"
        />
        <StatCard
          label="Total spent"
          value={formatPrice(stats.totalSpent)}
          hint={`${stats.paidOrders} paid order${stats.paidOrders === 1 ? "" : "s"}`}
          icon={Wallet}
          tone="amber"
          href="/dashboard/user/orders"
        />
        <StatCard
          label="Wishlist items"
          value={overview.wishlistCount}
          hint="Items you saved for later"
          icon={Heart}
          tone="red"
          href="/dashboard/user/wishlist"
        />
        <StatCard
          label="Unread notifications"
          value={overview.unreadNotifications}
          hint="Order, payment and account updates"
          icon={Bell}
          tone="blue"
          href="/dashboard/notifications"
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        {/* Recent orders */}
        <Card>
          <CardHeader
            title="Recent orders"
            description="Your latest purchases and their live status."
            action={
              <Link
                href="/dashboard/user/orders"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
              >
                View all
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            }
          />
          <CardBody className="space-y-3">
            {overview.recentOrders.length === 0 ? (
              <EmptyState
                icon={ShoppingBag}
                title="No orders yet"
                description="When you buy an item through Stripe Checkout, it will show up here."
                action={
                  <Link href="/listings" className={buttonClasses({ variant: "primary", size: "sm" })}>
                    Start shopping
                  </Link>
                }
                className="py-8"
              />
            ) : (
              overview.recentOrders.map((order) => {
                const image = imgFailed[order.id] ? null : resolveImageUrl(order.listingImage);
                const sellerName = order.seller?.businessName || order.seller?.name || "Bechedaw seller";
                return (
                  <Link
                    key={order.id}
                    href={`/dashboard/user/orders/${order.id}`}
                    className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3 transition hover:border-brand/30 hover:shadow-soft sm:gap-4"
                  >
                    <span className="relative block h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-cream">
                      {image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={image}
                          alt={order.listingTitle}
                          className="h-full w-full object-cover"
                          onError={() => setImgFailed((current) => ({ ...current, [order.id]: true }))}
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-muted">
                          <ImageOff className="h-5 w-5" aria-hidden="true" />
                        </span>
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-ink">{order.listingTitle}</span>
                      <span className="mt-0.5 block truncate text-xs text-muted">
                        {order.orderNumber} · {sellerName}
                      </span>
                      <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <Badge tone={orderStatusTone(order.status)}>{orderStatusLabel(order.status)}</Badge>
                        <Badge tone={paymentStatusTone(order.paymentStatus)}>
                          {paymentStatusLabel(order.paymentStatus)}
                        </Badge>
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block font-display text-base font-bold text-ink">
                        {formatPrice(order.amount)}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-muted">{formatDate(order.createdAt)}</span>
                    </span>
                  </Link>
                );
              })
            )}
          </CardBody>
        </Card>

        {/* Recent reviews */}
        <div className="space-y-5">
          <Card>
            <CardHeader
              title="Your recent reviews"
              description="Feedback you left after delivered orders."
              action={
                <Link
                  href="/dashboard/user/reviews"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                >
                  View all
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              }
            />
            <CardBody className="space-y-3">
              {overview.recentReviews.length === 0 ? (
                <p className="rounded-2xl bg-cream/60 px-4 py-6 text-center text-sm text-muted">
                  You have not written any reviews yet. Confirm delivery of an order to share your experience.
                </p>
              ) : (
                overview.recentReviews.map((review) => (
                  <div key={review.id} className="rounded-2xl border border-line bg-white p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/listings/${review.listingId}`}
                        className="line-clamp-1 text-sm font-bold text-ink transition hover:text-brand"
                      >
                        {review.listingTitle || "Listing"}
                      </Link>
                      <span className="shrink-0 text-[11px] text-muted">{formatDate(review.createdAt)}</span>
                    </div>
                    <Stars value={review.rating} size={14} className="mt-1.5" />
                    <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-muted">{review.comment}</p>
                  </div>
                ))
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Quick actions" />
            <CardBody className="grid gap-2 sm:grid-cols-2">
              <Link href="/dashboard/user/wishlist" className={buttonClasses({ variant: "outline", size: "sm", className: "justify-start" })}>
                <Heart className="h-4 w-4" aria-hidden="true" />
                My wishlist
              </Link>
              <Link href="/dashboard/user/reviews" className={buttonClasses({ variant: "outline", size: "sm", className: "justify-start" })}>
                <Star className="h-4 w-4" aria-hidden="true" />
                My reviews
              </Link>
              <Link href="/dashboard/user/profile" className={buttonClasses({ variant: "outline", size: "sm", className: "justify-start" })}>
                Edit profile
              </Link>
              <Link href="/become-seller" className={buttonClasses({ variant: "outline", size: "sm", className: "justify-start" })}>
                Become a seller
              </Link>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
