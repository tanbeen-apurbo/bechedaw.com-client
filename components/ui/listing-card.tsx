"use client";

import { useEffect, useState, type MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, Heart, ImageOff, MapPin, Sun } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/context/toast-context";
import { useWishlist } from "@/context/wishlist-context";
import { getErrorMessage } from "@/lib/api";
import {
  conditionLabel,
  formatCompact,
  formatPrice,
  listingStatusLabel,
  resolveImageUrl,
} from "@/lib/format";
import type { Listing } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Badge } from "./badge";

interface ListingCardProps {
  listing: Listing;
  /** Show moderation status (pending / rejected) – used in seller and admin views. */
  showStatus?: boolean;
  className?: string;
}

export function ListingCard({ listing, showStatus = false, className }: ListingCardProps) {
  const router = useRouter();
  const { user } = useAuth();
  const { isWishlisted, toggle } = useWishlist();
  const { success, error, info } = useToast();
  const [busy, setBusy] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const image = imgFailed ? null : resolveImageUrl(listing.images?.[0]);
  const saved = isWishlisted(listing.id);
  const isLive = listing.status === "active" || listing.status === "approved";

  useEffect(() => {
    setImgFailed(false);
  }, [listing.id]);

  const handleWishlist = async (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!user) {
      info("Log in to save items to your wishlist.");
      router.push(`/login?next=${encodeURIComponent(`/listings/${listing.id}`)}`);
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const result = await toggle(listing);
      success(result === "added" ? "Saved to your wishlist." : "Removed from your wishlist.");
    } catch (err) {
      error(getErrorMessage(err, "Could not update your wishlist."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-paper shadow-soft transition duration-300 hover:-translate-y-1 hover:border-brand/25 hover:shadow-card",
        className,
      )}
    >
      <Link href={`/listings/${listing.id}`} className="flex h-full flex-col focus-visible:outline-none">
        <div className="relative aspect-[4/3] overflow-hidden bg-brand-soft">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={image}
              alt={listing.title}
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-soft to-cream text-brand/60">
              <ImageOff className="h-8 w-8" aria-hidden="true" />
            </div>
          )}
          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5 pr-12">
            {listing.isFeatured && isLive && (
              <Badge tone="amber" className="shadow-soft">
                <Sun className="h-3 w-3" aria-hidden="true" /> Featured
              </Badge>
            )}
            {showStatus && !isLive && (
              <Badge
                tone={listing.status === "pending" ? "amber" : listing.status === "sold" ? "ink" : "red"}
                className="shadow-soft"
              >
                {listingStatusLabel(listing.status)}
              </Badge>
            )}
            {!showStatus && listing.status === "sold" && (
              <Badge tone="ink" className="shadow-soft">
                Sold
              </Badge>
            )}
          </div>
        </div>
        <div className="flex flex-1 flex-col p-4">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
            <span className="truncate text-brand">{listing.category?.name ?? "Marketplace"}</span>
            <span className="ml-auto inline-flex shrink-0 items-center gap-1 font-medium normal-case tracking-normal">
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              {formatCompact(listing.views)}
            </span>
          </div>
          <h3 className="mt-2 line-clamp-2 font-display text-[15px] font-bold leading-snug text-ink transition group-hover:text-brand">
            {listing.title}
          </h3>
          <p className="mt-1.5 text-lg font-extrabold tracking-tight text-brand-dark">
            {formatPrice(listing.price)}
          </p>
          <div className="mt-auto flex items-center justify-between gap-2 pt-3 text-xs text-muted">
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{listing.location}</span>
            </span>
            <Badge tone="neutral" className="shrink-0">
              {conditionLabel(listing.condition)}
            </Badge>
          </div>
        </div>
      </Link>
      <button
        type="button"
        onClick={(event) => void handleWishlist(event)}
        aria-label={saved ? `Remove ${listing.title} from wishlist` : `Save ${listing.title} to wishlist`}
        aria-pressed={saved}
        disabled={busy}
        className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/70 bg-white/95 text-ink shadow-soft transition hover:scale-105 hover:text-danger disabled:opacity-60"
      >
        <Heart className={cn("h-4 w-4", saved && "fill-danger text-danger")} aria-hidden="true" />
      </button>
    </article>
  );
}
