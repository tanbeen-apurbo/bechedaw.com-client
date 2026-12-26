"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  CreditCard,
  Home,
  ImageOff,
  Package,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { api, getErrorMessage, isApiError } from "@/lib/api";
import { formatPrice, orderStatusLabel, resolveImageUrl } from "@/lib/format";
import type { Order, PaymentStatusResult } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { InlineAlert } from "@/components/ui/empty-state";
import { PageLoader } from "@/components/ui/spinner";

const MAX_POLL_ATTEMPTS = 10;
const POLL_INTERVAL_MS = 3000;

type Phase = "verifying" | "polling" | "result" | "error";

function PaymentSuccessContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user, loading, authError, refreshUser } = useAuth();

  const sessionId = (searchParams.get("session_id") || searchParams.get("sessionId") || "").trim();
  const nextPath = searchParams.toString() ? `${pathname}?${searchParams.toString()}` : pathname;

  const [phase, setPhase] = useState<Phase>("verifying");
  const [result, setResult] = useState<PaymentStatusResult | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [pollAttempt, setPollAttempt] = useState(0);
  const [pollExhausted, setPollExhausted] = useState(false);

  const autoRanRef = useRef(false);
  const runRef = useRef(0);
  const pollAttemptsRef = useRef(0);
  const pollTimerRef = useRef<number | null>(null);

  const clearPollTimer = useCallback(() => {
    if (pollTimerRef.current !== null) {
      window.clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const loadOrder = useCallback(async (orderId: string) => {
    try {
      const { data } = await api.get<Order>(`/orders/${orderId}`);
      setOrder(data);
    } catch {
      // The summary card is optional; the payment result is still authoritative.
    }
  }, []);

  const schedulePoll = useCallback(
    (orderId: string) => {
      clearPollTimer();
      pollAttemptsRef.current = 0;
      setPollAttempt(0);
      setPollExhausted(false);
      setPhase("polling");

      const tick = async () => {
        pollAttemptsRef.current += 1;
        setPollAttempt(pollAttemptsRef.current);
        try {
          // A network failure here never clears the stored token; polling simply continues.
          const { data } = await api.get<PaymentStatusResult>(`/payments/status/${orderId}`);
          if (data.paid || data.status !== "pending") {
            clearPollTimer();
            setResult(data);
            setPhase("result");
            if (data.orderId) void loadOrder(data.orderId);
            return;
          }
        } catch {
          // Transient errors are tolerated while polling.
        }
        if (pollAttemptsRef.current >= MAX_POLL_ATTEMPTS) {
          clearPollTimer();
          setPollExhausted(true);
          setPhase("result");
          return;
        }
        pollTimerRef.current = window.setTimeout(() => void tick(), POLL_INTERVAL_MS);
      };

      pollTimerRef.current = window.setTimeout(() => void tick(), POLL_INTERVAL_MS);
    },
    [clearPollTimer, loadOrder],
  );

  const verify = useCallback(async () => {
    if (!sessionId) return;
    const runId = ++runRef.current;
    clearPollTimer();
    setPhase("verifying");
    setError(null);
    setErrorCode(null);
    setPollExhausted(false);
    try {
      const { data } = await api.post<PaymentStatusResult>("/payments/verify", { sessionId });
      if (runRef.current !== runId) return;
      setResult(data);
      if (data.orderId) void loadOrder(data.orderId);
      if (data.status === "pending" && data.orderId) {
        schedulePoll(data.orderId);
      } else {
        setPhase("result");
      }
    } catch (err) {
      if (runRef.current !== runId) return;
      setError(getErrorMessage(err, "We could not verify your payment right now."));
      setErrorCode(isApiError(err) ? err.code : null);
      setPhase("error");
    }
  }, [sessionId, loadOrder, schedulePoll, clearPollTimer]);

  // Start verification once the live session is known and a checkout session id is present.
  useEffect(() => {
    if (!user || !sessionId || autoRanRef.current) return;
    autoRanRef.current = true;
    void verify();
  }, [user, sessionId, verify]);

  // If there is no valid session, send the buyer to login and bring them straight back here.
  useEffect(() => {
    if (loading || user || authError) return;
    if (!sessionId) return;
    router.replace(`/login?next=${encodeURIComponent(nextPath)}`);
  }, [authError, loading, nextPath, router, sessionId, user]);

  useEffect(() => {
    return () => {
      runRef.current += 1;
      clearPollTimer();
    };
  }, [clearPollTimer]);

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
              {authError} You are still signed in — check your connection and try again. Your payment is safe.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Button onClick={() => void refreshUser()}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Try again
              </Button>
              <Link href="/" className={buttonClasses({ variant: "outline" })}>
                Back to home
              </Link>
            </div>
          </div>
        </div>
      );
    }
    return (
      <div className="container-page py-14">
        <div className="mx-auto max-w-md rounded-3xl border border-line bg-paper p-8 text-center shadow-card">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
            <CreditCard className="h-7 w-7" aria-hidden="true" />
          </span>
          <h1 className="font-display text-xl font-bold text-ink">Sign in to confirm your payment</h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            Please sign in with the account you used at checkout. We will bring you back to this page to verify your
            payment securely.
          </p>
          <Link
            href={`/login?next=${encodeURIComponent(nextPath)}`}
            className={buttonClasses({ variant: "primary", className: "mt-5" })}
          >
            Continue to login
          </Link>
        </div>
      </div>
    );
  }

  if (!sessionId) {
    return (
      <div className="container-page py-14">
        <ResultShell
          icon={<AlertCircle className="h-8 w-8" aria-hidden="true" />}
          iconClass="bg-accent-soft text-accent-dark"
          eyebrow="Payment verification"
          title="Missing checkout reference"
          description="This page needs the Stripe checkout session reference to verify a payment. If you completed a purchase, open your orders to see its status."
        >
          <div className="flex flex-wrap justify-center gap-2">
            <Link href="/dashboard/user/orders" className={buttonClasses({ variant: "primary" })}>
              <Package className="h-4 w-4" aria-hidden="true" />
              View my orders
            </Link>
            <Link href="/listings" className={buttonClasses({ variant: "outline" })}>
              Browse listings
            </Link>
          </div>
        </ResultShell>
      </div>
    );
  }

  if (phase === "verifying") {
    return (
      <div className="container-page py-14">
        <ResultShell
          icon={<RefreshCw className="h-8 w-8 animate-spin" aria-hidden="true" />}
          iconClass="bg-brand-soft text-brand"
          eyebrow="Please wait"
          title="Verifying your payment with Stripe…"
          description="We are confirming your payment securely with the server. Please keep this page open — this usually takes only a few seconds."
        >
          <p className="text-xs text-muted">You will stay signed in the whole time.</p>
        </ResultShell>
      </div>
    );
  }

  if (phase === "polling") {
    return (
      <div className="container-page py-14">
        <ResultShell
          icon={<RefreshCw className="h-8 w-8 animate-spin" aria-hidden="true" />}
          iconClass="bg-info-soft text-info"
          eyebrow="Payment processing"
          title="Waiting for payment confirmation…"
          description="Stripe has not finished confirming this payment yet. We are checking the status automatically — please keep this page open."
        >
          <div className="space-y-2">
            <div className="mx-auto h-2 w-full max-w-xs overflow-hidden rounded-full bg-line/70" role="progressbar" aria-valuemin={0} aria-valuemax={MAX_POLL_ATTEMPTS} aria-valuenow={pollAttempt} aria-label="Payment status checks">
              <div
                className="h-full rounded-full bg-brand transition-all duration-500"
                style={{ width: `${Math.max(8, (pollAttempt / MAX_POLL_ATTEMPTS) * 100)}%` }}
              />
            </div>
            <p className="text-xs font-medium text-muted" role="status">
              Checking status — attempt {pollAttempt} of {MAX_POLL_ATTEMPTS}
            </p>
          </div>
        </ResultShell>
      </div>
    );
  }

  if (phase === "error" || !result) {
    const stripeMissing = errorCode === "STRIPE_NOT_CONFIGURED";
    return (
      <div className="container-page py-14">
        <ResultShell
          icon={<AlertCircle className="h-8 w-8" aria-hidden="true" />}
          iconClass="bg-danger-soft text-danger-dark"
          eyebrow="Verification problem"
          title="We could not verify your payment"
          description={
            stripeMissing
              ? "Stripe payments are not configured on this server yet, so this checkout session cannot be verified. If you were redirected here from a real Stripe checkout, keep your receipt and contact support."
              : error ?? "Something went wrong while checking your payment status. You are still signed in."
          }
        >
          <div className="space-y-4">
            <InlineAlert tone="info">
              You are still signed in. We never log you out because of a payment or network error — you can safely retry
              verification.
            </InlineAlert>
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={() => void verify()}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Try verification again
              </Button>
              <Link href="/dashboard/user/orders" className={buttonClasses({ variant: "outline" })}>
                <Package className="h-4 w-4" aria-hidden="true" />
                View my orders
              </Link>
              <Link href="/contact" className={buttonClasses({ variant: "ghost" })}>
                Contact support
              </Link>
            </div>
            {error && <p className="break-words text-xs text-muted">Reference: {errorCode ?? "PAYMENT_VERIFY_FAILED"}</p>}
          </div>
        </ResultShell>
      </div>
    );
  }

  const orderImage = order ? resolveImageUrl(order.listing?.image) : null;
  const orderLink = `/dashboard/user/orders/${result.orderId}`;
  const listingLink = order?.listingId ? `/listings/${order.listingId}` : "/listings";

  const orderSummary = result.orderId && (
    <div className="rounded-2xl border border-line bg-cream/50 p-4 text-left">
      <div className="flex items-center gap-3">
        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-cream">
          {orderImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={orderImage} alt={order?.listing?.title ?? "Ordered item"} className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-muted">
              <ImageOff className="h-5 w-5" aria-hidden="true" />
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            Order {result.orderNumber || order?.orderNumber || ""}
          </p>
          <p className="mt-0.5 line-clamp-2 text-sm font-bold text-ink">
            {order?.listing?.title ?? "Your Bechedaw order"}
          </p>
          {order && (
            <p className="mt-0.5 text-sm font-extrabold text-brand">{formatPrice(order.amount)}</p>
          )}
        </div>
        {order && (
          <Badge tone={order.status === "delivered" ? "green" : "blue"}>{orderStatusLabel(order.status)}</Badge>
        )}
      </div>
    </div>
  );

  if (result.status === "paid") {
    return (
      <div className="container-page py-14">
        <ResultShell
          icon={<CheckCircle2 className="h-8 w-8" aria-hidden="true" />}
          iconClass="bg-brand-soft text-brand"
          eyebrow="Payment confirmed"
          title="Thank you! Your order is confirmed."
          description="Your payment was verified securely with Stripe. The seller has been notified and will ship your item soon."
        >
          <div className="space-y-4">
            {orderSummary}
            <dl className="grid gap-2 rounded-2xl border border-line bg-white p-4 text-left text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Order number</dt>
                <dd className="mt-0.5 font-mono text-xs font-semibold text-ink">
                  {result.orderNumber || order?.orderNumber || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Payment status</dt>
                <dd className="mt-0.5 font-semibold text-brand-dark">Paid</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Transaction ID</dt>
                <dd className="mt-0.5 truncate font-mono text-xs text-ink/80" title={result.transactionId}>
                  {result.transactionId || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Amount</dt>
                <dd className="mt-0.5 font-semibold text-ink">
                  {order ? formatPrice(order.amount) : "Paid in full"}
                </dd>
              </div>
            </dl>
            <div className="flex flex-wrap justify-center gap-2">
              <Link href={orderLink} className={buttonClasses({ variant: "primary" })}>
                <Package className="h-4 w-4" aria-hidden="true" />
                View order
              </Link>
              <Link href="/listings" className={buttonClasses({ variant: "outline" })}>
                Continue browsing
              </Link>
            </div>
            <p className="flex items-center justify-center gap-1.5 text-xs text-muted">
              <ShieldCheck className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
              Payments are verified server-side. Bechedaw never stores card details.
            </p>
          </div>
        </ResultShell>
      </div>
    );
  }

  if (result.status === "refunded") {
    return (
      <div className="container-page py-14">
        <ResultShell
          icon={<RotateCcw className="h-8 w-8" aria-hidden="true" />}
          iconClass="bg-[#f1eaf7] text-plum"
          eyebrow="Payment refunded"
          title="Your payment was refunded in full"
          description={
            result.message ||
            "This item was no longer available when your payment was processed. Any captured payment has been refunded in full to your original payment method."
          }
        >
          <div className="space-y-4">
            {orderSummary}
            <InlineAlert tone="warning">
              Refunds can take 5–10 business days to appear on your bank statement depending on your bank. You have not
              been charged for this order.
            </InlineAlert>
            <div className="flex flex-wrap justify-center gap-2">
              <Link href={listingLink} className={buttonClasses({ variant: "primary" })}>
                Back to listing
              </Link>
              {order && (
                <Link href={orderLink} className={buttonClasses({ variant: "outline" })}>
                  View order
                </Link>
              )}
              <Link href="/listings" className={buttonClasses({ variant: "ghost" })}>
                Browse similar items
              </Link>
            </div>
          </div>
        </ResultShell>
      </div>
    );
  }

  if (result.status === "expired") {
    return (
      <div className="container-page py-14">
        <ResultShell
          icon={<Clock className="h-8 w-8" aria-hidden="true" />}
          iconClass="bg-accent-soft text-accent-dark"
          eyebrow="Checkout expired"
          title="Your checkout session expired"
          description={
            result.message ||
            "The Stripe Checkout session timed out before payment was completed. No payment was taken and your order is still waiting."
          }
        >
          <div className="space-y-4">
            {orderSummary}
            <InlineAlert tone="info">
              No charge was made. You can return to your order and start a fresh Stripe Checkout when you are ready.
            </InlineAlert>
            <div className="flex flex-wrap justify-center gap-2">
              {result.orderId && (
                <Link href={orderLink} className={buttonClasses({ variant: "primary" })}>
                  <CreditCard className="h-4 w-4" aria-hidden="true" />
                  Retry payment
                </Link>
              )}
              <Link href={listingLink} className={buttonClasses({ variant: "outline" })}>
                Back to listing
              </Link>
              <Link href="/dashboard/user/orders" className={buttonClasses({ variant: "ghost" })}>
                My orders
              </Link>
            </div>
          </div>
        </ResultShell>
      </div>
    );
  }

  if (result.status === "cancelled") {
    return (
      <div className="container-page py-14">
        <ResultShell
          icon={<XCircle className="h-8 w-8" aria-hidden="true" />}
          iconClass="bg-cream text-muted"
          eyebrow="Checkout cancelled"
          title="This checkout was cancelled"
          description={
            result.message ||
            "No payment was taken. If you still want this item, you can return to your order and start checkout again."
          }
        >
          <div className="space-y-4">
            {orderSummary}
            <div className="flex flex-wrap justify-center gap-2">
              {result.orderId && (
                <Link href={orderLink} className={buttonClasses({ variant: "primary" })}>
                  <CreditCard className="h-4 w-4" aria-hidden="true" />
                  Return to order
                </Link>
              )}
              <Link href={listingLink} className={buttonClasses({ variant: "outline" })}>
                Back to listing
              </Link>
              <Link href="/dashboard/user/orders" className={buttonClasses({ variant: "ghost" })}>
                My orders
              </Link>
            </div>
          </div>
        </ResultShell>
      </div>
    );
  }

  // Pending status after verification and (possibly exhausted) polling.
  return (
    <div className="container-page py-14">
      <ResultShell
        icon={<Clock className="h-8 w-8" aria-hidden="true" />}
        iconClass="bg-info-soft text-info"
        eyebrow="Payment processing"
        title="Your payment is still being confirmed"
        description={
          pollExhausted
            ? "We have not received final confirmation from Stripe yet. If you completed payment, your order will update automatically as soon as the payment clears. You can safely refresh or check your order."
            : "The server has not received final confirmation from Stripe yet. You can check again in a moment."
        }
      >
        <div className="space-y-4">
          {orderSummary}
          {result.warning && <InlineAlert tone="warning">{result.warning}</InlineAlert>}
          <InlineAlert tone="info">
            No need to pay again. If you completed checkout, do not retry payment — check the status below or open your
            order. You are still signed in.
          </InlineAlert>
          <div className="flex flex-wrap justify-center gap-2">
            {result.orderId && (
              <Button
                onClick={() => {
                  if (result.orderId) {
                    void loadOrder(result.orderId);
                    schedulePoll(result.orderId);
                  }
                }}
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Check status again
              </Button>
            )}
            {result.orderId && (
              <Link href={orderLink} className={buttonClasses({ variant: "outline" })}>
                View order
              </Link>
            )}
            <Link href="/dashboard/user/orders" className={buttonClasses({ variant: "ghost" })}>
              My orders
            </Link>
          </div>
          {result.transactionId && (
            <p className="text-xs text-muted">
              Reference: <span className="font-mono">{result.transactionId}</span>
            </p>
          )}
        </div>
      </ResultShell>
    </div>
  );
}

function ResultShell({
  icon,
  iconClass,
  eyebrow,
  title,
  description,
  children,
}: {
  icon: React.ReactNode;
  iconClass: string;
  eyebrow: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-xl">
      <Card className="rounded-4xl shadow-card">
        <CardBody className="space-y-5 p-6 text-center sm:p-8">
          <span className={`mx-auto flex h-16 w-16 items-center justify-center rounded-3xl ${iconClass}`}>{icon}</span>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">{eyebrow}</p>
            <h1 className="mt-1.5 text-balance font-display text-2xl font-bold text-ink sm:text-3xl">{title}</h1>
            <p className="mt-2.5 text-sm leading-6 text-muted">{description}</p>
          </div>
          {children}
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
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="container-page py-14">
          <PageLoader label="Loading payment status…" />
        </div>
      }
    >
      <PaymentSuccessContent />
    </Suspense>
  );
}
