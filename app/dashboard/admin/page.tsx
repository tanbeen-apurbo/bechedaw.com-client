"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  ClipboardCheck,
  Eye,
  ImageOff,
  Package,
  RefreshCw,
  ShoppingBag,
  Star,
  Store,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import {
  formatDate,
  formatDateTime,
  formatNumber,
  formatPrice,
  listingStatusLabel,
  listingStatusTone,
  orderStatusLabel,
  orderStatusTone,
  paymentStatusLabel,
  paymentStatusTone,
  resolveImageUrl,
} from "@/lib/format";
import type { AdminOverview } from "@/lib/types";
import { cn } from "@/lib/utils";
import { StatCard } from "@/components/dashboard/stat-card";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { BarChart, HorizontalBars } from "@/components/ui/charts";
import { EmptyState, InlineAlert } from "@/components/ui/empty-state";
import { StatCardSkeleton, TableSkeleton } from "@/components/ui/skeleton";

type PerformanceMetric = "revenue" | "paidOrders" | "orders" | "newUsers" | "newSellers" | "newListings";

const METRIC_OPTIONS: Array<{ value: PerformanceMetric; label: string }> = [
  { value: "revenue", label: "Revenue" },
  { value: "paidOrders", label: "Paid orders" },
  { value: "orders", label: "All orders" },
  { value: "newUsers", label: "New users" },
  { value: "newSellers", label: "New sellers" },
  { value: "newListings", label: "New listings" },
];

function Thumb({ src, alt, className }: { src: string | null | undefined; alt: string; className?: string }) {
  const resolved = resolveImageUrl(src);
  const [failed, setFailed] = useState(false);
  return (
    <span
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-cream",
        className ?? "h-12 w-12",
      )}
    >
      {resolved && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={resolved} alt={alt} className="h-full w-full object-cover" onError={() => setFailed(true)} />
      ) : (
        <ImageOff className="h-5 w-5 text-muted" aria-hidden="true" />
      )}
    </span>
  );
}

export default function AdminOverviewPage() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metric, setMetric] = useState<PerformanceMetric>("revenue");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get<AdminOverview>("/dashboard/admin/overview");
      setOverview(data);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load the admin overview."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !overview) {
    return (
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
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
        <h2 className="font-display text-lg font-bold text-ink">Could not load the admin overview</h2>
        <p className="mt-1.5 text-sm text-muted">{error}</p>
        <Button className="mt-5" onClick={() => void load()}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Try again
        </Button>
      </div>
    );
  }

  if (!overview) return null;

  const { users, listings, orders, reviews, sellerApplications } = overview;
  const chartData = overview.monthlyPerformance.map((row) => ({
    label: row.label,
    value: row[metric],
  }));
  const chartFormatter =
    metric === "revenue"
      ? (value: number) => formatPrice(value)
      : (value: number) => formatNumber(value);

  return (
    <div className="space-y-5">
      <div className="hero-mesh relative overflow-hidden rounded-3xl p-6 text-white shadow-card sm:p-7">
        <div className="hero-grid absolute inset-0 opacity-50" aria-hidden="true" />
        <div className="absolute -right-10 -top-12 h-44 w-44 rounded-full bg-sun/25 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-mint">Admin console</p>
            <h2 className="mt-2 text-balance font-display text-2xl font-bold leading-tight sm:text-3xl">
              Marketplace at a glance
            </h2>
            <p className="mt-2 text-sm leading-6 text-white/75">
              Live totals computed with MongoDB aggregation pipelines across users, listings, orders and reviews.
            </p>
            <p className="mt-2 text-xs text-white/60">Generated {formatDateTime(overview.generatedAt)}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {sellerApplications.pending > 0 && (
              <Link
                href="/dashboard/admin/seller-applications"
                className={buttonClasses({ variant: "accent", size: "sm" })}
              >
                <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                {sellerApplications.pending} application{sellerApplications.pending === 1 ? "" : "s"} waiting
              </Link>
            )}
            <Link
              href="/dashboard/admin/listings"
              className={buttonClasses({
                variant: "outline",
                size: "sm",
                className: "border-white/25 bg-white/10 text-white hover:border-white/50 hover:bg-white/15",
              })}
            >
              Review listings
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

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total revenue"
          value={formatPrice(orders.revenue)}
          hint={`${formatPrice(orders.refundedAmount)} refunded · ${orders.paidOrders} paid orders`}
          icon={Wallet}
          tone="brand"
          href="/dashboard/admin/orders"
        />
        <StatCard
          label="Orders"
          value={formatNumber(orders.totalOrders)}
          hint={`${orders.pendingOrders} pending · ${orders.shippedOrders} shipped · ${orders.deliveredOrders} delivered`}
          icon={ShoppingBag}
          tone="blue"
          href="/dashboard/admin/orders"
        />
        <StatCard
          label="Total users"
          value={formatNumber(users.totalUsers)}
          hint={`${users.newUsersThisMonth} new this month · ${users.bannedUsers} banned`}
          icon={Users}
          tone="plum"
          href="/dashboard/admin/users"
        />
        <StatCard
          label="Sellers"
          value={formatNumber(users.sellers)}
          hint={`${users.approvedSellers} approved · ${users.pendingSellers} pending · ${users.rejectedSellers} rejected`}
          icon={Store}
          tone="brand"
          href="/dashboard/admin/sellers"
        />
        <StatCard
          label="Total listings"
          value={formatNumber(listings.totalListings)}
          hint={`${listings.activeListings} live · ${listings.pendingListings} pending review`}
          icon={Package}
          tone="blue"
          href="/dashboard/admin/listings"
        />
        <StatCard
          label="Sold listings"
          value={formatNumber(listings.soldListings)}
          hint={`${listings.featuredListings} featured · ${listings.rejectedListings} rejected`}
          icon={BadgeCheck}
          tone="brand"
          href="/dashboard/admin/listings"
        />
        <StatCard
          label="Listing views"
          value={formatNumber(listings.totalViews)}
          hint={`${overview.categories.total} categories · ${users.buyers} buyer accounts`}
          icon={Eye}
          tone="amber"
          href="/dashboard/admin/listings"
        />
        <StatCard
          label="Reviews"
          value={formatNumber(reviews.totalReviews)}
          hint={
            reviews.totalReviews > 0
              ? `Average rating ${reviews.averageRating.toFixed(2)} / 5`
              : "No reviews have been posted yet"
          }
          icon={Star}
          tone="amber"
          href="/dashboard/admin/reviews"
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader
            title="Monthly performance"
            description="Last 12 months of marketplace activity."
            action={
              <div className="flex max-w-full flex-wrap gap-1 rounded-2xl border border-line bg-cream p-1" role="group" aria-label="Chart metric">
                {METRIC_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setMetric(option.value)}
                    aria-pressed={metric === option.value}
                    className={cn(
                      "rounded-full px-2.5 py-1 text-[11px] font-semibold transition",
                      metric === option.value ? "bg-brand text-white shadow-soft" : "text-muted hover:text-ink",
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            }
          />
          <CardBody>
            <BarChart
              data={chartData}
              formatValue={chartFormatter}
              height={210}
              emptyLabel="No activity recorded in the last 12 months yet."
            />
            <div className="mt-5 grid grid-cols-2 gap-2 border-t border-line pt-4 text-center text-xs sm:grid-cols-4">
              <div className="rounded-xl bg-cream/70 px-2 py-2.5">
                <p className="font-display text-base font-bold text-ink">{formatPrice(orders.refundedAmount)}</p>
                <p className="mt-0.5 text-muted">Refunded ({orders.refundedOrders})</p>
              </div>
              <div className="rounded-xl bg-cream/70 px-2 py-2.5">
                <p className="font-display text-base font-bold text-ink">{users.admins}</p>
                <p className="mt-0.5 text-muted">Admins</p>
              </div>
              <div className="rounded-xl bg-cream/70 px-2 py-2.5">
                <p className="font-display text-base font-bold text-ink">{orders.cancelledOrders}</p>
                <p className="mt-0.5 text-muted">Cancelled orders</p>
              </div>
              <div className="rounded-xl bg-cream/70 px-2 py-2.5">
                <p className="font-display text-base font-bold text-ink">{sellerApplications.total}</p>
                <p className="mt-0.5 text-muted">Applications</p>
              </div>
            </div>
          </CardBody>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader
              title="Listing status"
              description="Where all non-deleted listings currently stand."
              action={
                <Link
                  href="/dashboard/admin/listings"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                >
                  Manage
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              }
            />
            <CardBody>
              <div className="mb-4 flex flex-wrap gap-1.5">
                {overview.listingStatusDistribution.map((row) => (
                  <Badge key={row.status} tone={listingStatusTone(row.status)}>
                    {listingStatusLabel(row.status)}: {formatNumber(row.count)}
                  </Badge>
                ))}
              </div>
              <HorizontalBars
                data={overview.listingStatusDistribution.map((row) => ({
                  label: listingStatusLabel(row.status),
                  value: row.count,
                }))}
                formatValue={(value) => `${formatNumber(value)} listing${value === 1 ? "" : "s"}`}
                emptyLabel="No listing data available."
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Seller applications"
              description="Review queue for new sellers."
              action={
                <Link
                  href="/dashboard/admin/seller-applications"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                >
                  Review
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              }
            />
            <CardBody>
              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="rounded-xl bg-cream/70 px-2 py-2.5">
                  <p className="font-display text-lg font-bold text-ink">{sellerApplications.total}</p>
                  <p className="text-[11px] text-muted">Total</p>
                </div>
                <div className="rounded-xl bg-accent-soft px-2 py-2.5">
                  <p className="font-display text-lg font-bold text-accent-dark">{sellerApplications.pending}</p>
                  <p className="text-[11px] text-accent-dark/80">Pending</p>
                </div>
                <div className="rounded-xl bg-brand-soft px-2 py-2.5">
                  <p className="font-display text-lg font-bold text-brand-dark">{sellerApplications.approved}</p>
                  <p className="text-[11px] text-brand-dark/80">Approved</p>
                </div>
                <div className="rounded-xl bg-danger-soft px-2 py-2.5">
                  <p className="font-display text-lg font-bold text-danger-dark">{sellerApplications.rejected}</p>
                  <p className="text-[11px] text-danger-dark/80">Rejected</p>
                </div>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
        <Card>
          <CardHeader title="Top categories" description="Revenue and sold count by category." />
          <CardBody>
            <HorizontalBars
              data={overview.topCategories.map((category) => ({
                label: category.name,
                value: category.revenue,
                hint: `${category.sold} sold · ${category.listings} listing${category.listings === 1 ? "" : "s"}`,
              }))}
              formatValue={(value) => formatPrice(value)}
              emptyLabel="No category sales yet."
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Top sellers" description="Ranked by total paid revenue." />
          <CardBody className="space-y-3">
            {overview.topSellers.length === 0 ? (
              <EmptyState
                icon={Store}
                title="No sellers yet"
                description="Approved sellers will appear here once they start listing items."
                className="py-8"
              />
            ) : (
              overview.topSellers.map((seller, index) => (
                <div
                  key={seller.id}
                  className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-cream text-xs font-bold text-muted">
                    {index + 1}
                  </span>
                  <Avatar src={seller.profileImage} name={seller.businessName || seller.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-ink">
                      {seller.businessName || seller.name}
                    </p>
                    <p className="truncate text-[11px] text-muted">{seller.email}</p>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {seller.listings} listing{seller.listings === 1 ? "" : "s"} · {seller.sales} sale
                      {seller.sales === 1 ? "" : "s"} · {formatNumber(seller.views)} views
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-display text-sm font-bold text-ink">{formatPrice(seller.revenue)}</p>
                    <Badge tone={seller.sellerStatus === "approved" ? "green" : seller.sellerStatus === "pending" ? "amber" : "neutral"} className="mt-1">
                      {seller.sellerStatus ?? "—"}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Recent orders"
          description="Latest orders across the marketplace."
          action={
            <Link
              href="/dashboard/admin/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
            >
              All orders
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          }
        />
        <CardBody className="space-y-3">
          {overview.recentOrders.length === 0 ? (
            <EmptyState
              icon={TrendingUp}
              title="No orders yet"
              description="Orders will show up here as soon as buyers start checking out."
              className="py-8"
            />
          ) : (
            overview.recentOrders.map((order) => (
              <Link
                key={order.id}
                href={`/dashboard/orders/${order.id}`}
                className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-white p-3 transition hover:border-brand/30 hover:shadow-soft sm:flex-nowrap sm:gap-4"
              >
                <Thumb src={order.listingImage} alt={order.listingTitle} className="h-14 w-14" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-ink">{order.listingTitle}</span>
                  <span className="mt-0.5 block truncate text-xs text-muted">
                    {order.orderNumber} · Buyer: {order.buyer?.name || "—"} · Seller:{" "}
                    {order.seller?.businessName || order.seller?.name || "—"}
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
            ))
          )}
        </CardBody>
      </Card>
    </div>
  );
}
