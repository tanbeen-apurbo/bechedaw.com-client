"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Clock,
  FileText,
  RefreshCw,
  Send,
  ShieldCheck,
  Store,
  Upload,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/context/toast-context";
import { api, getErrorMessage, isApiError } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { MyApplicationsResponse, SellerApplication } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { InlineAlert } from "@/components/ui/empty-state";
import { FieldError, Input, Label, Textarea } from "@/components/ui/field";
import { PageLoader } from "@/components/ui/spinner";

const BENEFITS = [
  {
    icon: Store,
    title: "Your own storefront",
    text: "Showcase your business name and approved listings to buyers across Bangladesh.",
  },
  {
    icon: ShieldCheck,
    title: "Secure Stripe payments",
    text: "Buyers pay through Stripe Checkout. Payments are verified server-side before orders confirm.",
  },
  {
    icon: BadgeCheck,
    title: "Reviews & insights",
    text: "Track sales, revenue, top listings and customer reviews from your seller dashboard.",
  },
];

const STEPS = [
  { title: "Create an account", text: "Sign up as a buyer or seller — it only takes a minute." },
  { title: "Submit your application", text: "Share your business details and a NID or supporting document." },
  { title: "Admin review", text: "Our team reviews your application and notifies you of the decision." },
  { title: "Start selling", text: "Once approved, create listings and manage orders from your dashboard." },
];

export default function BecomeSellerPage() {
  const { user, loading, refreshUser } = useAuth();
  const { success } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [applications, setApplications] = useState<SellerApplication[]>([]);
  const [latest, setLatest] = useState<SellerApplication | null>(null);
  const [appsLoading, setAppsLoading] = useState(false);
  const [appsError, setAppsError] = useState<string | null>(null);

  const [businessName, setBusinessName] = useState("");
  const [businessDescription, setBusinessDescription] = useState("");
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [documentUrl, setDocumentUrl] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadApplications = useCallback(async () => {
    if (!user) return;
    setAppsLoading(true);
    setAppsError(null);
    try {
      const { data } = await api.get<MyApplicationsResponse>("/seller-applications/me");
      const list = Array.isArray(data?.applications) ? data.applications : [];
      setApplications(list);
      setLatest(data?.latest ?? list[0] ?? null);
    } catch (err) {
      setAppsError(getErrorMessage(err, "Could not load your seller applications."));
    } finally {
      setAppsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    void loadApplications();
  }, [user, loadApplications]);

  useEffect(() => {
    if (latest?.status === "rejected") {
      setBusinessName((current) => current || latest.businessName);
      setBusinessDescription((current) => current || latest.businessDescription);
    }
  }, [latest]);

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (!selected) return;
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf"];
    if (!allowed.includes(selected.type)) {
      setFormError("Document must be a JPG, PNG, WebP, GIF image or a PDF file.");
      return;
    }
    if (selected.size > 5 * 1024 * 1024) {
      setFormError("Document must be 5 MB or smaller.");
      return;
    }
    setFormError(null);
    setDocumentFile(selected);
  };

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (businessName.trim().length < 2 || businessName.trim().length > 100) {
      next.businessName = "Business name must be between 2 and 100 characters.";
    }
    if (businessDescription.trim().length < 10 || businessDescription.trim().length > 1200) {
      next.businessDescription = "Business description must be between 10 and 1200 characters.";
    }
    if (!documentFile) {
      const url = documentUrl.trim();
      if (!url) next.document = "Upload a NID/supporting document or paste a document URL.";
      else if (!/^https?:\/\//i.test(url) && !url.startsWith("/uploads/")) {
        next.document = "Document URL must start with http:// or https://.";
      }
    }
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
      formData.append("businessName", businessName.trim());
      formData.append("businessDescription", businessDescription.trim());
      if (documentFile) formData.append("nidOrDocument", documentFile);
      else formData.append("nidOrDocument", documentUrl.trim());

      await api.post<SellerApplication>("/seller-applications", formData);
      success("Seller application submitted! An admin will review it soon.");
      setDocumentFile(null);
      setDocumentUrl("");
      if (fileInputRef.current) fileInputRef.current.value = "";
      await Promise.all([loadApplications(), refreshUser()]);
    } catch (err) {
      if (isApiError(err) && err.code === "APPLICATION_PENDING") {
        await loadApplications();
      }
      setFormError(getErrorMessage(err, "Could not submit your application."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRefresh = async () => {
    await Promise.all([loadApplications(), refreshUser()]);
  };

  if (loading) {
    return <PageLoader label="Checking your account…" />;
  }

  const isAdmin = user?.role === "admin";
  const isApprovedSeller = user?.role === "seller" && user.sellerStatus === "approved";
  const pendingApplication = latest?.status === "pending" ? latest : null;
  const rejectedApplication = latest?.status === "rejected" ? latest : null;
  const canApply = Boolean(user && !isAdmin && !isApprovedSeller && !pendingApplication);

  return (
    <div className="bg-cream">
      {/* Hero */}
      <section className="hero-mesh relative overflow-hidden text-white">
        <div className="hero-grid absolute inset-0 opacity-60" aria-hidden="true" />
        <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-sun/25 blur-3xl" aria-hidden="true" />
        <div className="container-page relative py-12 lg:py-16">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-brand-mint">
              <Store className="h-3.5 w-3.5 text-sun" aria-hidden="true" />
              Sell on Bechedaw.com
            </span>
            <h1 className="mt-4 text-balance font-display text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">
              Become a seller in your community.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-white/80">
              Apply for a seller account, list items with photos and honest details, and get paid securely through
              Stripe. Every application is reviewed by an admin to keep the marketplace trustworthy.
            </p>
            {!user && (
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/login?next=%2Fbecome-seller" className={buttonClasses({ variant: "accent", size: "lg" })}>
                  Log in to apply
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/register?role=sell&next=%2Fbecome-seller"
                  className={buttonClasses({
                    variant: "outline",
                    size: "lg",
                    className: "border-white/25 bg-white/10 text-white hover:border-white/50 hover:bg-white/15",
                  })}
                >
                  Create a seller account
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="container-page py-10 lg:py-14">
        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          {/* Main column */}
          <div className="space-y-6">
            {!user ? (
              <>
                <div className="grid gap-5 sm:grid-cols-3">
                  {BENEFITS.map((benefit) => (
                    <div key={benefit.title} className="rounded-3xl border border-line bg-paper p-5 shadow-soft">
                      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-soft text-brand-dark">
                        <benefit.icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <h2 className="mt-4 font-display text-base font-bold text-ink">{benefit.title}</h2>
                      <p className="mt-1.5 text-sm leading-6 text-muted">{benefit.text}</p>
                    </div>
                  ))}
                </div>
                <Card>
                  <CardHeader title="How seller approval works" description="Four simple steps from application to your first sale." />
                  <CardBody>
                    <ol className="grid gap-4 sm:grid-cols-2">
                      {STEPS.map((step, index) => (
                        <li key={step.title} className="flex gap-3 rounded-2xl bg-cream/60 p-4">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">
                            {index + 1}
                          </span>
                          <div>
                            <p className="text-sm font-bold text-ink">{step.title}</p>
                            <p className="mt-0.5 text-xs leading-5 text-muted">{step.text}</p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </CardBody>
                </Card>
              </>
            ) : appsLoading && applications.length === 0 && !latest ? (
              <div className="rounded-3xl border border-line bg-paper p-8 text-center shadow-soft">
                <RefreshCw className="mx-auto h-6 w-6 animate-spin text-brand" aria-hidden="true" />
                <p className="mt-3 text-sm text-muted" role="status">
                  Loading your seller application status…
                </p>
              </div>
            ) : (
              <>
                {appsError && (
                  <InlineAlert tone="error">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span>{appsError}</span>
                      <Button size="sm" variant="outline" onClick={() => void loadApplications()}>
                        Try again
                      </Button>
                    </div>
                  </InlineAlert>
                )}

                {isAdmin && (
                  <Card>
                    <CardBody className="space-y-3">
                      <h2 className="font-display text-lg font-bold text-ink">Admin accounts do not need an application</h2>
                      <p className="text-sm leading-6 text-muted">
                        You are signed in as an administrator. Use the admin console to review seller applications and
                        manage the marketplace.
                      </p>
                      <Link href="/dashboard/admin" className={buttonClasses({ variant: "primary" })}>
                        Go to admin console
                      </Link>
                    </CardBody>
                  </Card>
                )}

                {isApprovedSeller && (
                  <Card>
                    <CardBody className="space-y-3">
                      <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">
                        <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                      </span>
                      <h2 className="font-display text-xl font-bold text-ink">You are an approved seller</h2>
                      <p className="text-sm leading-6 text-muted">
                        Your business <strong className="text-ink">{user?.businessName || "your shop"}</strong> is
                        approved. Head to your seller dashboard to create listings and manage orders.
                      </p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <Link href="/dashboard/seller" className={buttonClasses({ variant: "primary" })}>
                          Seller dashboard
                        </Link>
                        <Link href="/dashboard/seller/listings/create" className={buttonClasses({ variant: "outline" })}>
                          Add a listing
                        </Link>
                      </div>
                    </CardBody>
                  </Card>
                )}

                {pendingApplication && (
                  <Card>
                    <CardHeader
                      title="Application under review"
                      description="An admin will review your application and notify you."
                      action={<Badge tone="amber">Pending approval</Badge>}
                    />
                    <CardBody className="space-y-4">
                      <dl className="grid gap-3 rounded-2xl bg-cream/60 p-4 text-sm sm:grid-cols-2">
                        <div>
                          <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Business name</dt>
                          <dd className="mt-0.5 font-semibold text-ink">{pendingApplication.businessName}</dd>
                        </div>
                        <div>
                          <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Submitted</dt>
                          <dd className="mt-0.5 font-medium text-ink">{formatDateTime(pendingApplication.createdAt)}</dd>
                        </div>
                        <div className="sm:col-span-2">
                          <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Description</dt>
                          <dd className="mt-0.5 leading-6 text-ink/85">{pendingApplication.businessDescription}</dd>
                        </div>
                      </dl>
                      <InlineAlert tone="info">
                        <span className="inline-flex items-start gap-2">
                          <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                          You will receive a notification as soon as an admin approves or rejects your application. You
                          can refresh this page to check the latest status.
                        </span>
                      </InlineAlert>
                      <div className="flex flex-wrap gap-2">
                        <Button variant="outline" onClick={() => void handleRefresh()} loading={appsLoading}>
                          <RefreshCw className="h-4 w-4" aria-hidden="true" />
                          Refresh status
                        </Button>
                        <Link href="/dashboard/seller" className={buttonClasses({ variant: "ghost" })}>
                          Go to seller dashboard
                        </Link>
                      </div>
                    </CardBody>
                  </Card>
                )}

                {canApply && (
                  <Card>
                    <CardHeader
                      title={rejectedApplication ? "Reapply to become a seller" : "Seller application"}
                      description="Tell us about your business and attach a NID or supporting document."
                    />
                    <CardBody className="space-y-4">
                      {rejectedApplication && (
                        <InlineAlert tone="error">
                          <p className="flex items-start gap-2">
                            <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>
                              <strong>Previous application was not approved.</strong>
                              {rejectedApplication.rejectionReason ? ` Reason: ${rejectedApplication.rejectionReason}` : ""}
                              {" "}You can update your details and reapply below.
                            </span>
                          </p>
                        </InlineAlert>
                      )}

                      {formError && <InlineAlert tone="error">{formError}</InlineAlert>}

                      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                        <div>
                          <Label htmlFor="seller-business-name" required hint={`${businessName.length}/100`}>
                            Business name
                          </Label>
                          <Input
                            id="seller-business-name"
                            value={businessName}
                            onChange={(event) => setBusinessName(event.target.value)}
                            placeholder="e.g. Dhaka Gadget Hub"
                            invalid={Boolean(errors.businessName)}
                            maxLength={100}
                          />
                          <FieldError>{errors.businessName}</FieldError>
                        </div>

                        <div>
                          <Label htmlFor="seller-business-description" required hint={`${businessDescription.length}/1200`}>
                            Business description
                          </Label>
                          <Textarea
                            id="seller-business-description"
                            value={businessDescription}
                            onChange={(event) => setBusinessDescription(event.target.value)}
                            placeholder="What do you sell? Where are you located? How do you handle delivery?"
                            invalid={Boolean(errors.businessDescription)}
                            maxLength={1200}
                            className="min-h-[130px]"
                          />
                          <FieldError>{errors.businessDescription}</FieldError>
                        </div>

                        <div className="rounded-2xl border border-dashed border-line-strong bg-cream/40 p-4">
                          <Label htmlFor="seller-document" required>
                            NID or supporting document
                          </Label>
                          <p className="mb-3 text-xs leading-5 text-muted">
                            Upload a clear photo or PDF of your National ID, trade licence or other supporting document
                            (max 5 MB). This is only visible to admins.
                          </p>
                          <input
                            ref={fileInputRef}
                            id="seller-document"
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
                            onChange={handleFile}
                            className="sr-only"
                          />
                          <div className="flex flex-wrap items-center gap-3">
                            <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                              <Upload className="h-4 w-4" aria-hidden="true" />
                              {documentFile ? "Change document" : "Upload document"}
                            </Button>
                            {documentFile && (
                              <span className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand-dark">
                                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                                {documentFile.name}
                                <button
                                  type="button"
                                  onClick={() => setDocumentFile(null)}
                                  className="rounded-full p-0.5 hover:bg-brand-mint/60"
                                  aria-label="Remove selected document"
                                >
                                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              </span>
                            )}
                          </div>
                          {!documentFile && (
                            <div className="mt-3">
                              <Label htmlFor="seller-document-url" hint="Optional alternative">
                                Or paste a document URL
                              </Label>
                              <Input
                                id="seller-document-url"
                                value={documentUrl}
                                onChange={(event) => setDocumentUrl(event.target.value)}
                                placeholder="https://example.com/nid.jpg"
                                invalid={Boolean(errors.document)}
                              />
                            </div>
                          )}
                          <FieldError>{errors.document}</FieldError>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                          <p className="text-xs text-muted">You will be notified once an admin reviews your application.</p>
                          <Button type="submit" loading={submitting}>
                            <Send className="h-4 w-4" aria-hidden="true" />
                            {rejectedApplication ? "Submit new application" : "Submit application"}
                          </Button>
                        </div>
                      </form>
                    </CardBody>
                  </Card>
                )}

                {applications.length > 0 && (
                  <Card>
                    <CardHeader title="Application history" description="All seller applications linked to your account." />
                    <CardBody className="space-y-3">
                      {applications.map((application) => (
                        <div
                          key={application.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-ink">{application.businessName}</p>
                            <p className="text-xs text-muted">Submitted {formatDateTime(application.createdAt)}</p>
                            {application.status === "rejected" && application.rejectionReason && (
                              <p className="mt-1 text-xs text-danger-dark">Reason: {application.rejectionReason}</p>
                            )}
                          </div>
                          <Badge
                            tone={
                              application.status === "approved"
                                ? "green"
                                : application.status === "pending"
                                  ? "amber"
                                  : "red"
                            }
                          >
                            {application.status === "approved"
                              ? "Approved"
                              : application.status === "pending"
                                ? "Pending"
                                : "Rejected"}
                          </Badge>
                        </div>
                      ))}
                    </CardBody>
                  </Card>
                )}
              </>
            )}
          </div>

          {/* Sidebar */}
          <aside className="space-y-5">
            <Card>
              <CardHeader title="Why sell on Bechedaw?" />
              <CardBody className="space-y-4">
                {BENEFITS.map((benefit) => (
                  <div key={benefit.title} className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-dark">
                      <benefit.icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-ink">{benefit.title}</p>
                      <p className="mt-0.5 text-xs leading-5 text-muted">{benefit.text}</p>
                    </div>
                  </div>
                ))}
              </CardBody>
            </Card>

            <Card>
              <CardHeader title="Seller requirements" />
              <CardBody>
                <ul className="space-y-2.5 text-sm text-ink/85">
                  {[
                    "Accurate business name and description",
                    "A valid NID or supporting document",
                    "Honest listings with real photos",
                    "Prompt shipping after payment",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          </aside>
        </div>
      </div>
    </div>
  );
}
