"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Eye,
  Heart,
  ImageOff,
  Lock,
  MapPin,
  Package,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  Truck,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/context/toast-context";
import { useWishlist } from "@/context/wishlist-context";
import { api, buildQuery, getErrorMessage, isApiError } from "@/lib/api";
import {
  conditionLabel,
  formatDate,
  formatNumber,
  formatPrice,
  listingStatusLabel,
  listingStatusTone,
  resolveImageUrl,
  timeAgo,
} from "@/lib/format";
import type {
  CheckoutResponse,
  Listing,
  Pagination as PaginationMeta,
  Review,
  ReviewSummary,
} from "@/lib/types";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState, InlineAlert } from "@/components/ui/empty-state";
import { FieldError, Label, Textarea, Input } from "@/components/ui/field";
import { ListingCard } from "@/components/ui/listing-card";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { Stars } from "@/components/ui/stars";

const REVIEWS_PAGE_SIZE = 5;

export default function ListingDetailPage() {
  const params = useParams();
  const id = String(params?.id ?? "");
  const router = useRouter();
  const { user } = useAuth();
  const { success, error: toastError, info } = useToast();
  const { isWishlisted, toggle } = useWishlist();

  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewMeta, setReviewMeta] = useState<PaginationMeta | null>(null);
  const [reviewSummary, setReviewSummary] = useState<ReviewSummary | null>(null);
  const [sellerSummary, setSellerSummary] = useState<ReviewSummary | null>(null);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const [similar, setSimilar] = useState<Listing[]>([]);

  const [wishlistBusy, setWishlistBusy] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [shippingAddress, setShippingAddress] = useState("");
  const [shippingPhone, setShippingPhone] = useState("");
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [checkoutFieldErrors, setCheckoutFieldErrors] = useState<Record<string, string>>({});
  const [checkoutBusy, setCheckoutBusy] = useState(false);

  const loadListing = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setLoadError(null);
    setNotFound(false);
    try {
      const { data } = await api.get<Listing>(`/listings/${id}`);
      setListing(data);
      setActiveImage(0);
    } catch (err) {
      if (isApiError(err) && err.status === 404) {
        setNotFound(true);
        setListing(null);
      } else {
        setLoadError(getErrorMessage(err, "Could not load this listing."));
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadListing();
  }, [loadListing]);

  const loadReviews = useCallback(
    async (page: number, append: boolean) => {
      if (!id) return;
      if (append) setLoadingMore(true);
      else setReviewsLoading(true);
      try {
        const { data, meta } = await api.get<Review[]>(
          `/reviews/listing/${id}${buildQuery({ page, limit: REVIEWS_PAGE_SIZE })}`,
        );
        const items = Array.isArray(data) ? data : [];
        setReviews((current) => (append ? [...current, ...items] : items));
        setReviewMeta(meta ?? null);
      } catch {
        if (!append) setReviews([]);
      } finally {
        setReviewsLoading(false);
        setLoadingMore(false);
      }
    },
    [id],
  );

  useEffect(() => {
    if (!id) return;
    void loadReviews(1, false);
    void (async () => {
      try {
        const { data } = await api.get<ReviewSummary>(`/reviews/listing/${id}/summary`);
        setReviewSummary(data);
      } catch {
        setReviewSummary(null);
      }
    })();
  }, [id, loadReviews]);

  useEffect(() => {
    if (!listing?.sellerId) return;
    void (async () => {
      try {
        const { data } = await api.get<ReviewSummary>(`/reviews/seller/${listing.sellerId}/summary`);
        setSellerSummary(data);
      } catch {
        setSellerSummary(null);
      }
    })();
  }, [listing?.sellerId]);

  useEffect(() => {
    if (!listing?.category?.slug) {
      setSimilar([]);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const { data } = await api.get<Listing[]>(
          `/listings${buildQuery({ category: listing.category?.slug, limit: 5, sort: "newest" })}`,
        );
        if (cancelled) return;
        setSimilar((Array.isArray(data) ? data : []).filter((item) => item.id !== listing.id).slice(0, 4));
      } catch {
        if (!cancelled) setSimilar([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [listing?.id, listing?.category?.slug]);

  const images = useMemo(() => listing?.images ?? [], [listing?.images]);
  const currentImageUrl = resolveImageUrl(images[activeImage]);
  const showCurrentImage = currentImageUrl && !failedImages[images[activeImage] ?? ""];

  const isOwner = Boolean(user && listing && user.id === listing.sellerId);
  const isAdmin = user?.role === "admin";
  const isLive = listing?.status === "active" || listing?.status === "approved";
  const saved = listing ? isWishlisted(listing.id) : false;

  const handleWishlist = async () => {
    if (!listing) return;
    if (!user) {
      info("Log in to save items to your wishlist.");
      router.push(`/login?next=${encodeURIComponent(`/listings/${listing.id}`)}`);
      return;
    }
    if (wishlistBusy) return;
    setWishlistBusy(true);
    try {
      const result = await toggle(listing);
      success(result === "added" ? "Saved to your wishlist." : "Removed from your wishlist.");
    } catch (err) {
      toastError(getErrorMessage(err, "Could not update your wishlist."));
    } finally {
      setWishlistBusy(false);
    }
  };

  const openCheckout = () => {
    if (!listing) return;
    if (!user) {
      info("Log in to buy this item.");
      router.push(`/login?next=${encodeURIComponent(`/listings/${listing.id}`)}`);
      return;
    }
    if (isOwner) {
      info("You cannot buy your own listing.");
      return;
    }
    setShippingAddress((current) => current || user.address || "");
    setShippingPhone((current) => current || user.phone || "");
    setCheckoutError(null);
    setCheckoutFieldErrors({});
    setCheckoutOpen(true);
  };

  const handleCheckout = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!listing || checkoutBusy) return;
    const nextErrors: Record<string, string> = {};
    if (shippingAddress.trim().length < 10) {
      nextErrors.shippingAddress = "Enter a complete delivery address (at least 10 characters).";
    }
    if (!/^[+\d][\d\s-]{5,24}$/.test(shippingPhone.trim())) {
      nextErrors.shippingPhone = "Enter a valid phone number (e.g. +8801712345678).";
    }
    setCheckoutFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setCheckoutBusy(true);
    setCheckoutError(null);
    try {
      const { data } = await api.post<CheckoutResponse>("/orders/checkout", {
        listingId: listing.id,
        shippingAddress: shippingAddress.trim(),
        shippingPhone: shippingPhone.trim(),
      });
      if (data?.url) {
        // Keep the session token intact while redirecting to Stripe Checkout.
        window.location.assign(data.url);
        return;
      }
      setCheckoutError("Stripe did not return a checkout URL. Please try again.");
    } catch (err) {
      if (isApiError(err) && err.code === "STRIPE_NOT_CONFIGURED") {
        setCheckoutError(
          "Stripe Checkout is not configured on this server yet. Add STRIPE_SECRET_KEY to the API environment to enable payments. Your account is still signed in.",
        );
      } else {
        setCheckoutError(getErrorMessage(err, "Could not start checkout. Please try again."));
      }
    } finally {
      setCheckoutBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="container-page py-8 lg:py-10" aria-label="Loading listing" role="status">
        <Skeleton className="h-4 w-40" />
        <div className="mt-6 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-3">
            <Skeleton className="aspect-[4/3] w-full rounded-3xl" />
            <div className="flex gap-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-20 w-24 rounded-2xl" />
              ))}
            </div>
          </div>
          <div className="space-y-4">
            <Skeleton className="h-6 w-28 rounded-full" />
            <Skeleton className="h-9 w-11/12" />
            <Skeleton className="h-9 w-2/3" />
            <Skeleton className="h-10 w-40" />
            <Skeleton className="h-28 w-full rounded-2xl" />
            <Skeleton className="h-12 w-full rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="container-page py-16">
        <EmptyState
          icon={Package}
          title="Listing not found"
          description="This listing may have been sold, removed, or is awaiting admin approval."
          action={
            <Link href="/listings" className={buttonClasses({ variant: "primary" })}>
              Browse other listings
            </Link>
          }
        />
      </div>
    );
  }

  if (loadError || !listing) {
    return (
      <div className="container-page py-16">
        <div className="mx-auto max-w-md rounded-3xl border border-line bg-paper p-8 text-center shadow-soft">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-danger-soft text-danger">
            <AlertCircle className="h-7 w-7" aria-hidden="true" />
          </span>
          <h1 className="font-display text-xl font-bold text-ink">Could not load this listing</h1>
          <p className="mt-2 text-sm text-muted">{loadError ?? "Please try again."}</p>
          <Button className="mt-5" onClick={() => void loadListing()}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try again
          </Button>
        </div>
      </div>
    );
  }

  const sellerName = listing.seller?.businessName || listing.seller?.name || "Bechedaw seller";
  const totalReviews = reviewSummary?.count ?? reviewMeta?.total ?? reviews.length;

  return (
    <div className="bg-cream">
      <div className="container-page py-6 lg:py-9">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/listings"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition hover:text-brand"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to listings
          </Link>
          <nav aria-label="Breadcrumb" className="text-xs font-medium text-muted">
            <Link href="/" className="hover:text-brand">
              Home
            </Link>
            <span className="mx-2" aria-hidden="true">
              /
            </span>
            <Link href="/listings" className="hover:text-brand">
              Listings
            </Link>
            {listing.category && (
              <>
                <span className="mx-2" aria-hidden="true">
                  /
                </span>
                <Link href={`/listings?category=${listing.category.slug}`} className="hover:text-brand">
                  {listing.category.name}
                </Link>
              </>
            )}
          </nav>
        </div>

        {!isLive && (isOwner || isAdmin) && (
          <InlineAlert tone="warning" className="mt-4">
            <div className="flex flex-wrap items-center gap-2">
              <span>
                This listing is currently <strong>{listingStatusLabel(listing.status)}</strong> and is not visible to
                the public.
              </span>
              {listing.rejectionReason && <span>Reason: {listing.rejectionReason}</span>}
            </div>
          </InlineAlert>
        )}

        <div className="mt-5 grid gap-8 lg:grid-cols-[1.08fr_0.92fr]">
          {/* Gallery */}
          <div>
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl border border-line bg-paper shadow-card">
              {showCurrentImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={currentImageUrl ?? ""}
                  alt={`${listing.title} — image ${activeImage + 1}`}
                  className="h-full w-full object-cover"
                  onError={() =>
                    setFailedImages((current) => ({ ...current, [images[activeImage] ?? ""]: true }))
                  }
                />
              ) : (
                <div className="dot-grid flex h-full w-full flex-col items-center justify-center gap-2 bg-brand-soft/60 text-brand/60">
                  <ImageOff className="h-10 w-10" aria-hidden="true" />
                  <span className="text-xs font-semibold">No image available</span>
                </div>
              )}
              <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                {listing.isFeatured && <Badge tone="ink">Featured</Badge>}
                {!isLive && <Badge tone={listingStatusTone(listing.status)}>{listingStatusLabel(listing.status)}</Badge>}
              </div>
              <button
                type="button"
                onClick={() => void handleWishlist()}
                disabled={wishlistBusy}
                aria-pressed={saved}
                aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
                className="absolute right-4 top-4 inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white/95 text-ink shadow-soft transition hover:scale-105 hover:text-danger disabled:opacity-60"
              >
                <Heart className={`h-5 w-5 ${saved ? "fill-danger text-danger" : ""}`} aria-hidden="true" />
              </button>
            </div>

            {images.length > 1 && (
              <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
                {images.map((url, index) => {
                  const resolved = resolveImageUrl(url);
                  const failed = failedImages[url];
                  return (
                    <button
                      key={`${url}-${index}`}
                      type="button"
                      onClick={() => setActiveImage(index)}
                      aria-label={`Show image ${index + 1}`}
                      aria-current={index === activeImage ? "true" : undefined}
                      className={`relative h-20 w-24 shrink-0 overflow-hidden rounded-2xl border-2 bg-paper transition ${
                        index === activeImage ? "border-brand shadow-soft" : "border-line opacity-75 hover:opacity-100"
                      }`}
                    >
                      {resolved && !failed ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={resolved}
                          alt=""
                          className="h-full w-full object-cover"
                          onError={() => setFailedImages((current) => ({ ...current, [url]: true }))}
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-muted">
                          <ImageOff className="h-5 w-5" aria-hidden="true" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Details */}
          <div className="space-y-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                {listing.category && (
                  <Link
                    href={`/listings?category=${listing.category.slug}`}
                    className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-dark transition hover:bg-brand-mint/70"
                  >
                    {listing.category.name}
                  </Link>
                )}
                <Badge tone="neutral">{conditionLabel(listing.condition)}</Badge>
              </div>
              <h1 className="mt-3 text-balance font-display text-2xl font-bold leading-tight text-ink sm:text-3xl">
                {listing.title}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                  {listing.location}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4" aria-hidden="true" />
                  {timeAgo(listing.createdAt)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Eye className="h-4 w-4" aria-hidden="true" />
                  {formatNumber(listing.views)} view{listing.views === 1 ? "" : "s"}
                </span>
              </div>
            </div>

            <div className="rounded-3xl border border-line bg-paper p-5 shadow-soft">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">Price</p>
                  <p className="mt-1 font-display text-3xl font-extrabold text-brand">{formatPrice(listing.price)}</p>
                </div>
                <div className="flex items-center gap-1.5 text-sm">
                  <Stars value={reviewSummary?.averageRating ?? 0} size={16} />
                  <span className="font-semibold text-ink">
                    {totalReviews > 0 ? (reviewSummary?.averageRating ?? 0).toFixed(1) : "New"}
                  </span>
                  <span className="text-xs text-muted">({totalReviews} review{totalReviews === 1 ? "" : "s"})</span>
                </div>
              </div>

              {isOwner ? (
                <div className="mt-4 space-y-2">
                  <InlineAlert tone="info">This is your listing. Buyers will see the button to purchase it.</InlineAlert>
                  <Link
                    href={`/dashboard/seller/listings/${listing.id}/edit`}
                    className={buttonClasses({ variant: "outline", size: "lg", className: "w-full" })}
                  >
                    Manage listing
                  </Link>
                </div>
              ) : isLive ? (
                <div className="mt-4 space-y-2">
                  <Button size="lg" className="w-full" onClick={openCheckout}>
                    <ShoppingBag className="h-5 w-5" aria-hidden="true" />
                    Buy now
                  </Button>
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full"
                    onClick={() => void handleWishlist()}
                    loading={wishlistBusy}
                  >
                    <Heart className={`h-4 w-4 ${saved ? "fill-danger text-danger" : ""}`} aria-hidden="true" />
                    {saved ? "Saved to wishlist" : "Save to wishlist"}
                  </Button>
                </div>
              ) : (
                <div className="mt-4">
                  <InlineAlert tone="warning">
                    This listing is not available for purchase right now ({listingStatusLabel(listing.status)}).
                  </InlineAlert>
                </div>
              )}

              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-4 text-center text-xs">
                <div className="rounded-xl bg-cream/70 px-2 py-2.5">
                  <Lock className="mx-auto h-4 w-4 text-brand" aria-hidden="true" />
                  <p className="mt-1 font-semibold text-ink">Stripe checkout</p>
                </div>
                <div className="rounded-xl bg-cream/70 px-2 py-2.5">
                  <ShieldCheck className="mx-auto h-4 w-4 text-brand" aria-hidden="true" />
                  <p className="mt-1 font-semibold text-ink">Server verified</p>
                </div>
                <div className="rounded-xl bg-cream/70 px-2 py-2.5">
                  <Truck className="mx-auto h-4 w-4 text-brand" aria-hidden="true" />
                  <p className="mt-1 font-semibold text-ink">Tracked delivery</p>
                </div>
              </div>
            </div>

            {/* Seller card */}
            <Card>
              <CardBody className="flex flex-wrap items-center gap-4">
                <Avatar src={listing.seller?.profileImage} name={sellerName} size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">Sold by</p>
                  <p className="truncate font-display text-base font-bold text-ink">{sellerName}</p>
                  {listing.seller?.businessName && listing.seller?.name && (
                    <p className="truncate text-xs text-muted">{listing.seller.name}</p>
                  )}
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                    <span className="inline-flex items-center gap-1">
                      <Store className="h-3.5 w-3.5" aria-hidden="true" />
                      Member since {formatDate(listing.seller?.createdAt)}
                    </span>
                    {sellerSummary && sellerSummary.count > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <Star className="h-3.5 w-3.5 fill-sun text-sun" aria-hidden="true" />
                        {sellerSummary.averageRating.toFixed(1)} seller rating ({sellerSummary.count})
                      </span>
                    )}
                  </div>
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardHeader title="Description" />
              <CardBody>
                <p className="whitespace-pre-line text-sm leading-7 text-ink/85">{listing.description}</p>
                <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4 text-sm">
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Condition</dt>
                    <dd className="mt-0.5 font-medium text-ink">{conditionLabel(listing.condition)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Location</dt>
                    <dd className="mt-0.5 font-medium text-ink">{listing.location}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Listed</dt>
                    <dd className="mt-0.5 font-medium text-ink">{formatDate(listing.createdAt)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Listing ID</dt>
                    <dd className="mt-0.5 truncate font-mono text-xs text-ink/70">{listing.id}</dd>
                  </div>
                </dl>
              </CardBody>
            </Card>
          </div>
        </div>

        {/* Reviews */}
        <section id="reviews" className="mt-12 scroll-mt-24">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Verified purchases</p>
              <h2 className="mt-1.5 font-display text-2xl font-bold text-ink">Reviews for this listing</h2>
            </div>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-[300px_1fr]">
            <Card className="h-fit">
              <CardBody className="space-y-4">
                <div className="text-center">
                  <p className="font-display text-4xl font-extrabold text-ink">
                    {totalReviews > 0 ? (reviewSummary?.averageRating ?? 0).toFixed(1) : "—"}
                  </p>
                  <Stars value={reviewSummary?.averageRating ?? 0} size={18} className="mt-1 justify-center" />
                  <p className="mt-1 text-xs text-muted">
                    Based on {totalReviews} review{totalReviews === 1 ? "" : "s"}
                  </p>
                </div>
                <div className="space-y-1.5">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = reviewSummary?.distribution?.[String(star)] ?? 0;
                    const pct = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
                    return (
                      <div key={star} className="flex items-center gap-2 text-xs">
                        <span className="w-8 shrink-0 font-medium text-muted">{star} star</span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-line/70">
                          <div className="h-full rounded-full bg-sun" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="w-6 shrink-0 text-right font-semibold text-ink/70">{count}</span>
                      </div>
                    );
                  })}
                </div>
                <p className="rounded-xl bg-cream/70 px-3 py-2 text-xs leading-5 text-muted">
                  Only buyers with delivered orders can leave a review.
                </p>
              </CardBody>
            </Card>

            <div className="space-y-4">
              {reviewsLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 2 }).map((_, index) => (
                    <Skeleton key={index} className="h-28 w-full rounded-3xl" />
                  ))}
                </div>
              ) : reviews.length === 0 ? (
                <EmptyState
                  icon={Star}
                  title="No reviews yet"
                  description="Be the first buyer to purchase this item and share your experience."
                />
              ) : (
                <>
                  {reviews.map((review) => (
                    <article key={review.id} className="rounded-3xl border border-line bg-paper p-5 shadow-soft">
                      <div className="flex items-start gap-3">
                        <Avatar src={review.reviewer?.profileImage} name={review.reviewer?.name} size="md" />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-bold text-ink">{review.reviewer?.name ?? "Bechedaw buyer"}</p>
                            <span className="text-xs text-muted">{formatDate(review.createdAt)}</span>
                          </div>
                          <Stars value={review.rating} size={14} className="mt-1" />
                          <p className="mt-2 text-sm leading-6 text-ink/85">{review.comment}</p>
                        </div>
                      </div>
                    </article>
                  ))}
                  {reviewMeta?.hasNextPage && (
                    <div className="flex justify-center">
                      <Button
                        variant="outline"
                        loading={loadingMore}
                        onClick={() => void loadReviews((reviewMeta.page ?? 1) + 1, true)}
                      >
                        Load more reviews
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </section>

        {/* Similar listings */}
        {similar.length > 0 && (
          <section className="mt-12">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Keep exploring</p>
                <h2 className="mt-1.5 font-display text-2xl font-bold text-ink">
                  More in {listing.category?.name ?? "this category"}
                </h2>
              </div>
              <Link
                href={`/listings?category=${listing.category?.slug ?? ""}`}
                className="text-sm font-semibold text-brand hover:underline"
              >
                View all
              </Link>
            </div>
            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {similar.map((item) => (
                <ListingCard key={item.id} listing={item} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Checkout modal */}
      <Modal
        open={checkoutOpen}
        onClose={() => {
          if (!checkoutBusy) setCheckoutOpen(false);
        }}
        title="Confirm delivery details"
        description="Enter where you want this item delivered. You will complete payment on Stripe's secure checkout page."
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setCheckoutOpen(false)} disabled={checkoutBusy}>
              Cancel
            </Button>
            <Button type="submit" form="checkout-form" loading={checkoutBusy}>
              <Lock className="h-4 w-4" aria-hidden="true" />
              Continue to Stripe
            </Button>
          </>
        }
      >
        <form id="checkout-form" onSubmit={handleCheckout} className="space-y-4" noValidate>
          {checkoutError && (
            <InlineAlert tone="error">
              <span className="inline-flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                {checkoutError}
              </span>
            </InlineAlert>
          )}

          <div className="flex items-center gap-3 rounded-2xl border border-line bg-cream/60 p-3">
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-cream">
              {showCurrentImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={currentImageUrl ?? ""} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-muted">
                  <ImageOff className="h-5 w-5" aria-hidden="true" />
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="line-clamp-1 text-sm font-bold text-ink">{listing.title}</p>
              <p className="text-xs text-muted">Sold by {sellerName}</p>
            </div>
            <p className="font-display text-lg font-bold text-brand">{formatPrice(listing.price)}</p>
          </div>

          <div>
            <Label htmlFor="checkout-address" required>
              Delivery address
            </Label>
            <Textarea
              id="checkout-address"
              value={shippingAddress}
              onChange={(event) => setShippingAddress(event.target.value)}
              placeholder="House, road, area, city"
              invalid={Boolean(checkoutFieldErrors.shippingAddress)}
              maxLength={500}
              data-autofocus
            />
            <FieldError>{checkoutFieldErrors.shippingAddress}</FieldError>
          </div>

          <div>
            <Label htmlFor="checkout-phone" required>
              Contact phone
            </Label>
            <Input
              id="checkout-phone"
              value={shippingPhone}
              onChange={(event) => setShippingPhone(event.target.value)}
              placeholder="+8801712345678"
              invalid={Boolean(checkoutFieldErrors.shippingPhone)}
              maxLength={30}
              autoComplete="tel"
            />
            <FieldError>{checkoutFieldErrors.shippingPhone}</FieldError>
          </div>

          <p className="flex items-start gap-2 rounded-2xl bg-brand-soft/60 px-3 py-2.5 text-xs leading-5 text-brand-dark">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            Your order is confirmed only after the server verifies the payment with Stripe. If another buyer pays
            first, any captured payment is automatically refunded.
          </p>
        </form>
      </Modal>
    </div>
  );
}
