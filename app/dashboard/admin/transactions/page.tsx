"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowUpRight, CreditCard, RefreshCw, Search, X } from "lucide-react";
import { api, buildQuery, getErrorMessage } from "@/lib/api";
import {
  formatDateTime,
  formatPrice,
  paymentStatusLabel,
  paymentStatusTone,
} from "@/lib/format";
import type {
  AdminTransaction,
  Pagination as PaginationMeta,
  PaymentRecordStatus,
} from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, InlineAlert } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/field";
import { Pagination } from "@/components/ui/pagination";
import { TableSkeleton } from "@/components/ui/skeleton";

const PAGE_SIZE = 10;

const STATUS_OPTIONS: Array<{ value: "" | PaymentRecordStatus; label: string }> = [
  { value: "", label: "All statuses" },
  { value: "paid", label: "Paid" },
  { value: "pending", label: "Pending" },
  { value: "failed", label: "Failed" },
  { value: "refunded", label: "Refunded" },
];

function shortId(value: string | null | undefined): string {
  if (!value) return "—";
  if (value.length <= 18) return value;
  return `${value.slice(0, 10)}…${value.slice(-6)}`;
}

export default function AdminTransactionsPage() {
  const [status, setStatus] = useState<"" | PaymentRecordStatus>("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<AdminTransaction[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, meta: pagination } = await api.get<AdminTransaction[]>(
        `/payments/admin/all${buildQuery({
          status: status || undefined,
          search: search || undefined,
          page,
          limit: PAGE_SIZE,
        })}`,
      );
      setItems(Array.isArray(data) ? data : []);
      setMeta(pagination ?? null);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load transactions."));
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const hasFilters = Boolean(status || search);
  const paidTotal = items
    .filter((item) => item.status === "paid")
    .reduce((sum, item) => sum + item.amount, 0);
  const refundedTotal = items
    .filter((item) => item.status === "refunded")
    .reduce((sum, item) => sum + item.amount, 0);

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-line bg-paper p-4 shadow-soft sm:p-5">
        <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-2" role="search">
          <div className="relative min-w-0 flex-1 sm:max-w-sm">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Transaction, order, session or intent ID…"
              aria-label="Search transactions"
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
            aria-label="Filter by payment status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as "" | PaymentRecordStatus);
              setPage(1);
            }}
            wrapperClassName="w-full sm:w-40"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value || "all"} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <Button type="submit" size="sm" variant="secondary">
            Search
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => void load()} loading={loading}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setStatus("");
                setSearch("");
                setSearchInput("");
                setPage(1);
              }}
              className="text-xs font-semibold text-brand hover:underline"
            >
              Clear filters
            </button>
          )}
        </form>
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
        <TableSkeleton rows={5} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title={hasFilters ? "No transactions match these filters" : "No transactions yet"}
          description={
            hasFilters
              ? "Try a different status or clear the search."
              : "Payment records appear here as soon as buyers start Stripe Checkout."
          }
          action={
            hasFilters ? (
              <Button
                variant="outline"
                onClick={() => {
                  setStatus("");
                  setSearch("");
                  setSearchInput("");
                  setPage(1);
                }}
              >
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-medium text-muted" role="status">
            <span>
              Showing {items.length} of {meta?.total ?? items.length} transaction
              {(meta?.total ?? items.length) === 1 ? "" : "s"}
            </span>
            <span className="flex flex-wrap gap-x-4 gap-y-1">
              <span>
                Paid on this page: <span className="font-semibold text-ink">{formatPrice(paidTotal)}</span>
              </span>
              <span>
                Refunded on this page:{" "}
                <span className="font-semibold text-ink">{formatPrice(refundedTotal)}</span>
              </span>
            </span>
          </div>

          <div className="overflow-hidden rounded-3xl border border-line bg-paper shadow-soft">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] text-left text-sm">
                <caption className="sr-only">Payment transactions</caption>
                <thead className="border-b border-line bg-cream/60 text-[11px] font-bold uppercase tracking-wide text-muted">
                  <tr>
                    <th scope="col" className="px-4 py-3">Transaction</th>
                    <th scope="col" className="px-4 py-3">Order & item</th>
                    <th scope="col" className="px-4 py-3">Buyer / Seller</th>
                    <th scope="col" className="px-4 py-3 text-right">Amount</th>
                    <th scope="col" className="px-4 py-3">Status</th>
                    <th scope="col" className="px-4 py-3">Dates</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {items.map((item) => (
                    <tr key={item.id} className="align-top transition hover:bg-cream/40">
                      <td className="px-4 py-3.5">
                        <p className="font-mono text-xs font-semibold text-ink" title={item.transactionId}>
                          {item.transactionId}
                        </p>
                        <p className="mt-1 font-mono text-[11px] text-muted" title={item.stripeSessionId ?? undefined}>
                          Session: {shortId(item.stripeSessionId)}
                        </p>
                        <p className="font-mono text-[11px] text-muted" title={item.stripePaymentIntentId ?? undefined}>
                          Intent: {shortId(item.stripePaymentIntentId)}
                        </p>
                        <p className="mt-1 text-[11px] capitalize text-muted">{item.method}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <Link
                          href={`/dashboard/orders/${item.orderId}`}
                          className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-brand hover:underline"
                        >
                          {item.orderNumber || "View order"}
                          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                        </Link>
                        <p className="mt-1 line-clamp-2 max-w-[220px] text-xs text-ink/80">
                          {item.listingTitle || "Listing unavailable"}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-xs font-semibold text-ink">{item.buyer?.name ?? "—"}</p>
                        <p className="text-[11px] text-muted">{item.buyer?.email ?? ""}</p>
                        <p className="mt-1.5 text-xs font-semibold text-ink">{item.seller?.name ?? "—"}</p>
                        <p className="text-[11px] text-muted">{item.seller?.email ?? ""}</p>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <p className="font-display text-sm font-bold text-ink">{formatPrice(item.amount)}</p>
                        <p className="text-[11px] text-muted">{item.currency}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tone={paymentStatusTone(item.status)}>
                          {paymentStatusLabel(item.status)}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-[11px] leading-5 text-muted">
                        <p>
                          <span className="font-semibold text-ink/70">Created:</span>{" "}
                          {formatDateTime(item.createdAt)}
                        </p>
                        {item.paidAt && (
                          <p>
                            <span className="font-semibold text-ink/70">Paid:</span>{" "}
                            {formatDateTime(item.paidAt)}
                          </p>
                        )}
                        {item.refundedAt && (
                          <p>
                            <span className="font-semibold text-ink/70">Refunded:</span>{" "}
                            {formatDateTime(item.refundedAt)}
                          </p>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <Pagination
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
