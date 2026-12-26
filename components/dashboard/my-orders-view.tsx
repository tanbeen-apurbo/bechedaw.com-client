"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Package, RefreshCw, ShoppingBag } from "lucide-react";
import { api, buildQuery, getErrorMessage } from "@/lib/api";
import type { Order, OrderStatus } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { EmptyState, InlineAlert } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { TableSkeleton } from "@/components/ui/skeleton";
import { OrderCard } from "./order-card";

const TABS: Array<{ value: "" | OrderStatus; label: string }> = [
  { value: "", label: "All orders" },
  { value: "pending", label: "Pending payment" },
  { value: "confirmed", label: "Confirmed" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
  { value: "refunded", label: "Refunded" },
];

export function MyOrdersView({ detailBase = "/dashboard/user/orders" }: { detailBase?: string }) {
  const [status, setStatus] = useState<"" | OrderStatus>("");
  const [page, setPage] = useState(1);
  const [orders, setOrders] = useState<Order[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, meta } = await api.get<Order[]>(
        `/orders/my${buildQuery({ status: status || undefined, page, limit: 8 })}`,
      );
      setOrders(Array.isArray(data) ? data : []);
      setTotalPages(meta?.totalPages ?? 1);
      setTotal(meta?.total ?? 0);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load your orders."));
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const changeTab = (next: "" | OrderStatus) => {
    setStatus(next);
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="no-scrollbar flex max-w-full gap-1.5 overflow-x-auto rounded-full border border-line bg-paper p-1 shadow-soft">
          {TABS.map((tab) => (
            <button
              key={tab.value || "all"}
              type="button"
              onClick={() => changeTab(tab.value)}
              aria-pressed={status === tab.value}
              className={cn(
                "whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                status === tab.value
                  ? "bg-brand text-white shadow-soft"
                  : "text-muted hover:bg-cream hover:text-ink",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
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
      ) : orders.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title={status ? "No orders with this status" : "You have not placed any orders yet"}
          description={
            status
              ? "Try a different status filter to see more of your orders."
              : "When you buy an item through Stripe Checkout, your order will appear here with live status updates."
          }
          action={
            status ? (
              <Button variant="outline" onClick={() => changeTab("")}>
                View all orders
              </Button>
            ) : (
              <Link href="/listings">
                <Button>
                  <Package className="h-4 w-4" aria-hidden="true" />
                  Browse listings
                </Button>
              </Link>
            )
          }
        />
      ) : (
        <>
          <p className="text-xs font-medium text-muted" role="status">
            Showing {orders.length} of {total} order{total === 1 ? "" : "s"}
          </p>
          <div className="space-y-3">
            {orders.map((order) => (
              <OrderCard key={order.id} order={order} viewer="buyer" href={`${detailBase}/${order.id}`} />
            ))}
          </div>
          <Pagination page={page} totalPages={totalPages} onChange={setPage} className="pt-2" />
        </>
      )}
    </div>
  );
}
