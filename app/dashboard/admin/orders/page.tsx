"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { RefreshCw, RotateCcw, Search, ShoppingBag, X } from "lucide-react";
import { useToast } from "@/context/toast-context";
import { api, buildQuery, getErrorMessage } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import type {
  Order,
  OrderPaymentStatus,
  OrderStatus,
  Pagination as PaginationMeta,
} from "@/lib/types";
import { Button } from "@/components/ui/button";
import { EmptyState, InlineAlert } from "@/components/ui/empty-state";
import { Input, Label, Select, Textarea } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { Pagination } from "@/components/ui/pagination";
import { TableSkeleton } from "@/components/ui/skeleton";
import { OrderCard } from "@/components/dashboard/order-card";

const STATUS_OPTIONS: Array<{ value: "" | OrderStatus; label: string }> = [
  { value: "", label: "All statuses" },
  { value: "pending", label: "Pending payment" },
  { value: "confirmed", label: "Confirmed" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
  { value: "refunded", label: "Refunded" },
];

const PAYMENT_OPTIONS: Array<{ value: "" | OrderPaymentStatus; label: string }> = [
  { value: "", label: "All payments" },
  { value: "paid", label: "Paid" },
  { value: "unpaid", label: "Unpaid" },
  { value: "failed", label: "Failed" },
  { value: "refunded", label: "Refunded" },
];

const PAGE_SIZE = 8;

export default function AdminOrdersPage() {
  const { success, error: toastError } = useToast();
  const [status, setStatus] = useState<"" | OrderStatus>("");
  const [paymentStatus, setPaymentStatus] = useState<"" | OrderPaymentStatus>("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [orders, setOrders] = useState<Order[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [refundTarget, setRefundTarget] = useState<Order | null>(null);
  const [refundReason, setRefundReason] = useState("");
  const [refundError, setRefundError] = useState<string | null>(null);
  const [refunding, setRefunding] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, meta: pagination } = await api.get<Order[]>(
        `/orders/admin/all${buildQuery({
          status: status || undefined,
          paymentStatus: paymentStatus || undefined,
          search: search || undefined,
          dateFrom: dateFrom || undefined,
          dateTo: dateTo || undefined,
          page,
          limit: PAGE_SIZE,
        })}`,
      );
      setOrders(Array.isArray(data) ? data : []);
      setMeta(pagination ?? null);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load orders."));
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo, page, paymentStatus, search, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const hasFilters = Boolean(status || paymentStatus || search || dateFrom || dateTo);

  const clearFilters = () => {
    setStatus("");
    setPaymentStatus("");
    setSearch("");
    setSearchInput("");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  };

  const openRefund = (order: Order) => {
    setRefundTarget(order);
    setRefundReason("");
    setRefundError(null);
  };

  const handleRefund = async () => {
    if (!refundTarget) return;
    if (refundReason.trim().length < 3) {
      setRefundError("Please provide a short reason for this refund.");
      return;
    }
    setRefundError(null);
    setRefunding(true);
    setActionError(null);
    try {
      const { data } = await api.patch<Order>(`/orders/${refundTarget.id}/refund`, {
        reason: refundReason.trim(),
      });
      setOrders((current) =>
        current.map((item) =>
          item.id === refundTarget.id ? { ...item, ...data, buyer: data.buyer ?? item.buyer } : item,
        ),
      );
      success(`Refund issued for order ${refundTarget.orderNumber}.`);
      setRefundTarget(null);
    } catch (err) {
      const message = getErrorMessage(err, "Could not issue this refund.");
      setRefundError(message);
      toastError(message);
    } finally {
      setRefunding(false);
    }
  };

  const paidOnPage = orders.reduce(
    (sum, order) => sum + (order.paymentStatus === "paid" ? order.amount : 0),
    0,
  );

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
              placeholder="Order number, buyer or seller…"
              aria-label="Search orders"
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
            aria-label="Filter by order status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as "" | OrderStatus);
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
            aria-label="Filter by payment status"
            value={paymentStatus}
            onChange={(event) => {
              setPaymentStatus(event.target.value as "" | OrderPaymentStatus);
              setPage(1);
            }}
            wrapperClassName="xl:col-span-2"
          >
            {PAYMENT_OPTIONS.map((option) => (
              <option key={option.value || "all"} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <div>
            <Input
              type="date"
              value={dateFrom}
              onChange={(event) => {
                setDateFrom(event.target.value);
                setPage(1);
              }}
              aria-label="From date"
              max={dateTo || undefined}
            />
          </div>
          <div>
            <Input
              type="date"
              value={dateTo}
              onChange={(event) => {
                setDateTo(event.target.value);
                setPage(1);
              }}
              aria-label="To date"
              min={dateFrom || undefined}
            />
          </div>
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
              aria-label="Refresh orders"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </form>
        {hasFilters && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3 text-xs text-muted">
            <span>Filters are active.</span>
            <button
              type="button"
              onClick={clearFilters}
              className="font-semibold text-brand hover:underline"
            >
              Clear all filters
            </button>
          </div>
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
      ) : orders.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title={hasFilters ? "No orders match these filters" : "No orders yet"}
          description={
            hasFilters
              ? "Try widening the date range or clearing status filters."
              : "Orders will appear here when buyers start checking out."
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
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-muted" role="status">
            <span>
              Showing {orders.length} of {meta?.total ?? orders.length} order
              {(meta?.total ?? orders.length) === 1 ? "" : "s"}
            </span>
            <span>
              Paid on this page: <span className="font-semibold text-ink">{formatPrice(paidOnPage)}</span>
            </span>
          </div>
          <div className="space-y-3">
            {orders.map((order) => {
              const canRefund =
                order.paymentStatus === "paid" &&
                ["confirmed", "shipped", "delivered"].includes(order.status);
              return (
                <OrderCard
                  key={order.id}
                  order={order}
                  viewer="admin"
                  actions={
                    canRefund ? (
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => openRefund(order)}
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        Refund
                      </Button>
                    ) : undefined
                  }
                />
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
        open={Boolean(refundTarget)}
        onClose={() => {
          if (!refunding) setRefundTarget(null);
        }}
        title="Issue a refund"
        description={
          refundTarget
            ? `Refund ${formatPrice(refundTarget.amount)} for order ${refundTarget.orderNumber} through Stripe. The listing will be relisted if it was sold.`
            : undefined
        }
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setRefundTarget(null)} disabled={refunding}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => void handleRefund()} loading={refunding}>
              Refund {refundTarget ? formatPrice(refundTarget.amount) : ""}
            </Button>
          </>
        }
      >
        <Label htmlFor="admin-refund-reason" required>
          Reason for refund
        </Label>
        <Textarea
          id="admin-refund-reason"
          value={refundReason}
          onChange={(event) => setRefundReason(event.target.value)}
          placeholder="e.g. Buyer reported the item was not as described"
          maxLength={400}
          data-autofocus
        />
        {refundError && (
          <div className="mt-3">
            <InlineAlert tone="error">{refundError}</InlineAlert>
          </div>
        )}
      </Modal>
    </div>
  );
}
