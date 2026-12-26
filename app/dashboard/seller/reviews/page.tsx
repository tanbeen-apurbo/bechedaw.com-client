"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ImageOff, MessageSquareText, RefreshCw, Star } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { api, buildQuery, getErrorMessage } from "@/lib/api";
import { formatDate, resolveImageUrl } from "@/lib/format";
import type { Pagination as PaginationMeta, Review, ReviewSummary } from "@/lib/types";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState, InlineAlert } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { Stars } from "@/components/ui/stars";

const PAGE_SIZE = 6;
const EMPTY_SUMMARY: ReviewSummary = {
  averageRating: 0,
  count: 0,
  distribution: { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 },
};

export default function SellerReviewsPage() {
  const { user } = useAuth();
  const sellerId = user?.id ?? "";
  const [summary, setSummary] = useState<ReviewSummary>(EMPTY_SUMMARY);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!sellerId) return;
    setLoading(true);
    setError(null);
    try {
      const [summaryRes, listRes] = await Promise.all([
        api.get<ReviewSummary>(`/reviews/seller/${sellerId}/summary`),
        api.get<Review[]>(`/reviews/seller/${sellerId}${buildQuery({ page, limit: PAGE_SIZE })}`),
      ]);
      setSummary(summaryRes.data ?? EMPTY_SUMMARY);
      setReviews(Array.isArray(listRes.data) ? listRes.data : []);
      setMeta(listRes.meta ?? null);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load your reviews."));
    } finally {
      setLoading(false);
    }
  }, [page, sellerId]);

  useEffect(() => {
    void load();
  }, [load]);

  const distribution = summary.distribution ?? EMPTY_SUMMARY.distribution;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">Feedback left by buyers after their orders were delivered.</p>
        <Button variant="outline" size="sm" onClick={() => void load()} loading={loading}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Refresh
        </Button>
      </div>

      {error && (
        <InlineAlert tone="error">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{error}</span>
            <Button size="sm" variant="outline" onClick={() => void load()}>
              Try again
            </Button>
          </div>
        </InlineAlert>
      )}

      {loading && reviews.length === 0 ? (
        <div className="space-y-4">
          <Skeleton className="h-44 w-full rounded-3xl" />
          <Skeleton className="h-28 w-full rounded-3xl" />
          <Skeleton className="h-28 w-full rounded-3xl" />
        </div>
      ) : (
        <>
          <Card>
            <CardHeader title="Seller rating" description="Aggregated from every review of your shop." />
            <CardBody>
              <div className="grid gap-6 sm:grid-cols-[auto_1fr] sm:items-center">
                <div className="flex flex-col items-center justify-center rounded-2xl bg-cream/70 px-8 py-5 text-center">
                  <p className="font-display text-4xl font-bold text-ink">
                    {summary.count > 0 ? summary.averageRating.toFixed(1) : "—"}
                  </p>
                  <Stars value={summary.averageRating} size={18} className="mt-2" />
                  <p className="mt-1.5 text-xs text-muted">
                    {summary.count} review{summary.count === 1 ? "" : "s"}
                  </p>
                </div>
                <ul className="space-y-2" aria-label="Rating distribution">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = Number(distribution[String(star)] ?? 0);
                    const pct = summary.count > 0 ? Math.round((count / summary.count) * 100) : 0;
                    return (
                      <li key={star} className="flex items-center gap-3 text-xs">
                        <span className="flex w-10 shrink-0 items-center gap-1 font-semibold text-ink">
                          {star}
                          <Star className="h-3 w-3 fill-sun text-sun" aria-hidden="true" />
                        </span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-cream">
                          <div className="h-full rounded-full bg-sun" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="w-10 shrink-0 text-right font-medium text-muted">
                          {count} · {pct}%
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </CardBody>
          </Card>

          {reviews.length === 0 ? (
            <EmptyState
              icon={MessageSquareText}
              title="No reviews yet"
              description="After a buyer confirms delivery, they can rate your shop and share feedback. Great service usually earns great reviews."
              className="py-10"
            />
          ) : (
            <>
              <div className="space-y-3">
                {reviews.map((review) => {
                  const image = resolveImageUrl(review.listing?.image);
                  return (
                    <article key={review.id} className="rounded-3xl border border-line bg-paper p-4 shadow-soft sm:p-5">
                      <div className="flex items-start gap-3">
                        <Avatar src={review.reviewer?.profileImage} name={review.reviewer?.name ?? "Buyer"} size="md" />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-sm font-bold text-ink">{review.reviewer?.name ?? "Bechedaw buyer"}</p>
                              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                                <Stars value={review.rating} size={14} />
                                <span className="text-xs font-semibold text-ink">{review.rating}.0</span>
                                <span className="text-xs text-muted">· {formatDate(review.createdAt)}</span>
                              </div>
                            </div>
                            {review.listing && (
                              <Link
                                href={`/listings/${review.listing.id}`}
                                className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-brand/30 hover:text-brand"
                              >
                                {review.listing.title}
                                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                              </Link>
                            )}
                          </div>
                          <p className="mt-2.5 text-sm leading-6 text-ink/85">{review.comment}</p>
                        </div>
                        <span className="relative hidden h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-cream sm:flex">
                          {image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={image}
                              alt={review.listing?.title ?? "Reviewed listing"}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <ImageOff className="h-5 w-5 text-muted" aria-hidden="true" />
                          )}
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
              <Pagination
                page={meta?.page ?? page}
                totalPages={meta?.totalPages ?? 1}
                onChange={setPage}
                className="pt-2"
              />
            </>
          )}
        </>
      )}
    </div>
  );
}
