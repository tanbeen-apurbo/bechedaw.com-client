"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
} from "lucide-react";
import { dashboardPathForUser, useAuth } from "@/context/auth-context";
import { useToast } from "@/context/toast-context";
import { getErrorMessage } from "@/lib/api";
import { safeNextPath } from "@/lib/format";
import { BrandLogo } from "@/components/layout/brand-logo";
import { GoogleSignInButton } from "@/components/auth/google-button";
import { Button } from "@/components/ui/button";
import { InlineAlert } from "@/components/ui/empty-state";
import { FieldError, Input, Label } from "@/components/ui/field";
import { PageLoader } from "@/components/ui/spinner";

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  google: "Google sign-in could not be completed. Please try again.",
  google_suspended: "Your account has been suspended. Please contact support.",
  google_not_configured: "Google sign-in is not configured on the server yet.",
  access_denied: "Google sign-in was cancelled.",
  state_mismatch: "Your Google sign-in session expired. Please try again.",
  state_not_found: "Your Google sign-in session expired. Please try again.",
  invalid_callback_request: "Google sign-in returned an invalid response. Please try again.",
};

const DEMO_ACCOUNTS = [
  { label: "Buyer", email: "buyer@bechedaw.com", password: "Buyer@123" },
  { label: "Seller", email: "seller@bechedaw.com", password: "Seller@123" },
  { label: "Admin", email: "admin@bechedaw.com", password: "Admin@123" },
];

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next");
  const { user, loading, login } = useAuth();
  const { success } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const oauthErrorParam = searchParams.get("error");
  const oauthError = oauthErrorParam
    ? OAUTH_ERROR_MESSAGES[oauthErrorParam] ?? OAUTH_ERROR_MESSAGES.google
    : null;

  const destination = user ? safeNextPath(nextParam, dashboardPathForUser(user)) : "/";

  useEffect(() => {
    if (!loading && user) {
      router.replace(destination);
    }
  }, [destination, loading, router, user]);

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!email.trim()) next.email = "Enter your email address.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = "Enter a valid email address.";
    if (!password) next.password = "Enter your password.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    if (!validate()) return;
    setSubmitting(true);
    try {
      const loggedIn = await login(email.trim(), password);
      success(`Welcome back, ${loggedIn.name.split(" ")[0]}!`);
      router.replace(safeNextPath(nextParam, dashboardPathForUser(loggedIn)));
    } catch (err) {
      setFormError(getErrorMessage(err, "Could not log you in. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setErrors({});
    setFormError(null);
  };

  if (loading || user) {
    return <PageLoader label={user ? "Taking you to your dashboard…" : "Checking your session…"} />;
  }

  const registerHref = nextParam ? `/register?next=${encodeURIComponent(nextParam)}` : "/register";

  return (
    <div className="container-page py-10 lg:py-14">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-4xl border border-line bg-paper shadow-card lg:grid-cols-[1fr_0.9fr]">
        {/* Form */}
        <div className="p-6 sm:p-9 lg:p-10">
          <div className="lg:hidden">
            <BrandLogo />
          </div>
          <span className="mt-6 inline-flex items-center gap-2 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-dark lg:mt-0">
            <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
            Welcome back
          </span>
          <h1 className="mt-3 font-display text-2xl font-bold text-ink sm:text-3xl">Log in to Bechedaw.com</h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            Track orders, manage listings, save favourites and chat with Bechedaw Assistant.
          </p>

          {oauthError && (
            <div className="mt-6">
              <InlineAlert tone="error">{oauthError}</InlineAlert>
            </div>
          )}

          <div className="mt-6">
            <GoogleSignInButton next={nextParam} />
            <div className="my-5 flex items-center gap-3 text-xs font-semibold uppercase tracking-wide text-muted">
              <span className="h-px flex-1 bg-line" aria-hidden="true" />
              or continue with email
              <span className="h-px flex-1 bg-line" aria-hidden="true" />
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {formError && <InlineAlert tone="error">{formError}</InlineAlert>}

            <div>
              <Label htmlFor="login-email" required>
                Email address
              </Label>
              <Input
                id="login-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                invalid={Boolean(errors.email)}
                maxLength={254}
              />
              <FieldError>{errors.email}</FieldError>
            </div>

            <div>
              <Label htmlFor="login-password" required>
                Password
              </Label>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  invalid={Boolean(errors.password)}
                  className="pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((show) => !show)}
                  className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted transition hover:bg-cream hover:text-ink"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                </button>
              </div>
              <FieldError>{errors.password}</FieldError>
            </div>

            <Button type="submit" size="lg" className="w-full" loading={submitting}>
              Log in
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-muted">
            New to Bechedaw?{" "}
            <Link href={registerHref} className="font-semibold text-brand hover:underline">
              Create an account
            </Link>
          </p>

          <div className="mt-7 rounded-2xl border border-dashed border-line-strong bg-cream/50 p-4">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted">
              <Sparkles className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              Demo accounts (seeded)
            </p>
            <p className="mt-1 text-xs leading-5 text-muted">
              Use a demo account to explore each role. Click one to fill the form.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {DEMO_ACCOUNTS.map((demo) => (
                <button
                  key={demo.email}
                  type="button"
                  onClick={() => fillDemo(demo.email, demo.password)}
                  className="rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-brand/40 hover:text-brand"
                >
                  {demo.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Brand panel */}
        <div className="hero-mesh relative hidden overflow-hidden p-9 text-white lg:flex lg:flex-col lg:justify-between">
          <div className="hero-grid absolute inset-0 opacity-60" aria-hidden="true" />
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-sun/25 blur-3xl" aria-hidden="true" />
          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-brand-mint">
              <ShieldCheck className="h-3.5 w-3.5 text-sun" aria-hidden="true" />
              One account, every role
            </span>
            <h2 className="mt-5 text-balance font-display text-3xl font-bold leading-tight">
              Your community marketplace, all in one place.
            </h2>
          </div>
          <ul className="relative mt-8 space-y-4 text-sm text-white/85">
            <li className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10">
                <ShoppingBag className="h-4 w-4 text-sun" aria-hidden="true" />
              </span>
              <span>
                <strong className="block text-white">Shop with confidence</strong>
                Admin-approved listings and Stripe-secured checkout.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10">
                <Store className="h-4 w-4 text-sun" aria-hidden="true" />
              </span>
              <span>
                <strong className="block text-white">Sell locally</strong>
                Apply for a seller account and manage everything from one dashboard.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10">
                <Lock className="h-4 w-4 text-sun" aria-hidden="true" />
              </span>
              <span>
                <strong className="block text-white">Stay in control</strong>
                Your session stays signed in across payment redirects and refreshes.
              </span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading login…" />}>
      <LoginContent />
    </Suspense>
  );
}
