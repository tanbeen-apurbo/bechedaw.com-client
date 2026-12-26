"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowUpRight, ImageOff, RefreshCw, Search, Star, Trash2, X } from "lucide-react";
import { useToast } from "@/context/toast-context";
import { api, buildQuery, getErrorMessage } from "@/lib/api";
import { formatDate, formatDateTime, resolveImageUrl } from "@/lib/format";
import type { Pagination as PaginationMeta, Review } from "@/lib/types";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { EmptyState, InlineAlert } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/field";
import { ConfirmDialog } from "@/components/ui/modal";
import { Pagination } from "@/components/ui/pagination";
import { TableSkeleton } from "@/components/ui/skeleton";
import { Stars } from "@/components/ui/stars";

const PAGE_SIZE = 8;

export default function AdminReviewsPage() {
  const { success, error: toastError } = useToast();
  const [rating, setRating] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Review[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Review | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const { data, meta: pagination } = await api.get<Review[]>(
          `/reviews/admin/all${buildQuery({
            rating: rating || undefined,
            search: search || undefined,
            page,
            limit: PAGE_SIZE,
          })}`,
        );
        setItems(Array.isArray(data) ? data : []);
        setMeta(pagination ?? null);
      } catch (err) {
        setError(getErrorMessage(err, "Could not load reviews."));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [page, rating, search],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const hasFilters = Boolean(rating || search);

  const clearFilters = () => {
    setRating("");
    setSearch("");
    setSearchInput("");
    setPage(1);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setActionError(null);
    try {
      await api.delete(`/reviews/${deleteTarget.id}`);
      success("Review deleted and the reviewer was notified.");
      setDeleteTarget(null);
      // If this was the last item on the page, step back a page after reloading.
      if (items.length === 1 && page > 1) setPage((current) => current - 1);
      else await load(true);
    } catch (err) {
      const message = getErrorMessage(err, "Could not delete this review.");
      setActionError(message);
      toastError(message);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <form onSubmit={handleSearch} className="flex min-w-0 flex-1 flex-wrap items-center gap-2" role="search">
          <div className="relative min-w-0 flex-1 sm:max-w-sm">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Comment, reviewer or listing…"
              aria-label="Search reviews"
              className="pl-10 pr-9"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setSearch("");
                  setPage(1);
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted transition hover:bg-cream hover:text-ink"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
          <Select
            aria-label="Filter by rating"
            value={rating}
            onChange={(event) => {
              setRating(event.target.value);
              setPage(1);
            }}
            wrapperClassName="w-36"
          >
            <option value="">All ratings</option>
            {[5, 4, 3, 2, 1].map((value) => (
              <option key={value} value={value}>
                {value} star{value === 1 ? "" : "s"}
              </option>
            ))}
          </Select>
          <Button type="submit" size="sm" variant="secondary">
            Search
          </Button>
        </form>
        <Button variant="outline" size="sm" onClick={() => void load()} loading={loading}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Refresh
        </Button>
        {hasFilters && (
          <button type="button" onClick={clearFilters} className="text-xs font-semibold text-brand hover:underline">
            Clear filters
          </button>
        )}
      </div>

      {actionError && (
        <InlineAlert tone="error">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{actionError}</span>
            <Button size="sm" variant="outline" onClick={() => setActionError(null)}>
              Dismiss
            </Button>
          </div>
        </InlineAlert>
      )}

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
        <TableSkeleton rows={4} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Star}
          title={hasFilters ? "No reviews match these filters" : "No reviews yet"}
          description={
            hasFilters
              ? "Try a different rating or clear the search."
              : "Reviews from buyers will appear here after their orders are delivered."
          }
          action={
            hasFilters ? (
              <Button variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <p className="text-xs font-medium text-muted" role="status">
            Showing {items.length} of {meta?.total ?? items.length} review
            {(meta?.total ?? items.length) === 1 ? "" : "s"}
          </p>
          <div className="space-y-3">
            {items.map((review) => {
              const image = resolveImageUrl(review.listing?.image);
              return (
                <article key={review.id} className="rounded-3xl border border-line bg-paper p-4 shadow-soft sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <Avatar
                        src={review.reviewer?.profileImage ?? null}
                        name={review.reviewer?.name ?? "Reviewer"}
                        size="md"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-ink">
                          {review.reviewer?.name ?? "Bechedaw buyer"}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2">
                          <Stars value={review.rating} size={14} />
                          <span className="text-xs font-semibold text-ink">{review.rating}.0</span>
                          <span className="text-xs text-muted">· {formatDateTime(review.createdAt)}</span>
                        </div>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-danger hover:bg-danger-soft"
                      onClick={() => setDeleteTarget(review)}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </Button>
                  </div>

                  <p className="mt-3 rounded-2xl bg-cream/60 px-4 py-3 text-sm leading-6 text-ink/85">
                    {review.comment}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    {review.listing && (
                      <Link
                        href={`/listings/${review.listing.id}`}
                        className="inline-flex items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-3 text-xs font-semibold text-ink transition hover:border-brand/30 hover:text-brand"
                      >
                        <span className="relative flex h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-cream">
                          {image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={image}
                              alt={review.listing.title}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <ImageOff className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                          )}
                        </span>
                        <span className="line-clamp-1 max-w-[220px]">{review.listing.title}</span>
                        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    )}
                    <span className="text-[11px] text-muted">Order review · {formatDate(review.createdAt)}</span>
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={handleDelete}
        title="Delete this review?"
        description={
          deleteTarget
            ? `The ${deleteTarget.rating}-star review from ${deleteTarget.reviewer?.name ?? "this buyer"} will be permanently removed and the reviewer will be notified.`
            : undefined
        }
        confirmLabel="Delete review"
        tone="danger"
        loading={deleting}
      />
    </div>
  );
}
