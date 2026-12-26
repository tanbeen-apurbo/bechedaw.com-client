"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { api } from "@/lib/api";
import type { Listing, WishlistResponse } from "@/lib/types";
import { useAuth } from "./auth-context";

interface WishlistContextValue {
  items: Listing[];
  ids: string[];
  count: number;
  loading: boolean;
  isWishlisted: (listingId: string) => boolean;
  toggle: (listing: Pick<Listing, "id">) => Promise<"added" | "removed">;
  refresh: () => Promise<void>;
  removeLocal: (listingId: string) => void;
}

const WishlistContext = createContext<WishlistContextValue | undefined>(undefined);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [items, setItems] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!userId) {
      setItems([]);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.get<WishlistResponse>("/wishlist");
      setItems(Array.isArray(data?.items) ? data.items : []);
    } catch {
      // Keep whatever we had locally; wishlist errors should never break browsing.
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) {
      setItems([]);
      return;
    }
    void refresh();
  }, [userId, refresh]);

  const ids = useMemo(() => items.map((item) => item.id), [items]);

  const isWishlisted = useCallback((listingId: string) => ids.includes(listingId), [ids]);

  const toggle = useCallback(
    async (listing: Pick<Listing, "id">): Promise<"added" | "removed"> => {
      if (ids.includes(listing.id)) {
        await api.delete(`/wishlist/${listing.id}`);
        setItems((current) => current.filter((item) => item.id !== listing.id));
        return "removed";
      }
      await api.post(`/wishlist/${listing.id}`);
      setItems((current) =>
        current.some((item) => item.id === listing.id)
          ? current
          : [...current, { ...(listing as Listing), purchasable: (listing as Listing).purchasable ?? true }],
      );
      return "added";
    },
    [ids],
  );

  const removeLocal = useCallback((listingId: string) => {
    setItems((current) => current.filter((item) => item.id !== listingId));
  }, []);

  const value = useMemo<WishlistContextValue>(
    () => ({
      items,
      ids,
      count: ids.length,
      loading,
      isWishlisted,
      toggle,
      refresh,
      removeLocal,
    }),
    [items, ids, loading, isWishlisted, toggle, refresh, removeLocal],
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist(): WishlistContextValue {
  const context = useContext(WishlistContext);
  if (!context) throw new Error("useWishlist must be used inside WishlistProvider.");
  return context;
}
