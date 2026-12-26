"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { RefreshCw, Search, ShoppingBag, Truck, X } from "lucide-react";
import { useToast } from "@/context/toast-context";
import { api, buildQuery, getErrorMessage } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import type { Order, OrderPaymentStatus, OrderStatus, Pagination } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button, buttonClasses } from "@/components/ui/button";
import { EmptyState, InlineAlert } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/field";
import { Pagination as PaginationNav } from "@/components/ui/pagination";
import { TableSkeleton } from "@/components/ui/skeleton";
import { OrderCard } from "@/components/dashboard/order-card";

type StatusTab = "" | Extract<OrderStatus, "confirmed" | "shipped" | "delivered" | "refunded">;

const STATUS_TABS: Array<{ value: StatusTab; label: string }> = [
  { value: "", label: "All sales" },
  { value: "confirmed", label: "To ship" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "refunded", label: "Refunded" },
];

const PAGE_SIZE = 8;

export default function SellerSalesPage() {
  const { success, error: toastError } = useToast();
  const [status, setStatus] = useState<StatusTab>("");
  const [paymentStatus, setPaymentStatus] = useState<"" | OrderPaymentStatus>("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [orders, setOrders] = useState<Order[]>([]);
  const [meta, setMeta] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [shippingId, setShippingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, meta: pagination } = await api.get<Order[]>(
        `/orders/sales${buildQuery({
          status: status || undefined,
          paymentStatus: paymentStatus || undefined,
          search: search || undefined,
          page,
          limit: PAGE_SIZE,
        })}`,
      );
      setOrders(Array.isArray(data) ? data : []);
      setMeta(pagination ?? null);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load your sales."));
    } finally {
      setLoading(false);
    }
  }, [page, paymentStatus, search, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const clearSearch = () => {
    setSearchInput("");
    setSearch("");
    setPage(1);
  };

  const changeStatus = (next: StatusTab) => {
    setStatus(next);
    setPage(1);
  };

  const handleShip = async (order: Order) => {
    if (shippingId) return;
    setShippingId(order.id);
    setActionError(null);
    try {
      const { data } = await api.patch<Order>(`/orders/${order.id}/ship`);
      setOrders((current) =>
        current.map((item) => (item.id === order.id ? { ...item, ...data } : item)),
      );
      success(`Order ${order.orderNumber} marked as shipped. The buyer has been notified.`);
    } catch (err) {
      const message = getErrorMessage(err, "Could not mark this order as shipped.");
      setActionError(message);
      toastError(message);
    } finally {
      setShippingId(null);
    }
  };

  const pageTotal = orders.reduce((sum, order) => sum + (order.paymentStatus === "paid" ? order.amount : 0), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar flex max-w-full gap-1.5 overflow-x-auto rounded-full border border-line bg-paper p-1 shadow-soft">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value || "all"}
              type="button"
              onClick={() => changeStatus(tab.value)}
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
        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="Filter by payment status"
            value={paymentStatus}
            onChange={(event) => {
              setPaymentStatus(event.target.value as "" | OrderPaymentStatus);
              setPage(1);
            }}
            wrapperClassName="w-full sm:w-40"
          >
            <option value="">All payments</option>
            <option value="paid">Paid</option>
            <option value="refunded">Refunded</option>
          </Select>
          <Button variant="outline" size="sm" onClick={() => void load()} loading={loading}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>
        </div>
      </div>

      <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-2" role="search">
        <div className="relative min-w-0 flex-1 sm:max-w-sm">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <Input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search order number or item…"
            aria-label="Search sales"
            className="pl-10 pr-9"
          />
          {searchInput && (
            <button
              type="button"
              onClick={clearSearch}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted transition hover:bg-cream hover:text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
        <Button type="submit" size="sm" variant="secondary">
          Search
        </Button>
      </form>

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
      ) : orders.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title={
            status || paymentStatus || search
              ? "No sales match these filters"
              : "You have not made any sales yet"
          }
          description={
            status || paymentStatus || search
              ? "Try clearing the search or choosing a different status filter."
              : "Paid orders appear here once a buyer completes Stripe Checkout. You can then mark them as shipped."
          }
          action={
            status || paymentStatus || search ? (
              <Button
                variant="outline"
                onClick={() => {
                  changeStatus("");
                  setPaymentStatus("");
                  clearSearch();
                }}
              >
                Clear filters
              </Button>
            ) : (
              <Link href="/dashboard/seller/listings/create" className={buttonClasses({ variant: "primary" })}>
                Add a listing
              </Link>
            )
          }
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-muted" role="status">
            <span>
              Showing {orders.length} of {meta?.total ?? orders.length} sale
              {(meta?.total ?? orders.length) === 1 ? "" : "s"}
              {search ? ` for “${search}”` : ""}
            </span>
            {orders.length > 0 && (
              <span>
                Paid on this page: <span className="font-semibold text-ink">{formatPrice(pageTotal)}</span>
              </span>
            )}
          </div>

          <div className="space-y-3">
            {orders.map((order) => {
              const canShip = order.status === "confirmed" && order.paymentStatus === "paid";
              return (
                <OrderCard
                  key={order.id}
                  order={order}
                  viewer="seller"
                  actions={
                    canShip ? (
                      <Button
                        size="sm"
                        onClick={() => void handleShip(order)}
                        loading={shippingId === order.id}
                        disabled={Boolean(shippingId) && shippingId !== order.id}
                      >
                        <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                        Mark shipped
                      </Button>
                    ) : undefined
                  }
                />
              );
            })}
          </div>

          <PaginationNav
            page={meta?.page ?? page}
            totalPages={meta?.totalPages ?? 1}
            onChange={setPage}
            className="pt-2"
          />
        </>
      )}
    </div>
  );
}
