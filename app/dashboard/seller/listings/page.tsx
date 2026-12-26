"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Eye,
  ImageOff,
  MapPin,
  Pencil,
  PlusCircle,
  RefreshCw,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { useToast } from "@/context/toast-context";
import { api, buildQuery, getErrorMessage } from "@/lib/api";
import {
  conditionLabel,
  formatDate,
  formatNumber,
  formatPrice,
  listingStatusLabel,
  listingStatusTone,
  resolveImageUrl,
} from "@/lib/format";
import type { Listing, ListingStatus } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { EmptyState, InlineAlert } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/field";
import { ConfirmDialog } from "@/components/ui/modal";
import { Pagination } from "@/components/ui/pagination";
import { TableSkeleton } from "@/components/ui/skeleton";

const PAGE_SIZE = 8;

const TABS: Array<{ value: "" | ListingStatus; label: string }> = [
  { value: "", label: "All" },
  { value: "pending", label: "Pending review" },
  { value: "active", label: "Live" },
  { value: "rejected", label: "Needs changes" },
  { value: "sold", label: "Sold" },
];

function ListingThumb({ listing }: { listing: Listing }) {
  const resolved = resolveImageUrl(listing.images?.[0]);
  const [failed, setFailed] = useState(false);
  return (
    <span className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-cream sm:h-24 sm:w-28">
      {resolved && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={resolved}
          alt={listing.title}
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <ImageOff className="h-6 w-6 text-muted" aria-hidden="true" />
      )}
    </span>
  );
}

export default function SellerListingsPage() {
  const { success, error: toastError } = useToast();
  const [status, setStatus] = useState<"" | ListingStatus>("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [listings, setListings] = useState<Listing[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Listing | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, meta } = await api.get<Listing[]>(
        `/listings/seller/mine${buildQuery({
          status: status || undefined,
          search: search || undefined,
          page,
          limit: PAGE_SIZE,
        })}`,
      );
      const items = Array.isArray(data) ? data : [];
      const pages = meta?.totalPages ?? 1;
      if (items.length === 0 && page > 1 && page > pages) {
        setPage(pages);
        return;
      }
      setListings(items);
      setTotal(meta?.total ?? 0);
      setTotalPages(pages);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load your listings."));
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const changeTab = (next: "" | ListingStatus) => {
    setStatus(next);
    setPage(1);
  };

  const applySearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  const clearSearch = () => {
    setSearchInput("");
    setSearch("");
    setPage(1);
  };

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await api.delete(`/listings/${deleteTarget.id}`);
      success(`"${deleteTarget.title}" was deleted.`);
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toastError(getErrorMessage(err, "Could not delete this listing."));
    } finally {
      setDeleting(false);
    }
  };

  const hasFilters = Boolean(status || search);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar flex max-w-full gap-1.5 overflow-x-auto rounded-full border border-line bg-paper p-1 shadow-soft">
          {TABS.map((tab) => (
            <button
              key={tab.value || "all"}
              type="button"
              onClick={() => changeTab(tab.value)}
              aria-pressed={status === tab.value}
              className={cn(
                "whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                status === tab.value ? "bg-brand text-white shadow-soft" : "text-muted hover:bg-cream hover:text-ink",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={applySearch} className="flex items-center gap-1.5" role="search">
            <label htmlFor="seller-listing-search" className="sr-only">
              Search your listings
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
              <Input
                id="seller-listing-search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search listings…"
                className="h-10 w-48 pl-9 pr-8 sm:w-56"
                maxLength={100}
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={clearSearch}
                  className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-cream hover:text-ink"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
            <Button type="submit" variant="outline" size="sm" className="h-10">
              Search
            </Button>
          </form>
          <Link href="/dashboard/seller/listings/create" className={buttonClasses({ variant: "primary", size: "sm", className: "h-10" })}>
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            Add listing
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium text-muted" role="status">
          {loading ? "Loading listings…" : `${total} listing${total === 1 ? "" : "s"}${hasFilters ? " match your filters" : ""}`}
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
        <TableSkeleton rows={4} />
      ) : listings.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title={hasFilters ? "No listings match these filters" : "You have not created any listings yet"}
          description={
            hasFilters
              ? "Try a different status tab or clear your search to see more of your listings."
              : "Create your first listing with clear photos and honest details. An admin reviews it before it goes live."
          }
          action={
            hasFilters ? (
              <Button
                variant="outline"
                onClick={() => {
                  setStatus("");
                  clearSearch();
                }}
              >
                Clear filters
              </Button>
            ) : (
              <Link href="/dashboard/seller/listings/create" className={buttonClasses({ variant: "primary" })}>
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                Add your first listing
              </Link>
            )
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {listings.map((listing) => {
              const sold = listing.status === "sold";
              return (
                <article
                  key={listing.id}
                  className="rounded-3xl border border-line bg-paper p-4 shadow-soft sm:p-5"
                >
                  <div className="flex flex-col gap-4 sm:flex-row">
                    <Link
                      href={`/listings/${listing.id}`}
                      className="block shrink-0"
                      aria-label={`View listing ${listing.title}`}
                    >
                      <ListingThumb listing={listing} />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={listingStatusTone(listing.status)}>{listingStatusLabel(listing.status)}</Badge>
                        {listing.isFeatured && <Badge tone="amber">Featured</Badge>}
                        <Badge tone="neutral">{conditionLabel(listing.condition)}</Badge>
                      </div>
                      <Link
                        href={`/listings/${listing.id}`}
                        className="mt-2 block font-display text-base font-bold text-ink transition hover:text-brand"
                      >
                        {listing.title}
                      </Link>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                        <span className="font-semibold text-brand">{listing.category?.name ?? "Uncategorised"}</span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                          {listing.location}
                        </span>
                        <span>Listed {formatDate(listing.createdAt)}</span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                        <span className="inline-flex items-center gap-1">
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          {formatNumber(listing.views)} views
                        </span>
                        <span>{listing.salesCount ?? 0} sold</span>
                        <span className="font-display text-base font-bold text-ink">{formatPrice(listing.price)}</span>
                      </div>

                      {listing.status === "rejected" && (
                        <p className="mt-3 flex items-start gap-2 rounded-xl border border-danger/15 bg-danger-soft px-3 py-2 text-xs leading-5 text-danger-dark">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>
                            <strong>Admin feedback:</strong>{" "}
                            {listing.rejectionReason || "Please review the listing and submit changes."}
                          </span>
                        </p>
                      )}
                      {listing.status === "pending" && (
                        <p className="mt-3 rounded-xl bg-accent-soft/70 px-3 py-2 text-xs leading-5 text-accent-dark">
                          This listing is waiting for admin review. You can edit it, but changes will restart the review.
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-wrap items-start gap-2 sm:flex-col sm:items-stretch">
                      {!sold && (
                        <Link
                          href={`/dashboard/seller/listings/${listing.id}/edit`}
                          className={buttonClasses({ variant: "outline", size: "sm" })}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </Link>
                      )}
                      <Link href={`/listings/${listing.id}`} className={buttonClasses({ variant: "outline", size: "sm" })}>
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        View
                      </Link>
                      {!sold && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-danger hover:bg-danger-soft"
                          onClick={() => setDeleteTarget(listing)}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Delete
                        </Button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          <Pagination page={page} totalPages={totalPages} onChange={setPage} className="pt-2" />
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={handleDelete}
        title="Delete this listing?"
        description={
          deleteTarget
            ? `"${deleteTarget.title}" will be removed from the marketplace. Existing orders keep their saved details.`
            : undefined
        }
        confirmLabel="Delete listing"
        cancelLabel="Keep listing"
        tone="danger"
        loading={deleting}
      />
    </div>
  );
}
