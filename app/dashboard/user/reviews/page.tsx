"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ImageOff, RefreshCw, Star } from "lucide-react";
import { api, buildQuery, getErrorMessage } from "@/lib/api";
import { formatDate, resolveImageUrl } from "@/lib/format";
import type { Pagination as PaginationMeta, Review } from "@/lib/types";
import { Avatar } from "@/components/ui/avatar";
import { Button, buttonClasses } from "@/components/ui/button";
import { EmptyState, InlineAlert } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { Stars } from "@/components/ui/stars";

const PAGE_SIZE = 8;

export default function UserReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, meta: pagination } = await api.get<Review[]>(
        `/reviews/my${buildQuery({ page, limit: PAGE_SIZE })}`,
      );
      setReviews(Array.isArray(data) ? data : []);
      setMeta(pagination ?? null);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load your reviews."));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          {meta ? (
            <>
              <span className="font-semibold text-ink">{meta.total}</span> review{meta.total === 1 ? "" : "s"} written by
              you
            </>
          ) : (
            "Reviews you have written for delivered orders."
          )}
        </p>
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

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-32 w-full rounded-3xl" />
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <EmptyState
          icon={Star}
          title="You have not written any reviews yet"
          description="Once you confirm delivery of an order, you can rate the seller and share your experience from the order page."
          action={
            <Link href="/dashboard/user/orders" className={buttonClasses({ variant: "primary" })}>
              View my orders
            </Link>
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {reviews.map((review) => {
              const image = resolveImageUrl(review.listing?.image);
              return (
                <article
                  key={review.id}
                  className="rounded-3xl border border-line bg-paper p-4 shadow-soft sm:p-5"
                >
                  <div className="flex flex-col gap-4 sm:flex-row">
                    <Link
                      href={review.listing ? `/listings/${review.listing.id}` : `/dashboard/user/orders/${review.orderId}`}
                      className="relative block h-24 w-full shrink-0 overflow-hidden rounded-2xl bg-cream sm:h-24 sm:w-28"
                      aria-label={`View ${review.listing?.title ?? "listing"}`}
                    >
                      {image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={image} alt={review.listing?.title ?? "Reviewed listing"} className="h-full w-full object-cover" />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-muted">
                          <ImageOff className="h-6 w-6" aria-hidden="true" />
                        </span>
                      )}
                    </Link>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link
                            href={review.listing ? `/listings/${review.listing.id}` : `/dashboard/user/orders/${review.orderId}`}
                            className="line-clamp-1 font-display text-base font-bold text-ink transition hover:text-brand"
                          >
                            {review.listing?.title || "Listing"}
                          </Link>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <Stars value={review.rating} size={15} />
                            <span className="text-xs font-semibold text-ink">{review.rating}.0</span>
                            <span className="text-xs text-muted">· {formatDate(review.createdAt)}</span>
                          </div>
                        </div>
                      </div>
                      <p className="mt-2 text-sm leading-6 text-ink/85">{review.comment}</p>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <Link
                          href={`/dashboard/user/orders/${review.orderId}`}
                          className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-brand/30 hover:text-brand"
                        >
                          View order
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                        {review.reviewer && (
                          <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                            <Avatar src={review.reviewer.profileImage} name={review.reviewer.name} size="xs" />
                            {review.reviewer.name}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          <Pagination page={meta?.page ?? page} totalPages={meta?.totalPages ?? 1} onChange={setPage} className="pt-1" />
        </>
      )}
    </div>
  );
}
