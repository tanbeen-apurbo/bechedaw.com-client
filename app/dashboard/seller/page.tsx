"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Bell,
  CheckCircle2,
  Clock,
  Eye,
  ImageOff,
  Package,
  PlusCircle,
  RefreshCw,
  ShoppingBag,
  Star,
  Store,
  TrendingUp,
  Truck,
  Wallet,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { api, getErrorMessage } from "@/lib/api";
import {
  conditionLabel,
  formatDate,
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
import type { MyApplicationsResponse, SellerApplication, SellerOverview } from "@/lib/types";
import { cn } from "@/lib/utils";
import { StatCard } from "@/components/dashboard/stat-card";
import { BarChart } from "@/components/ui/charts";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState, InlineAlert } from "@/components/ui/empty-state";
import { StatCardSkeleton, TableSkeleton } from "@/components/ui/skeleton";

type SalesMetric = "revenue" | "paidOrders" | "orders";

const METRIC_OPTIONS: Array<{ value: SalesMetric; label: string }> = [
  { value: "revenue", label: "Revenue" },
  { value: "paidOrders", label: "Paid orders" },
  { value: "orders", label: "All orders" },
];

function Thumb({ src, alt, className }: { src: string | null | undefined; alt: string; className?: string }) {
  const resolved = resolveImageUrl(src);
  const [failed, setFailed] = useState(false);
  return (
    <span className={cn("relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-cream", className ?? "h-12 w-12")}>
      {resolved && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={resolved} alt={alt} className="h-full w-full object-cover" onError={() => setFailed(true)} />
      ) : (
        <ImageOff className="h-5 w-5 text-muted" aria-hidden="true" />
      )}
    </span>
  );
}

function SellerPendingView() {
  const { user, refreshUser } = useAuth();
  const [latest, setLatest] = useState<SellerApplication | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadApplication = useCallback(async () => {
    try {
      const { data } = await api.get<MyApplicationsResponse>("/seller-applications/me");
      setLatest(data?.latest ?? null);
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load your seller application status."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadApplication();
  }, [loadApplication]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([loadApplication(), refreshUser()]);
    } finally {
      setRefreshing(false);
    }
  };

  const rejected = latest?.status === "rejected" || user?.sellerStatus === "rejected";
  const pending = latest?.status === "pending";

  return (
    <div className="space-y-5">
      {loading ? (
        <div className="rounded-3xl border border-line bg-paper p-8 text-center shadow-soft">
          <RefreshCw className="mx-auto h-6 w-6 animate-spin text-brand" aria-hidden="true" />
          <p className="mt-3 text-sm text-muted" role="status">
            Loading your seller application status…
          </p>
        </div>
      ) : (
        <Card className="overflow-hidden">
          <div
            className={cn(
              "relative overflow-hidden p-6 text-white sm:p-8",
              rejected ? "bg-danger-dark" : "hero-mesh",
            )}
          >
            <div className="hero-grid absolute inset-0 opacity-40" aria-hidden="true" />
            <div className="relative flex flex-wrap items-start gap-4">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10">
                {rejected ? (
                  <XCircle className="h-7 w-7 text-white" aria-hidden="true" />
                ) : pending ? (
                  <Clock className="h-7 w-7 text-sun" aria-hidden="true" />
                ) : (
                  <Store className="h-7 w-7 text-sun" aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-mint">
                  Seller application
                </p>
                <h2 className="mt-1.5 font-display text-2xl font-bold leading-tight">
                  {rejected
                    ? "Your seller application was not approved"
                    : pending
                      ? "Your application is under review"
                      : "Complete your seller application"}
                </h2>
                <p className="mt-2 max-w-xl text-sm leading-6 text-white/80">
                  {rejected
                    ? "You can update your business details and reapply. An admin will review your new application."
                    : pending
                      ? "An admin is reviewing your business details. You will be notified as soon as a decision is made — this page updates automatically when you refresh."
                      : "Tell us about your business and attach a NID or supporting document to unlock your seller tools."}
                </p>
              </div>
            </div>
          </div>
          <CardBody className="space-y-4">
            {error && (
              <InlineAlert tone="error">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>{error}</span>
                  <Button size="sm" variant="outline" onClick={() => void handleRefresh()}>
                    Try again
                  </Button>
                </div>
              </InlineAlert>
            )}

            {latest ? (
              <dl className="grid gap-4 rounded-2xl bg-cream/60 p-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Business name</dt>
                  <dd className="mt-0.5 font-semibold text-ink">{latest.businessName}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Submitted</dt>
                  <dd className="mt-0.5 font-medium text-ink">{formatDate(latest.createdAt)}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Description</dt>
                  <dd className="mt-0.5 leading-6 text-ink/85">{latest.businessDescription}</dd>
                </div>
                {latest.status === "rejected" && latest.rejectionReason && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-danger-dark">Admin feedback</dt>
                    <dd className="mt-1 rounded-xl bg-danger-soft px-3 py-2 text-sm leading-6 text-danger-dark">
                      {latest.rejectionReason}
                    </dd>
                  </div>
                )}
              </dl>
            ) : (
              !error && (
                <InlineAlert tone="info">
                  No seller application was found for this account yet. Head to the Become a seller page to submit one.
                </InlineAlert>
              )
            )}

            <div className="flex flex-wrap items-center gap-2">
              {rejected || !latest ? (
                <Link href="/become-seller" className={buttonClasses({ variant: "primary" })}>
                  {rejected ? "Update details & reapply" : "Apply to become a seller"}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <Link href="/become-seller" className={buttonClasses({ variant: "outline" })}>
                  View application details
                </Link>
              )}
              <Button variant="outline" onClick={() => void handleRefresh()} loading={refreshing}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Refresh status
              </Button>
              <Link href="/listings" className={buttonClasses({ variant: "ghost" })}>
                Browse marketplace
              </Link>
            </div>

            <div className="rounded-2xl border border-dashed border-line-strong bg-cream/40 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-muted">While you wait</p>
              <ul className="mt-2 space-y-2 text-sm text-muted">
                {[
                  "Listings, sales and seller reviews unlock once an admin approves your application.",
                  "You can still buy items, save favourites and manage your profile.",
                  "Keep your business name and description accurate to speed up review.",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand/70" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  );
}

function SellerApprovedOverview() {
  const { user } = useAuth();
  const [overview, setOverview] = useState<SellerOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metric, setMetric] = useState<SalesMetric>("revenue");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get<SellerOverview>("/dashboard/seller/overview");
      setOverview(data);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load your seller overview."));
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
        <h2 className="font-display text-lg font-bold text-ink">Could not load your seller overview</h2>
        <p className="mt-1.5 text-sm text-muted">{error}</p>
        <Button className="mt-5" onClick={() => void load()}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Try again
        </Button>
      </div>
    );
  }

  if (!overview) return null;

  const firstName = (user?.businessName || user?.name || "there").split(" ")[0];
  const chartData = overview.monthlySales.map((row) => ({ label: row.label, value: row[metric] }));
  const chartFormatter =
    metric === "revenue" ? (value: number) => formatPrice(value) : (value: number) => `${formatNumber(value)} order${value === 1 ? "" : "s"}`;

  return (
    <div className="space-y-5">
      <div className="hero-mesh relative overflow-hidden rounded-3xl p-6 text-white shadow-card sm:p-7">
        <div className="hero-grid absolute inset-0 opacity-50" aria-hidden="true" />
        <div className="absolute -right-10 -top-12 h-44 w-44 rounded-full bg-sun/25 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-mint">Seller dashboard</p>
            <h2 className="mt-2 text-balance font-display text-2xl font-bold leading-tight sm:text-3xl">
              Welcome back, {firstName}!
            </h2>
            <p className="mt-2 text-sm leading-6 text-white/75">
              Here is how your shop is performing. Add new listings or ship pending orders to keep things moving.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/dashboard/seller/listings/create" className={buttonClasses({ variant: "accent", size: "sm" })}>
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              Add listing
            </Link>
            <Link
              href="/dashboard/seller/sales"
              className={buttonClasses({
                variant: "outline",
                size: "sm",
                className: "border-white/25 bg-white/10 text-white hover:border-white/50 hover:bg-white/15",
              })}
            >
              View sales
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
          value={formatPrice(overview.orders.revenue)}
          hint={`${formatPrice(overview.orders.revenueThisMonth)} this month`}
          icon={Wallet}
          tone="brand"
          href="/dashboard/seller/sales"
        />
        <StatCard
          label="Paid orders"
          value={overview.orders.paidOrders}
          hint={`${overview.orders.totalOrders} total · ${overview.orders.deliveredOrders} delivered`}
          icon={ShoppingBag}
          tone="blue"
          href="/dashboard/seller/sales"
        />
        <StatCard
          label="Pending shipments"
          value={overview.orders.pendingShipments}
          hint="Paid orders waiting to be shipped"
          icon={Truck}
          tone="amber"
          href="/dashboard/seller/sales"
        />
        <StatCard
          label="Active listings"
          value={overview.listings.activeListings}
          hint={`${overview.listings.totalListings} total · ${overview.listings.pendingListings} pending review`}
          icon={Package}
          tone="plum"
          href="/dashboard/seller/listings"
        />
        <StatCard
          label="Items sold"
          value={overview.listings.soldListings}
          hint={`${overview.listings.featuredListings} featured listing${overview.listings.featuredListings === 1 ? "" : "s"}`}
          icon={BadgeCheck}
          tone="brand"
          href="/dashboard/seller/listings"
        />
        <StatCard
          label="Total views"
          value={formatNumber(overview.listings.totalViews)}
          hint={`Avg. listing price ${formatPrice(overview.listings.averagePrice)}`}
          icon={Eye}
          tone="plum"
          href="/dashboard/seller/listings"
        />
        <StatCard
          label="Seller rating"
          value={overview.reviews.totalReviews > 0 ? overview.reviews.averageRating.toFixed(1) : "—"}
          hint={`${overview.reviews.totalReviews} review${overview.reviews.totalReviews === 1 ? "" : "s"}`}
          icon={Star}
          tone="amber"
          href="/dashboard/seller/reviews"
        />
        <StatCard
          label="Unread notifications"
          value={overview.unreadNotifications}
          hint="Order, payment and review updates"
          icon={Bell}
          tone="red"
          href="/dashboard/notifications"
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader
            title="Monthly sales"
            description="Last 6 months of seller activity."
            action={
              <div className="flex rounded-full border border-line bg-cream p-0.5" role="group" aria-label="Chart metric">
                {METRIC_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setMetric(option.value)}
                    aria-pressed={metric === option.value}
                    className={cn(
                      "rounded-full px-2.5 py-1 text-[11px] font-semibold transition",
                      metric === option.value
                        ? "bg-brand text-white shadow-soft"
                        : "text-muted hover:text-ink",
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
              height={200}
              emptyLabel="No sales recorded in the last 6 months yet."
            />
            <div className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-4 text-center text-xs">
              <div className="rounded-xl bg-cream/70 px-2 py-2.5">
                <p className="font-display text-base font-bold text-ink">{formatPrice(overview.orders.revenueThisMonth)}</p>
                <p className="mt-0.5 text-muted">This month</p>
              </div>
              <div className="rounded-xl bg-cream/70 px-2 py-2.5">
                <p className="font-display text-base font-bold text-ink">{overview.orders.shippedOrders}</p>
                <p className="mt-0.5 text-muted">Shipped</p>
              </div>
              <div className="rounded-xl bg-cream/70 px-2 py-2.5">
                <p className="font-display text-base font-bold text-ink">{overview.orders.refundedOrders}</p>
                <p className="mt-0.5 text-muted">Refunded</p>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Top listings"
            description="Your best performers by revenue."
            action={
              <Link
                href="/dashboard/seller/listings"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
              >
                All listings
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            }
          />
          <CardBody className="space-y-3">
            {overview.topListings.length === 0 ? (
              <EmptyState
                icon={Package}
                title="No listings yet"
                description="Create your first listing to start selling on Bechedaw.com."
                action={
                  <Link href="/dashboard/seller/listings/create" className={buttonClasses({ variant: "primary", size: "sm" })}>
                    <PlusCircle className="h-4 w-4" aria-hidden="true" />
                    Add listing
                  </Link>
                }
                className="py-8"
              />
            ) : (
              overview.topListings.map((listing) => {
                const editable = listing.status !== "sold";
                return (
                  <div
                    key={listing.id}
                    className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3"
                  >
                    <Thumb src={listing.image} alt={listing.title} className="h-14 w-14" />
                    <div className="min-w-0 flex-1">
                      <Link
                        href={editable ? `/dashboard/seller/listings/${listing.id}/edit` : `/listings/${listing.id}`}
                        className="line-clamp-1 text-sm font-bold text-ink transition hover:text-brand"
                      >
                        {listing.title}
                      </Link>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <Badge tone={listingStatusTone(listing.status)}>{listingStatusLabel(listing.status)}</Badge>
                        <span className="text-[11px] text-muted">{conditionLabel(listing.condition)}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-muted">
                        {listing.salesCount} sold · {formatNumber(listing.views)} views
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-display text-sm font-bold text-ink">{formatPrice(listing.revenue)}</p>
                      <p className="mt-0.5 text-[11px] text-muted">Listed {formatPrice(listing.price)}</p>
                    </div>
                  </div>
                );
              })
            )}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Recent orders"
          description="Latest paid orders for your shop."
          action={
            <Link
              href="/dashboard/seller/sales"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
            >
              View all sales
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          }
        />
        <CardBody className="space-y-3">
          {overview.recentOrders.length === 0 ? (
            <EmptyState
              icon={TrendingUp}
              title="No orders yet"
              description="Share your listings with your community. Paid orders will show up here as soon as they are confirmed."
              action={
                <Link href="/dashboard/seller/listings/create" className={buttonClasses({ variant: "outline", size: "sm" })}>
                  Add a listing
                </Link>
              }
              className="py-8"
            />
          ) : (
            overview.recentOrders.map((order) => (
              <Link
                key={order.id}
                href={`/dashboard/orders/${order.id}`}
                className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3 transition hover:border-brand/30 hover:shadow-soft sm:gap-4"
              >
                <Thumb src={order.listingImage} alt={order.listingTitle} className="h-16 w-16" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-ink">{order.listingTitle}</span>
                  <span className="mt-0.5 block truncate text-xs text-muted">
                    {order.orderNumber} · Buyer: {order.buyer?.name || "Customer"}
                  </span>
                  <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <Badge tone={orderStatusTone(order.status)}>{orderStatusLabel(order.status)}</Badge>
                    <Badge tone={paymentStatusTone(order.paymentStatus)}>
                      {paymentStatusLabel(order.paymentStatus)}
                    </Badge>
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block font-display text-base font-bold text-ink">{formatPrice(order.amount)}</span>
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

export default function SellerDashboardPage() {
  const { user } = useAuth();
  const approved = user?.role === "seller" && user.sellerStatus === "approved";
  return approved ? <SellerApprovedOverview /> : <SellerPendingView />;
}
