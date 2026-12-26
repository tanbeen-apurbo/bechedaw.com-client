"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Circle,
  CreditCard,
  ImageOff,
  MapPin,
  Package,
  RefreshCw,
  RotateCcw,
  Send,
  Star,
  Truck,
  User as UserIcon,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/context/toast-context";
import { api, getErrorMessage, isApiError } from "@/lib/api";
import {
  conditionLabel,
  formatDate,
  formatDateTime,
  formatPrice,
  orderStatusLabel,
  orderStatusTone,
  paymentStatusLabel,
  paymentStatusTone,
  resolveImageUrl,
} from "@/lib/format";
import type { CheckoutResponse, Order, PaymentStatusResult } from "@/lib/types";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState, InlineAlert } from "@/components/ui/empty-state";
import { Label, Textarea } from "@/components/ui/field";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { StarInput, Stars } from "@/components/ui/stars";

interface OrderDetailViewProps {
  orderId: string;
  backHref: string;
  backLabel: string;
}

const MAX_POLL_ATTEMPTS = 10;
const POLL_INTERVAL_MS = 3000;

export function OrderDetailView({ orderId, backHref, backLabel }: OrderDetailViewProps) {
  const { user } = useAuth();
  const { success, error: toastError, info } = useToast();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [refundOpen, setRefundOpen] = useState(false);
  const [refundReason, setRefundReason] = useState("");
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [polling, setPolling] = useState(false);
  const [pollExhausted, setPollExhausted] = useState(false);
  const pollAttempts = useRef(0);

  const load = useCallback(
    async (options: { silent?: boolean } = {}) => {
      if (!options.silent) setLoading(true);
      try {
        const { data } = await api.get<Order>(`/orders/${orderId}`);
        setOrder(data);
        setLoadError(null);
        setNotFound(false);
        return data;
      } catch (err) {
        if (isApiError(err) && err.status === 404) {
          setNotFound(true);
          setOrder(null);
        } else if (!options.silent) {
          setLoadError(getErrorMessage(err, "Could not load this order."));
        }
        return null;
      } finally {
        if (!options.silent) setLoading(false);
      }
    },
    [orderId],
  );

  useEffect(() => {
    void load();
  }, [load]);

  // While a buyer has an unpaid pending order with a Stripe session, poll the server-side
  // sync endpoint a bounded number of times. A network failure never clears the session token.
  const shouldPoll = Boolean(
    order &&
      order.permissions?.canRetryPayment &&
      order.payment?.stripeSessionId &&
      order.status === "pending" &&
      order.paymentStatus === "unpaid",
  );

  useEffect(() => {
    if (!shouldPoll) {
      setPolling(false);
      return;
    }
    let cancelled = false;
    pollAttempts.current = 0;
    setPollExhausted(false);

    const tick = async () => {
      if (cancelled) return;
      pollAttempts.current += 1;
      setPolling(true);
      try {
        const { data } = await api.get<PaymentStatusResult>(`/payments/status/${orderId}`);
        if (cancelled) return;
        if (data.paid || data.status !== "pending") {
          setPolling(false);
          await load({ silent: true });
          if (data.paid) success("Payment confirmed! Your order is now confirmed.");
          else if (data.status === "refunded") info(data.message ?? "This payment was refunded.");
          else if (data.status === "expired") info("The checkout session expired. You can retry payment.");
          return;
        }
      } catch {
        // Keep polling on transient failures; the token stays intact.
      }
      if (cancelled) return;
      if (pollAttempts.current >= MAX_POLL_ATTEMPTS) {
        setPolling(false);
        setPollExhausted(true);
        return;
      }
      window.setTimeout(() => void tick(), POLL_INTERVAL_MS);
    };

    const timer = window.setTimeout(() => void tick(), POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [shouldPoll, orderId, load, success, info]);

  const runAction = async (key: string, fn: () => Promise<void>) => {
    if (busyAction) return;
    setBusyAction(key);
    setActionError(null);
    try {
      await fn();
    } catch (err) {
      const message = getErrorMessage(err, "Something went wrong. Please try again.");
      setActionError(message);
      toastError(message);
    } finally {
      setBusyAction(null);
    }
  };

  const handlePay = () =>
    runAction("pay", async () => {
      const { data } = await api.post<CheckoutResponse>(`/orders/${orderId}/pay`);
      if (data?.url) {
        window.location.assign(data.url);
        return;
      }
      throw new Error("Stripe did not return a checkout URL. Please try again.");
    });

  const handleCancel = () =>
    runAction("cancel", async () => {
      const { data } = await api.patch<Order>(`/orders/${orderId}/cancel`);
      setOrder(data);
      setCancelOpen(false);
      success("Order cancelled.");
    });

  const handleShip = () =>
    runAction("ship", async () => {
      const { data } = await api.patch<Order>(`/orders/${orderId}/ship`);
      setOrder(data);
      success("Order marked as shipped. The buyer has been notified.");
    });

  const handleDeliver = () =>
    runAction("deliver", async () => {
      const { data } = await api.patch<Order>(`/orders/${orderId}/deliver`);
      setOrder(data);
      success("Delivery confirmed. You can now leave a review.");
    });

  const handleRefund = () =>
    runAction("refund", async () => {
      if (refundReason.trim().length < 3) {
        setActionError("Please provide a short refund reason.");
        return;
      }
      const { data } = await api.patch<Order>(`/orders/${orderId}/refund`, {
        reason: refundReason.trim(),
      });
      setOrder(data);
      setRefundOpen(false);
      setRefundReason("");
      success("Refund issued through Stripe.");
    });

  const handleReview = async () => {
    if (reviewRating < 1 || reviewRating > 5) {
      setReviewError("Select a rating from 1 to 5 stars.");
      return;
    }
    if (reviewComment.trim().length < 2) {
      setReviewError("Write a short comment about your experience.");
      return;
    }
    setReviewError(null);
    setBusyAction("review");
    try {
      await api.post("/reviews", {
        orderId,
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      success("Thanks! Your review has been posted.");
      setReviewRating(0);
      setReviewComment("");
      await load({ silent: true });
    } catch (err) {
      setReviewError(getErrorMessage(err, "Could not submit your review."));
    } finally {
      setBusyAction(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-5" aria-label="Loading order" role="status">
        <Skeleton className="h-5 w-32" />
        <div className="rounded-3xl border border-line bg-paper p-5 shadow-soft">
          <div className="flex flex-col gap-4 sm:flex-row">
            <Skeleton className="h-28 w-full rounded-2xl sm:w-36" />
            <div className="flex-1 space-y-3">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-6 w-2/3" />
              <Skeleton className="h-4 w-1/3" />
            </div>
          </div>
        </div>
        <div className="grid gap-5 lg:grid-cols-3">
          <Skeleton className="h-64 rounded-3xl lg:col-span-2" />
          <Skeleton className="h-64 rounded-3xl" />
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <EmptyState
        icon={Package}
        title="Order not found"
        description="This order does not exist or you do not have permission to view it."
        action={
          <Link href={backHref} className="text-sm font-semibold text-brand hover:underline">
            {backLabel}
          </Link>
        }
      />
    );
  }

  if (loadError || !order) {
    return (
      <div className="rounded-3xl border border-line bg-paper p-8 text-center shadow-soft">
        <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-danger-soft text-danger">
          <AlertCircle className="h-7 w-7" aria-hidden="true" />
        </span>
        <h2 className="font-display text-lg font-bold text-ink">Could not load this order</h2>
        <p className="mt-1.5 text-sm text-muted">{loadError ?? "Please try again."}</p>
        <Button className="mt-5" onClick={() => void load()}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Try again
        </Button>
      </div>
    );
  }

  const permissions = order.permissions;
  const image = imgFailed ? null : resolveImageUrl(order.listing?.image);
  const isBuyer = user?.id === order.buyerId;
  const hasAnyAction = Boolean(
    permissions?.canRetryPayment ||
      permissions?.canCancel ||
      permissions?.canShip ||
      permissions?.canDeliver ||
      permissions?.canRefund,
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition hover:text-brand"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {backLabel}
        </Link>
        <Button variant="outline" size="sm" onClick={() => void load()} loading={loading}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Refresh
        </Button>
      </div>

      {actionError && <InlineAlert tone="error">{actionError}</InlineAlert>}

      {polling && (
        <InlineAlert tone="info">
          <span className="inline-flex items-center gap-2">
            <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
            Checking payment status with the server…
          </span>
        </InlineAlert>
      )}
      {pollExhausted && !polling && (
        <InlineAlert tone="warning">
          We are still waiting for payment confirmation. If you completed checkout, refresh this page in a moment.
        </InlineAlert>
      )}

      {/* Order header */}
      <Card>
        <CardBody className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Order</p>
              <h2 className="mt-0.5 font-display text-xl font-bold text-ink">{order.orderNumber}</h2>
              <p className="mt-1 text-xs text-muted">Placed on {formatDateTime(order.createdAt)}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={orderStatusTone(order.status)}>{orderStatusLabel(order.status)}</Badge>
              <Badge tone={paymentStatusTone(order.paymentStatus)}>
                {paymentStatusLabel(order.paymentStatus)}
              </Badge>
            </div>
          </div>

          <div className="flex flex-col gap-4 rounded-2xl border border-line bg-cream/50 p-4 sm:flex-row">
            <div className="relative h-32 w-full shrink-0 overflow-hidden rounded-xl bg-cream sm:h-24 sm:w-32">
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
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-base font-bold text-ink">{order.listing?.title}</h3>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                {order.listing?.categoryName && <Badge tone="outline">{order.listing.categoryName}</Badge>}
                {order.listing?.condition && <Badge tone="neutral">{conditionLabel(order.listing.condition)}</Badge>}
                {order.listing?.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    {order.listing.location}
                  </span>
                )}
              </div>
              <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-display text-xl font-bold text-ink">{formatPrice(order.amount)}</span>
                <span className="text-xs text-muted">
                  {order.currency} · item price at time of purchase
                </span>
              </div>
            </div>
          </div>

          {hasAnyAction && (
            <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
              {permissions?.canRetryPayment && (
                <Button onClick={() => void handlePay()} loading={busyAction === "pay"}>
                  <CreditCard className="h-4 w-4" aria-hidden="true" />
                  Pay now with Stripe
                </Button>
              )}
              {permissions?.canCancel && (
                <Button variant="outline" onClick={() => setCancelOpen(true)} disabled={Boolean(busyAction)}>
                  Cancel order
                </Button>
              )}
              {permissions?.canShip && (
                <Button onClick={() => void handleShip()} loading={busyAction === "ship"}>
                  <Truck className="h-4 w-4" aria-hidden="true" />
                  Mark as shipped
                </Button>
              )}
              {permissions?.canDeliver && (
                <Button onClick={() => void handleDeliver()} loading={busyAction === "deliver"}>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Confirm delivery
                </Button>
              )}
              {permissions?.canRefund && (
                <Button variant="danger" onClick={() => setRefundOpen(true)} disabled={Boolean(busyAction)}>
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Issue refund
                </Button>
              )}
            </div>
          )}
        </CardBody>
      </Card>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {/* Timeline */}
          <Card>
            <CardHeader title="Order timeline" description="Every step is recorded by the server." />
            <CardBody>
              <ol className="space-y-0">
                {(order.timeline ?? []).map((step, index, list) => (
                  <li key={step.key} className="relative flex gap-3 pb-5 last:pb-0">
                    {index < list.length - 1 && (
                      <span
                        className={`absolute left-[13px] top-7 h-[calc(100%-1.5rem)] w-0.5 ${
                          step.done ? "bg-brand/30" : "bg-line"
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                        step.done ? "bg-brand text-white" : "border border-line bg-cream text-muted"
                      }`}
                    >
                      {step.done ? (
                        <Check className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Circle className="h-3 w-3" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0 pt-0.5">
                      <p className={`text-sm font-semibold ${step.done ? "text-ink" : "text-muted"}`}>
                        {step.label}
                      </p>
                      <p className="text-xs text-muted">{step.at ? formatDateTime(step.at) : "Pending"}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </CardBody>
          </Card>

          {/* Review */}
          <Card>
            <CardHeader
              title="Review"
              description="Reviews are tied to delivered orders and help other buyers."
            />
            <CardBody>
              {order.review ? (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Stars value={order.review.rating} size={18} />
                    <span className="text-sm font-semibold text-ink">{order.review.rating}.0</span>
                    <span className="text-xs text-muted">· {formatDate(order.review.createdAt)}</span>
                  </div>
                  <p className="text-sm leading-6 text-ink/85">{order.review.comment}</p>
                </div>
              ) : permissions?.canReview ? (
                <div className="space-y-4">
                  <div>
                    <Label required>Your rating</Label>
                    <StarInput value={reviewRating} onChange={setReviewRating} disabled={busyAction === "review"} />
                  </div>
                  <div>
                    <Label htmlFor="review-comment" required hint={`${reviewComment.length}/1000`}>
                      Your review
                    </Label>
                    <Textarea
                      id="review-comment"
                      value={reviewComment}
                      onChange={(event) => setReviewComment(event.target.value)}
                      maxLength={1000}
                      placeholder="How was the item and the seller? Share your experience…"
                      disabled={busyAction === "review"}
                    />
                  </div>
                  {reviewError && <InlineAlert tone="error">{reviewError}</InlineAlert>}
                  <Button onClick={() => void handleReview()} loading={busyAction === "review"}>
                    <Star className="h-4 w-4" aria-hidden="true" />
                    Submit review
                  </Button>
                </div>
              ) : (
                <p className="text-sm leading-6 text-muted">
                  {isBuyer
                    ? order.status === "delivered"
                      ? "This order has already been reviewed."
                      : "You can leave a review after the seller ships the item and you confirm delivery."
                    : "No review has been left for this order yet."}
                </p>
              )}
            </CardBody>
          </Card>
        </div>

        <div className="space-y-5">
          {/* Payment summary */}
          <Card>
            <CardHeader title="Payment" />
            <CardBody className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted">Payment status</span>
                <Badge tone={paymentStatusTone(order.paymentStatus)}>
                  {paymentStatusLabel(order.paymentStatus)}
                </Badge>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted">Amount</span>
                <span className="font-semibold text-ink">{formatPrice(order.amount)}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted">Method</span>
                <span className="font-medium capitalize text-ink">{order.payment?.method ?? "Stripe"}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted">Transaction</span>
                <span className="max-w-[60%] truncate font-mono text-xs text-ink/80" title={order.transactionId ?? undefined}>
                  {order.transactionId ?? order.payment?.transactionId ?? "—"}
                </span>
              </div>
              {order.paidAt && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted">Paid at</span>
                  <span className="text-xs font-medium text-ink">{formatDateTime(order.paidAt)}</span>
                </div>
              )}
              {order.refundedAt && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted">Refunded at</span>
                  <span className="text-xs font-medium text-ink">{formatDateTime(order.refundedAt)}</span>
                </div>
              )}
              {order.cancelledAt && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted">Cancelled at</span>
                  <span className="text-xs font-medium text-ink">{formatDateTime(order.cancelledAt)}</span>
                </div>
              )}
              <p className="rounded-xl bg-cream/70 px-3 py-2 text-xs leading-5 text-muted">
                Payments are verified server-side with Stripe. Bechedaw never stores card details.
              </p>
            </CardBody>
          </Card>

          {/* Shipping */}
          <Card>
            <CardHeader title="Shipping" />
            <CardBody className="space-y-3 text-sm">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">Address</p>
                <p className="mt-1 whitespace-pre-line leading-6 text-ink">{order.shippingAddress}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">Phone</p>
                <p className="mt-1 font-medium text-ink">{order.shippingPhone}</p>
              </div>
            </CardBody>
          </Card>

          {/* People */}
          <Card>
            <CardHeader title="People" />
            <CardBody className="space-y-4">
              {order.buyer && (
                <div className="flex items-start gap-3">
                  <Avatar src={order.buyer.profileImage} name={order.buyer.name} size="md" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted">Buyer</p>
                    <p className="truncate text-sm font-bold text-ink">{order.buyer.name}</p>
                    <p className="truncate text-xs text-muted">{order.buyer.email}</p>
                    {order.buyer.phone && <p className="text-xs text-muted">{order.buyer.phone}</p>}
                  </div>
                </div>
              )}
              {order.seller && (
                <div className="flex items-start gap-3 border-t border-line pt-4">
                  <Avatar src={order.seller.profileImage} name={order.seller.name} size="md" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted">Seller</p>
                    <p className="truncate text-sm font-bold text-ink">
                      {order.seller.businessName || order.seller.name}
                    </p>
                    <p className="truncate text-xs text-muted">{order.seller.email}</p>
                    {order.seller.phone && <p className="text-xs text-muted">{order.seller.phone}</p>}
                  </div>
                </div>
              )}
              {!order.buyer && !order.seller && (
                <p className="flex items-center gap-2 text-sm text-muted">
                  <UserIcon className="h-4 w-4" aria-hidden="true" />
                  Contact details are not available for this view.
                </p>
              )}
            </CardBody>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={handleCancel}
        title="Cancel this order?"
        description="This unpaid order will be cancelled and any open Stripe checkout session will be expired. You can always start a new order later."
        confirmLabel="Cancel order"
        cancelLabel="Keep order"
        tone="danger"
        loading={busyAction === "cancel"}
      />

      <Modal
        open={refundOpen}
        onClose={() => {
          if (busyAction !== "refund") setRefundOpen(false);
        }}
        title="Issue a refund"
        description={`Refund ${formatPrice(order.amount)} for order ${order.orderNumber} through Stripe. The listing will be relisted if it was sold.`}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setRefundOpen(false)} disabled={busyAction === "refund"}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => void handleRefund()} loading={busyAction === "refund"}>
              Refund {formatPrice(order.amount)}
            </Button>
          </>
        }
      >
        <Label htmlFor="refund-reason" required>
          Reason for refund
        </Label>
        <Textarea
          id="refund-reason"
          value={refundReason}
          onChange={(event) => setRefundReason(event.target.value)}
          placeholder="e.g. Item was not as described after review"
          maxLength={400}
          data-autofocus
        />
        <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          The buyer and seller are notified automatically.
        </p>
      </Modal>
    </div>
  );
}
