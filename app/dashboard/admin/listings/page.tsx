"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  CheckCircle2,
  Clock,
  Eye,
  ImageOff,
  MapPin,
  RefreshCw,
  Search,
  Star,
  Trash2,
  X,
  XCircle,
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
import type { Category, Listing, Pagination as PaginationMeta } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { EmptyState, InlineAlert } from "@/components/ui/empty-state";
import { Input, Label, Select, Textarea } from "@/components/ui/field";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { Pagination } from "@/components/ui/pagination";
import { TableSkeleton } from "@/components/ui/skeleton";

const PAGE_SIZE = 8;

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "pending", label: "Pending review" },
  { value: "active", label: "Live (active)" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "sold", label: "Sold" },
];

const CONDITION_OPTIONS = [
  { value: "", label: "Any condition" },
  { value: "new", label: "Brand new" },
  { value: "like-new", label: "Like new" },
  { value: "used", label: "Used" },
  { value: "refurbished", label: "Refurbished" },
];

export default function AdminListingsPage() {
  const { success, error: toastError } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [condition, setCondition] = useState("");
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Listing[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState<{ id: string; action: string } | null>(null);

  const [rejectTarget, setRejectTarget] = useState<Listing | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState<string | null>(null);
  const [removeTarget, setRemoveTarget] = useState<Listing | null>(null);

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const { data, meta: pagination } = await api.get<Listing[]>(
          `/listings/admin/all${buildQuery({
            status: status || undefined,
            category: category || undefined,
            condition: condition || undefined,
            featured: featuredOnly ? "true" : undefined,
            search: search || undefined,
            page,
            limit: PAGE_SIZE,
          })}`,
        );
        setItems(Array.isArray(data) ? data : []);
        setMeta(pagination ?? null);
      } catch (err) {
        setError(getErrorMessage(err, "Could not load listings."));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [category, condition, featuredOnly, page, search, status],
  );

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    let cancelled = false;
    api
      .get<Category[]>("/categories?includeInactive=true")
      .then(({ data }) => {
        if (!cancelled) setCategories(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        // Category filter is optional; the list still works without it.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const hasFilters = Boolean(status || category || condition || featuredOnly || search);

  const clearFilters = () => {
    setStatus("");
    setCategory("");
    setCondition("");
    setFeaturedOnly(false);
    setSearch("");
    setSearchInput("");
    setPage(1);
  };

  const perform = async (
    listing: Listing,
    action: string,
    request: () => Promise<{ data: Listing }>,
    message: (updated: Listing) => string,
  ) => {
    if (busy) return;
    setBusy({ id: listing.id, action });
    setActionError(null);
    try {
      const { data } = await request();
      success(message(data));
      await load(true);
      return data;
    } catch (err) {
      const text = getErrorMessage(err, "Could not update this listing.");
      setActionError(text);
      toastError(text);
      return null;
    } finally {
      setBusy(null);
    }
  };

  const handleApprove = (listing: Listing) =>
    void perform(
      listing,
      "approve",
      () => api.patch<Listing>(`/listings/admin/${listing.id}/approve`),
      (updated) => `"${updated.title}" approved and is now live.`,
    );

  const handleFeature = (listing: Listing) => {
    const action = listing.isFeatured ? "unfeature" : "feature";
    void perform(
      listing,
      action,
      () => api.patch<Listing>(`/listings/admin/${listing.id}/${action}`),
      (updated) =>
        updated.isFeatured
          ? `"${updated.title}" is now featured on the homepage.`
          : `"${updated.title}" removed from featured listings.`,
    );
  };

  const handleReject = async () => {
    if (!rejectTarget) return;
    if (rejectReason.trim().length < 3) {
      setRejectError("Give the seller a clear reason (at least 3 characters).");
      return;
    }
    setRejectError(null);
    const updated = await perform(
      rejectTarget,
      "reject",
      () => api.patch<Listing>(`/listings/admin/${rejectTarget.id}/reject`, { reason: rejectReason.trim() }),
      (listing) => `"${listing.title}" was rejected and the seller was notified.`,
    );
    if (updated) {
      setRejectTarget(null);
      setRejectReason("");
    } else {
      setRejectError("Could not reject this listing. Please try again.");
    }
  };

  const handleRemove = async () => {
    if (!removeTarget) return;
    const target = removeTarget;
    setBusy({ id: target.id, action: "remove" });
    setActionError(null);
    try {
      await api.patch(`/listings/admin/${target.id}/remove`);
      success(`"${target.title}" was removed from the marketplace.`);
      setRemoveTarget(null);
      await load(true);
    } catch (err) {
      const text = getErrorMessage(err, "Could not remove this listing.");
      setActionError(text);
      toastError(text);
      setRemoveTarget(null);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-line bg-paper p-4 shadow-soft sm:p-5">
        <form onSubmit={handleSearch} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-12" role="search">
          <div className="relative sm:col-span-2 xl:col-span-4">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Title, description, location or seller…"
              aria-label="Search listings"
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
            aria-label="Filter by status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            wrapperClassName="xl:col-span-2"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value || "all"} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filter by category"
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setPage(1);
            }}
            wrapperClassName="xl:col-span-2"
          >
            <option value="">All categories</option>
            {categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
                {item.isActive ? "" : " (inactive)"}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filter by condition"
            value={condition}
            onChange={(event) => {
              setCondition(event.target.value);
              setPage(1);
            }}
            wrapperClassName="xl:col-span-2"
          >
            {CONDITION_OPTIONS.map((option) => (
              <option key={option.value || "any"} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <div className="flex items-center gap-2 xl:col-span-2">
            <Button type="submit" size="sm" variant="secondary">
              Search
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void load()}
              loading={loading}
              aria-label="Refresh listings"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </form>
        <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-line pt-3">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink">
            <input
              type="checkbox"
              checked={featuredOnly}
              onChange={(event) => {
                setFeaturedOnly(event.target.checked);
                setPage(1);
              }}
              className="h-4 w-4 accent-[#0f6b4f]"
            />
            Featured only
          </label>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-semibold text-brand hover:underline"
            >
              Clear all filters
            </button>
          )}
        </div>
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
          icon={BadgeCheck}
          title={hasFilters ? "No listings match these filters" : "No listings yet"}
          description={
            hasFilters
              ? "Try clearing filters or searching for a different keyword."
              : "Listings created by sellers will show up here for review."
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
            Showing {items.length} of {meta?.total ?? items.length} listing
            {(meta?.total ?? items.length) === 1 ? "" : "s"}
          </p>
          <div className="space-y-4">
            {items.map((listing) => {
              const image = resolveImageUrl(listing.images?.[0]);
              const isBusy = busy?.id === listing.id;
              const canApprove = listing.status === "pending" || listing.status === "rejected";
              const canReject = ["pending", "active", "approved"].includes(listing.status);
              const canFeature = listing.status === "active" || listing.status === "approved";
              const sellerName =
                listing.seller?.businessName || listing.seller?.name || "Unknown seller";
              return (
                <article
                  key={listing.id}
                  className={cn(
                    "rounded-3xl border border-line bg-paper p-4 shadow-soft sm:p-5",
                    isBusy && "opacity-80",
                  )}
                >
                  <div className="flex flex-col gap-4 sm:flex-row">
                    <Link
                      href={`/listings/${listing.id}`}
                      className="relative block h-36 w-full shrink-0 overflow-hidden rounded-2xl bg-cream sm:h-28 sm:w-36"
                      aria-label={`Preview ${listing.title}`}
                    >
                      {image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={image} alt={listing.title} className="h-full w-full object-cover" />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-muted">
                          <ImageOff className="h-7 w-7" aria-hidden="true" />
                        </span>
                      )}
                    </Link>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                            <Badge tone={listingStatusTone(listing.status)}>
                              {listingStatusLabel(listing.status)}
                            </Badge>
                            {listing.isFeatured && (
                              <Badge tone="amber">
                                <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                                Featured
                              </Badge>
                            )}
                            {listing.category && <Badge tone="outline">{listing.category.name}</Badge>}
                            <Badge tone="neutral">{conditionLabel(listing.condition)}</Badge>
                          </div>
                          <Link
                            href={`/listings/${listing.id}`}
                            className="line-clamp-2 font-display text-base font-bold text-ink transition hover:text-brand"
                          >
                            {listing.title}
                          </Link>
                        </div>
                        <p className="shrink-0 font-display text-lg font-bold text-ink">
                          {formatPrice(listing.price)}
                        </p>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                        <span>
                          Seller: <span className="font-semibold text-ink/80">{sellerName}</span>
                          {listing.sellerEmail ? ` · ${listing.sellerEmail}` : ""}
                        </span>
                        {listing.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                            {listing.location}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          {formatNumber(listing.views)} views
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          {formatDate(listing.createdAt)}
                        </span>
                        {typeof listing.salesCount === "number" && (
                          <span>{listing.salesCount} sold</span>
                        )}
                      </div>

                      {listing.status === "rejected" && listing.rejectionReason && (
                        <div className="mt-3 rounded-xl border border-danger/15 bg-danger-soft px-3 py-2 text-xs leading-5 text-danger-dark">
                          <span className="font-semibold">Rejection reason:</span> {listing.rejectionReason}
                        </div>
                      )}

                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3.5">
                        <Link
                          href={`/listings/${listing.id}`}
                          className={buttonClasses({ variant: "outline", size: "sm" })}
                        >
                          Preview
                        </Link>
                        {canApprove && (
                          <Button
                            size="sm"
                            onClick={() => handleApprove(listing)}
                            loading={busy?.id === listing.id && busy.action === "approve"}
                            disabled={Boolean(busy) && !(busy?.id === listing.id && busy.action === "approve")}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Approve
                          </Button>
                        )}
                        {canReject && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-danger hover:border-danger/30 hover:bg-danger-soft"
                            onClick={() => {
                              setRejectTarget(listing);
                              setRejectReason("");
                              setRejectError(null);
                            }}
                            disabled={Boolean(busy)}
                          >
                            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            Reject
                          </Button>
                        )}
                        {canFeature && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleFeature(listing)}
                            loading={
                              busy?.id === listing.id &&
                              (busy.action === "feature" || busy.action === "unfeature")
                            }
                            disabled={Boolean(busy) && busy?.id !== listing.id}
                          >
                            <Star
                              className={cn(
                                "h-3.5 w-3.5",
                                listing.isFeatured && "fill-sun text-accent",
                              )}
                              aria-hidden="true"
                            />
                            {listing.isFeatured ? "Unfeature" : "Feature"}
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-danger hover:bg-danger-soft"
                          onClick={() => setRemoveTarget(listing)}
                          disabled={Boolean(busy)}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Remove
                        </Button>
                      </div>
                    </div>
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

      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => {
          if (!busy) setRejectTarget(null);
        }}
        title="Reject listing"
        description={
          rejectTarget
            ? `Tell the seller why "${rejectTarget.title}" was not approved. They can edit and resubmit it.`
            : undefined
        }
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setRejectTarget(null)} disabled={Boolean(busy)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => void handleReject()} loading={Boolean(busy)}>
              Reject listing
            </Button>
          </>
        }
      >
        <Label htmlFor="listing-reject-reason" required hint={`${rejectReason.length}/500`}>
          Reason for rejection
        </Label>
        <Textarea
          id="listing-reject-reason"
          value={rejectReason}
          onChange={(event) => setRejectReason(event.target.value)}
          placeholder="e.g. Photos do not match the item description. Please upload clear photos of the actual item."
          maxLength={500}
          invalid={Boolean(rejectError)}
          data-autofocus
        />
        {rejectError && <p className="mt-1.5 text-xs font-medium text-danger">{rejectError}</p>}
      </Modal>

      <ConfirmDialog
        open={Boolean(removeTarget)}
        onClose={() => {
          if (!busy) setRemoveTarget(null);
        }}
        onConfirm={handleRemove}
        title="Remove this listing?"
        description={
          removeTarget
            ? `"${removeTarget.title}" will be hidden from the marketplace and the seller will be notified. Existing orders keep their snapshot.`
            : undefined
        }
        confirmLabel="Remove listing"
        tone="danger"
        loading={Boolean(removeTarget && busy?.id === removeTarget.id && busy.action === "remove")}
      />
    </div>
  );
}
