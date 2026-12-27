"use client";

import { Suspense, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Camera,
  Check,
  Eye,
  EyeOff,
  ShoppingBag,
  Store,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { dashboardPathForUser, useAuth } from "@/context/auth-context";
import { useToast } from "@/context/toast-context";
import { getErrorMessage } from "@/lib/api";
import { safeNextPath } from "@/lib/format";
import { BrandLogo } from "@/components/layout/brand-logo";
import { GoogleSignInButton } from "@/components/auth/google-button";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { InlineAlert } from "@/components/ui/empty-state";
import { FieldError, Input, Label } from "@/components/ui/field";
import { PageLoader } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

type RoleSelection = "buy" | "sell";

const PASSWORD_RULES = [
  { key: "length", label: "At least 6 characters", test: (value: string) => value.length >= 6 },
  { key: "upper", label: "One uppercase letter (A–Z)", test: (value: string) => /[A-Z]/.test(value) },
  { key: "lower", label: "One lowercase letter (a–z)", test: (value: string) => /[a-z]/.test(value) },
];

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next");
  const { user, loading, register } = useAuth();
  const { success } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [roleSelection, setRoleSelection] = useState<RoleSelection>(
    searchParams.get("role") === "sell" ? "sell" : "buy",
  );
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      router.replace(safeNextPath(nextParam, dashboardPathForUser(user)));
    }
  }, [loading, nextParam, router, user]);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (!selected) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(selected.type)) {
      setFormError("Profile photo must be a JPG, PNG, WebP or GIF image.");
      return;
    }
    if (selected.size > 5 * 1024 * 1024) {
      setFormError("Profile photo must be 5 MB or smaller.");
      return;
    }
    setFormError(null);
    setFile(selected);
  };

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = "Name must be at least 2 characters.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = "Enter a valid email address.";
    if (password.length < 6) next.password = "Password must be at least 6 characters long.";
    else if (!/[A-Z]/.test(password)) next.password = "Password must include at least one uppercase letter.";
    else if (!/[a-z]/.test(password)) next.password = "Password must include at least one lowercase letter.";
    if (confirmPassword !== password) next.confirmPassword = "Passwords do not match.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    if (!validate()) return;
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("name", name.trim());
      formData.append("email", email.trim());
      formData.append("password", password);
      formData.append("roleSelection", roleSelection);
      if (file) formData.append("profileImage", file);

      const created = await register(formData);
      success(
        roleSelection === "sell"
          ? "Seller account created! Complete your seller application to start listing."
          : "Account created. Welcome to Bechedaw.com!",
      );
      const fallback = roleSelection === "sell" ? "/dashboard/seller" : dashboardPathForUser(created);
      router.replace(safeNextPath(nextParam, fallback));
    } catch (err) {
      setFormError(getErrorMessage(err, "Could not create your account. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || user) {
    return <PageLoader label={user ? "Taking you to your dashboard…" : "Checking your session…"} />;
  }

  const loginHref = nextParam ? `/login?next=${encodeURIComponent(nextParam)}` : "/login";
  const roleCards: Array<{
    value: RoleSelection;
    title: string;
    description: string;
    icon: typeof ShoppingBag;
  }> = [
    {
      value: "buy",
      title: "I want to buy",
      description: "Browse listings, save favourites and check out securely.",
      icon: ShoppingBag,
    },
    {
      value: "sell",
      title: "I want to sell",
      description: "Create a seller account and apply for admin approval.",
      icon: Store,
    },
  ];

  return (
    <div className="container-page py-10 lg:py-14">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex justify-center lg:hidden">
          <BrandLogo />
        </div>
        <div className="rounded-4xl border border-line bg-paper p-6 shadow-card sm:p-9 lg:p-10">
          <span className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-dark">
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            Join the community
          </span>
          <h1 className="mt-3 font-display text-2xl font-bold text-ink sm:text-3xl">Create your Bechedaw account</h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            It takes less than a minute. Choose how you want to use the marketplace.
          </p>

          <div className="mt-7">
            <GoogleSignInButton next={nextParam} label="Sign up with Google" />
            <p className="mt-2 text-center text-xs leading-5 text-muted">
              Google sign-up creates a buyer account. To sell, register with email and choose &ldquo;I want to
              sell&rdquo;.
            </p>
            <div className="my-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-wide text-muted">
              <span className="h-px flex-1 bg-line" aria-hidden="true" />
              or register with email
              <span className="h-px flex-1 bg-line" aria-hidden="true" />
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {formError && <InlineAlert tone="error">{formError}</InlineAlert>}

            {/* Role selection */}
            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-ink">
                How will you use Bechedaw? <span className="text-danger">*</span>
              </legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {roleCards.map((card) => {
                  const Icon = card.icon;
                  const selected = roleSelection === card.value;
                  return (
                    <label
                      key={card.value}
                      className={cn(
                        "relative flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 transition",
                        selected
                          ? "border-brand bg-brand-soft/60 shadow-soft"
                          : "border-line bg-white hover:border-brand/30",
                      )}
                    >
                      <input
                        type="radio"
                        name="roleSelection"
                        value={card.value}
                        checked={selected}
                        onChange={() => setRoleSelection(card.value)}
                        className="sr-only"
                      />
                      <span
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                          selected ? "bg-brand text-white" : "bg-cream text-muted",
                        )}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-bold text-ink">{card.title}</span>
                          <span
                            className={cn(
                              "flex h-5 w-5 items-center justify-center rounded-full border",
                              selected ? "border-brand bg-brand text-white" : "border-line-strong bg-white",
                            )}
                            aria-hidden="true"
                          >
                            {selected && <Check className="h-3 w-3" />}
                          </span>
                        </span>
                        <span className="mt-1 block text-xs leading-5 text-muted">{card.description}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
              {roleSelection === "sell" && (
                <p className="mt-2 rounded-xl bg-accent-soft px-3 py-2 text-xs leading-5 text-accent-dark">
                  Seller accounts start as <strong>pending approval</strong>. After signing up, submit your seller
                  application with business details and a document so an admin can approve you.
                </p>
              )}
            </fieldset>

            {/* Profile photo */}
            <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-cream/40 p-4">
              <Avatar src={previewUrl} name={name || "New user"} size="lg" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-ink">Profile photo</p>
                <p className="text-xs text-muted">Optional · JPG, PNG, WebP or GIF up to 5 MB</p>
              </div>
              <input
                ref={fileInputRef}
                id="register-photo"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleFile}
                className="sr-only"
              />
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  {file ? "Change" : "Upload"}
                </Button>
                {file && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setFile(null)}
                    className="text-danger hover:bg-danger-soft"
                    aria-label="Remove selected photo"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="register-name" required>
                  Full name
                </Label>
                <Input
                  id="register-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="e.g. Ayesha Rahman"
                  autoComplete="name"
                  invalid={Boolean(errors.name)}
                  maxLength={80}
                />
                <FieldError>{errors.name}</FieldError>
              </div>
              <div>
                <Label htmlFor="register-email" required>
                  Email address
                </Label>
                <Input
                  id="register-email"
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
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="register-password" required>
                  Password
                </Label>
                <div className="relative">
                  <Input
                    id="register-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Create a password"
                    autoComplete="new-password"
                    invalid={Boolean(errors.password)}
                    className="pr-11"
                    maxLength={128}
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
                <ul className="mt-2 space-y-1" aria-label="Password requirements">
                  {PASSWORD_RULES.map((rule) => {
                    const passed = rule.test(password);
                    return (
                      <li
                        key={rule.key}
                        className={cn(
                          "flex items-center gap-1.5 text-xs font-medium",
                          passed ? "text-brand" : "text-muted",
                        )}
                      >
                        {passed ? (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {rule.label}
                      </li>
                    );
                  })}
                </ul>
              </div>
              <div>
                <Label htmlFor="register-confirm" required>
                  Confirm password
                </Label>
                <Input
                  id="register-confirm"
                  type={showPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Repeat your password"
                  autoComplete="new-password"
                  invalid={Boolean(errors.confirmPassword)}
                  maxLength={128}
                />
                <FieldError>{errors.confirmPassword}</FieldError>
                {confirmPassword && confirmPassword === password && (
                  <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-brand">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Passwords match
                  </p>
                )}
              </div>
            </div>

            <Button type="submit" size="lg" className="w-full" loading={submitting}>
              Create account
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>

            <p className="text-center text-xs leading-5 text-muted">
              By creating an account you agree to our{" "}
              <Link href="/terms" className="font-semibold text-brand hover:underline">
                Terms &amp; demo notice
              </Link>
              .
            </p>
          </form>

          <p className="mt-5 text-center text-sm text-muted">
            Already have an account?{" "}
            <Link href={loginHref} className="font-semibold text-brand hover:underline">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading registration…" />}>
      <RegisterContent />
    </Suspense>
  );
}
