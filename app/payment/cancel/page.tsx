"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CreditCard,
  Home,
  ImageOff,
  Package,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/context/toast-context";
import { api, getErrorMessage, isApiError } from "@/lib/api";
import { formatPrice, orderStatusLabel, resolveImageUrl } from "@/lib/format";
import type { CheckoutResponse, Order } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { InlineAlert } from "@/components/ui/empty-state";
import { PageLoader } from "@/components/ui/spinner";

function PaymentCancelContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user, loading, authError, refreshUser } = useAuth();
  const { info } = useToast();

  const orderId = (searchParams.get("order_id") || searchParams.get("orderId") || "").trim();
  const nextPath = searchParams.toString() ? `${pathname}?${searchParams.toString()}` : pathname;

  const [order, setOrder] = useState<Order | null>(null);
  const [orderLoading, setOrderLoading] = useState(false);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  const loadOrder = useCallback(async () => {
    if (!orderId) return;
    setOrderLoading(true);
    try {
      const { data } = await api.get<Order>(`/orders/${orderId}`);
      setOrder(data);
    } catch {
      // The cancellation message is still safe to show without the order summary.
      setOrder(null);
    } finally {
      setOrderLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    if (!user || !orderId) return;
    void loadOrder();
  }, [user, orderId, loadOrder]);

  useEffect(() => {
    if (loading || user || authError) return;
    if (!orderId) return;
    router.replace(`/login?next=${encodeURIComponent(nextPath)}`);
  }, [authError, loading, nextPath, orderId, router, user]);

  const handleRetryPayment = async () => {
    if (!order || paying) return;
    setPaying(true);
    setPayError(null);
    try {
      const { data } = await api.post<CheckoutResponse>(`/orders/${order.id}/pay`);
      if (data?.url) {
        // Keep the token intact across the redirect to Stripe Checkout.
        window.location.assign(data.url);
        return;
      }
      setPayError("Stripe did not return a checkout URL. Please try again.");
    } catch (err) {
      if (isApiError(err) && err.code === "STRIPE_NOT_CONFIGURED") {
        setPayError(
          "Stripe Checkout is not configured on this server yet, so a new payment session cannot be created. Your account is still signed in.",
        );
      } else {
        setPayError(getErrorMessage(err, "Could not restart checkout. Please try again."));
      }
    } finally {
      setPaying(false);
    }
  };

  useEffect(() => {
    if (payError) info("Your payment was not restarted. Check the message on screen.");
  }, [payError, info]);

  if (loading) {
    return <PageLoader label="Checking your session…" />;
  }

  if (!user) {
    if (authError) {
      return (
        <div className="container-page py-14">
          <div className="mx-auto max-w-md rounded-3xl border border-line bg-paper p-8 text-center shadow-card">
            <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft text-accent-dark">
              <ShieldAlert className="h-7 w-7" aria-hidden="true" />
            </span>
            <h1 className="font-display text-xl font-bold text-ink">We could not verify your session</h1>
            <p className="mt-2 text-sm leading-6 text-muted">
              {authError} You are still signed in — check your connection and try again.
            </p>
            <Button className="mt-5" onClick={() => void refreshUser()}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Try again
            </Button>
          </div>
        </div>
      );
    }
    return (
      <div className="container-page py-14">
        <div className="mx-auto w-full max-w-xl rounded-4xl border border-line bg-paper p-8 text-center shadow-card">
          <span className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-cream text-muted">
            <XCircle className="h-8 w-8" aria-hidden="true" />
          </span>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Checkout cancelled</p>
          <h1 className="mt-1.5 font-display text-2xl font-bold text-ink sm:text-3xl">Payment was cancelled</h1>
          <p className="mt-2.5 text-sm leading-6 text-muted">
            No payment was taken. Sign in with the account you used at checkout to see your order and try again.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Link href={`/login?next=${encodeURIComponent(nextPath)}`} className={buttonClasses({ variant: "primary" })}>
              Sign in
            </Link>
            <Link href="/listings" className={buttonClasses({ variant: "outline" })}>
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              Continue shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const image = order ? resolveImageUrl(order.listing?.image) : null;
  const canRetry = Boolean(order?.permissions?.canRetryPayment && order?.status === "pending");
  const orderLink = order ? `/dashboard/user/orders/${order.id}` : orderId ? `/dashboard/user/orders/${orderId}` : "/dashboard/user/orders";
  const listingLink = order?.listingId ? `/listings/${order.listingId}` : "/listings";

  return (
    <div className="container-page py-12 lg:py-16">
      <div className="mx-auto w-full max-w-xl">
        <Card className="rounded-4xl shadow-card">
          <CardBody className="space-y-6 p-6 sm:p-8">
            <div className="text-center">
              <span className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-cream text-muted">
                <XCircle className="h-8 w-8" aria-hidden="true" />
              </span>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Checkout cancelled</p>
              <h1 className="mt-1.5 text-balance font-display text-2xl font-bold text-ink sm:text-3xl">
                Payment was cancelled — no charge was made
              </h1>
              <p className="mx-auto mt-2.5 max-w-md text-sm leading-6 text-muted">
                You left Stripe Checkout before completing payment, so nothing was charged. Your order is still waiting
                and you can try again whenever you are ready.
              </p>
            </div>

            <InlineAlert tone="success">
              <span className="inline-flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  <strong>No payment was taken.</strong> Your Bechedaw account is still signed in, and any open checkout
                  attempt will not confirm an order.
                </span>
              </span>
            </InlineAlert>

            {orderLoading && (
              <div className="flex items-center justify-center gap-2 rounded-2xl border border-line bg-cream/50 p-4 text-sm text-muted" role="status">
                <RefreshCw className="h-4 w-4 animate-spin text-brand" aria-hidden="true" />
                Loading your order summary…
              </div>
            )}

            {order && (
              <div className="rounded-2xl border border-line bg-cream/50 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="relative h-20 w-full shrink-0 overflow-hidden rounded-xl bg-cream sm:h-16 sm:w-20">
                    {image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={image} alt={order.listing?.title ?? "Ordered item"} className="h-full w-full object-cover" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-muted">
                        <ImageOff className="h-5 w-5" aria-hidden="true" />
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                      Order {order.orderNumber}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-sm font-bold text-ink">
                      {order.listing?.title ?? "Bechedaw listing"}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <Badge tone="amber">{orderStatusLabel(order.status)}</Badge>
                      <span className="font-display text-base font-bold text-brand">{formatPrice(order.amount)}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {payError && (
              <InlineAlert tone="error">
                <span className="inline-flex items-start gap-2">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  {payError}
                </span>
              </InlineAlert>
            )}

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-center">
              {canRetry && order && (
                <Button size="lg" onClick={() => void handleRetryPayment()} loading={paying}>
                  <CreditCard className="h-4 w-4" aria-hidden="true" />
                  Try payment again
                </Button>
              )}
              {order && (
                <Link
                  href={orderLink}
                  className={buttonClasses({ variant: canRetry ? "outline" : "primary", size: "lg" })}
                >
                  <Package className="h-4 w-4" aria-hidden="true" />
                  View order details
                </Link>
              )}
              {order && (
                <Link href={listingLink} className={buttonClasses({ variant: "outline", size: "lg" })}>
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Back to listing
                </Link>
              )}
            </div>

            {!order && !orderLoading && (
              <div className="flex flex-wrap justify-center gap-2">
                <Link href="/dashboard/user/orders" className={buttonClasses({ variant: "primary" })}>
                  <Package className="h-4 w-4" aria-hidden="true" />
                  View my orders
                </Link>
                <Link href="/listings" className={buttonClasses({ variant: "outline" })}>
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                  Browse listings
                </Link>
              </div>
            )}

            {order && order.status !== "pending" && (
              <p className="text-center text-xs leading-5 text-muted">
                This order is no longer awaiting payment, so a new checkout is not available.{" "}
                <Link href={listingLink} className="font-semibold text-brand hover:underline">
                  View the listing
                </Link>{" "}
                or{" "}
                <Link href="/listings" className="font-semibold text-brand hover:underline">
                  browse similar items
                </Link>
                .
              </p>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3 border-t border-line pt-4 text-xs text-muted">
              <Link href="/" className="inline-flex items-center gap-1 font-semibold hover:text-brand">
                <Home className="h-3.5 w-3.5" aria-hidden="true" />
                Home
              </Link>
              <Link href="/contact" className="font-semibold hover:text-brand">
                Need help?
              </Link>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

export default function PaymentCancelPage() {
  return (
    <Suspense
      fallback={
        <div className="container-page py-14">
          <PageLoader label="Loading checkout status…" />
        </div>
      }
    >
      <PaymentCancelContent />
    </Suspense>
  );
}
