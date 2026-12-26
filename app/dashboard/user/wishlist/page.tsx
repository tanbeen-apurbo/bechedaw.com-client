"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, RefreshCw, ShoppingBag } from "lucide-react";
import { useToast } from "@/context/toast-context";
import { useWishlist } from "@/context/wishlist-context";
import { getErrorMessage } from "@/lib/api";
import { Button, buttonClasses } from "@/components/ui/button";
import { EmptyState, InlineAlert } from "@/components/ui/empty-state";
import { ListingCard } from "@/components/ui/listing-card";
import { ListingGridSkeleton } from "@/components/ui/skeleton";

export default function UserWishlistPage() {
  const { items, loading, refresh, toggle } = useWishlist();
  const { success, error: toastError } = useToast();
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  };

  const removeItem = async (id: string) => {
    if (busyId) return;
    setBusyId(id);
    setError(null);
    try {
      const listing = items.find((item) => item.id === id);
      if (!listing) return;
      const result = await toggle(listing);
      if (result === "removed") success("Removed from your wishlist.");
      else success("Item is still in your wishlist.");
    } catch (err) {
      const message = getErrorMessage(err, "Could not update your wishlist.");
      setError(message);
      toastError(message);
    } finally {
      setBusyId(null);
    }
  };

  const unavailable = items.filter((item) => item.purchasable === false);
  const available = items.filter((item) => item.purchasable !== false);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          <span className="font-semibold text-ink">{items.length}</span> saved item{items.length === 1 ? "" : "s"}.
          {unavailable.length > 0 && (
            <> {unavailable.length} {unavailable.length === 1 ? "is" : "are"} no longer available.</>
          )}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void handleRefresh()} loading={refreshing || (loading && items.length === 0)}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>
          <Link href="/listings" className={buttonClasses({ variant: "primary", size: "sm" })}>
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            Browse listings
          </Link>
        </div>
      </div>

      {error && (
        <InlineAlert tone="error">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{error}</span>
            <Button size="sm" variant="outline" onClick={() => setError(null)}>
              Dismiss
            </Button>
          </div>
        </InlineAlert>
      )}

      {loading && items.length === 0 ? (
        <ListingGridSkeleton count={4} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Your wishlist is empty"
          description="Tap the heart on any listing to save it here for later. You can remove items at any time."
          action={
            <Link href="/listings" className={buttonClasses({ variant: "primary" })}>
              Discover listings
            </Link>
          }
        />
      ) : (
        <>
          {available.length > 0 && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {available.map((listing) => (
                <div key={listing.id} className="flex flex-col gap-2">
                  <ListingCard listing={listing} />
                  <button
                    type="button"
                    onClick={() => void removeItem(listing.id)}
                    disabled={busyId === listing.id}
                    className="self-end rounded-full px-3 py-1 text-xs font-semibold text-muted transition hover:bg-danger-soft hover:text-danger-dark disabled:opacity-50"
                  >
                    {busyId === listing.id ? "Removing…" : "Remove from wishlist"}
                  </button>
                </div>
              ))}
            </div>
          )}

          {unavailable.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-base font-bold text-ink">No longer available</h2>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {unavailable.map((listing) => (
                  <div key={listing.id} className="flex flex-col gap-2">
                    <ListingCard listing={listing} showStatus />
                    <button
                      type="button"
                      onClick={() => void removeItem(listing.id)}
                      disabled={busyId === listing.id}
                      className="self-end rounded-full px-3 py-1 text-xs font-semibold text-muted transition hover:bg-danger-soft hover:text-danger-dark disabled:opacity-50"
                    >
                      {busyId === listing.id ? "Removing…" : "Remove from wishlist"}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
