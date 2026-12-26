"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Ban,
  CheckCircle2,
  RefreshCw,
  Search,
  Store,
  UserMinus,
  X,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/context/toast-context";
import { api, buildQuery, getErrorMessage } from "@/lib/api";
import { formatDate, roleTone, sellerStatusLabel, sellerStatusTone } from "@/lib/format";
import type { Pagination as PaginationMeta, SellerStatus, User as UserRecord } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { EmptyState, InlineAlert } from "@/components/ui/empty-state";
import { Input, Label, Select } from "@/components/ui/field";
import { ConfirmDialog } from "@/components/ui/modal";
import { Pagination } from "@/components/ui/pagination";
import { TableSkeleton } from "@/components/ui/skeleton";

const PAGE_SIZE = 8;

type StatusTab = "" | SellerStatus;

const TABS: Array<{ value: StatusTab; label: string }> = [
  { value: "", label: "All sellers" },
  { value: "approved", label: "Approved" },
  { value: "pending", label: "Pending approval" },
  { value: "rejected", label: "Rejected" },
];

type ConfirmState = {
  type: "promote" | "demote" | "ban" | "unban";
  target: UserRecord;
};

export default function AdminSellersPage() {
  const { user: currentUser } = useAuth();
  const { success, error: toastError } = useToast();
  const [tab, setTab] = useState<StatusTab>("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<UserRecord[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState<{ id: string; action: string } | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [roleDrafts, setRoleDrafts] = useState<Record<string, "user" | "admin">>({});

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const { data, meta: pagination } = await api.get<UserRecord[]>(
          `/users${buildQuery({
            role: "seller",
            sellerStatus: tab || undefined,
            search: search || undefined,
            page,
            limit: PAGE_SIZE,
          })}`,
        );
        setItems(Array.isArray(data) ? data : []);
        setMeta(pagination ?? null);
      } catch (err) {
        setError(getErrorMessage(err, "Could not load sellers."));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [page, search, tab],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const changeTab = (next: StatusTab) => {
    setTab(next);
    setPage(1);
  };

  const refreshAfterChange = async () => {
    await load(true);
  };

  const handleConfirm = async () => {
    if (!confirm || busy) return;
    const { type, target } = confirm;
    setBusy({ id: target.id, action: type });
    setActionError(null);
    try {
      let data: UserRecord;
      if (type === "promote") {
        ({ data } = await api.patch<UserRecord>(`/users/${target.id}/promote`));
        success(`${data.businessName || data.name} is now an approved seller.`);
      } else if (type === "demote") {
        ({ data } = await api.patch<UserRecord>(`/users/${target.id}/role`, { role: "user" }));
        success(`${data.name} was demoted to a buyer account.`);
      } else if (type === "ban") {
        ({ data } = await api.patch<UserRecord>(`/users/${target.id}/ban`));
        success(`${data.name} has been banned.`);
      } else {
        ({ data } = await api.patch<UserRecord>(`/users/${target.id}/unban`));
        success(`${data.name} has been restored.`);
      }
      setItems((current) => current.map((item) => (item.id === data.id ? data : item)));
      setConfirm(null);
      await refreshAfterChange();
    } catch (err) {
      const message = getErrorMessage(err, "Could not update this seller.");
      setActionError(message);
      toastError(message);
      setConfirm(null);
    } finally {
      setBusy(null);
    }
  };

  const handleRoleMove = async (target: UserRecord, newRole: "user" | "admin") => {
    if (busy) return;
    setBusy({ id: target.id, action: `role-${newRole}` });
    setActionError(null);
    try {
      const { data } = await api.patch<UserRecord>(`/users/${target.id}/role`, { role: newRole });
      success(
        newRole === "admin"
          ? `${data.name} is now an administrator.`
          : `${data.name} was moved to a buyer account.`,
      );
      setItems((current) => current.map((item) => (item.id === data.id ? data : item)));
      await refreshAfterChange();
    } catch (err) {
      const message = getErrorMessage(err, "Could not change this user's role.");
      setActionError(message);
      toastError(message);
    } finally {
      setBusy(null);
    }
  };

  const hasFilters = Boolean(tab || search);

  const confirmCopy = (() => {
    if (!confirm) return { title: "", description: "", confirmLabel: "", tone: "default" as const };
    const name = confirm.target.businessName || confirm.target.name;
    if (confirm.type === "promote") {
      return {
        title: `Approve ${name}?`,
        description:
          "This account becomes an approved seller immediately and can create listings without a seller application.",
        confirmLabel: "Approve seller",
        tone: "default" as const,
      };
    }
    if (confirm.type === "demote") {
      return {
        title: `Demote ${name} to a buyer?`,
        description:
          "The account loses seller tools and its seller status. Existing listings remain, but the seller can no longer manage them. This cannot be undone from this screen except by approving them again.",
        confirmLabel: "Demote to buyer",
        tone: "danger" as const,
      };
    }
    if (confirm.type === "ban") {
      return {
        title: `Ban ${name}?`,
        description:
          "Banned sellers cannot sign in, their listings are hidden from the marketplace, and seller APIs are blocked. You can restore the account at any time.",
        confirmLabel: "Ban seller",
        tone: "danger" as const,
      };
    }
    return {
      title: `Restore ${name}?`,
      description: "This seller account will be able to sign in and use Bechedaw.com again.",
      confirmLabel: "Restore account",
      tone: "default" as const,
    };
  })();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="no-scrollbar flex max-w-full gap-1.5 overflow-x-auto rounded-full border border-line bg-paper p-1 shadow-soft">
          {TABS.map((item) => (
            <button
              key={item.value || "all"}
              type="button"
              onClick={() => changeTab(item.value)}
              aria-pressed={tab === item.value}
              className={cn(
                "whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                tab === item.value
                  ? "bg-brand text-white shadow-soft"
                  : "text-muted hover:bg-cream hover:text-ink",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <Button variant="outline" size="sm" onClick={() => void load()} loading={loading}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Refresh
        </Button>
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
            placeholder="Search sellers by name or email…"
            aria-label="Search sellers"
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
        <Button type="submit" size="sm" variant="secondary">
          Search
        </Button>
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              changeTab("");
              setSearchInput("");
              setSearch("");
            }}
            className="text-xs font-semibold text-brand hover:underline"
          >
            Clear filters
          </button>
        )}
      </form>

      <InlineAlert tone="info">
        Seller applications waiting for a decision are reviewed in the{" "}
        <Link href="/dashboard/admin/seller-applications" className="font-semibold underline">
          Seller Applications
        </Link>{" "}
        queue. Pending accounts listed here can also be approved directly.
      </InlineAlert>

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
          icon={Store}
          title={hasFilters ? "No sellers match these filters" : "No sellers yet"}
          description={
            hasFilters
              ? "Try a different seller status or clear the search."
              : "Approved sellers will appear here once applications are reviewed."
          }
          action={
            hasFilters ? (
              <Button
                variant="outline"
                onClick={() => {
                  changeTab("");
                  setSearchInput("");
                  setSearch("");
                  setPage(1);
                }}
              >
                Clear filters
              </Button>
            ) : (
              <Link href="/dashboard/admin/seller-applications" className={buttonClasses({ variant: "primary" })}>
                Review applications
              </Link>
            )
          }
        />
      ) : (
        <>
          <p className="text-xs font-medium text-muted" role="status">
            Showing {items.length} of {meta?.total ?? items.length} seller
            {(meta?.total ?? items.length) === 1 ? "" : "s"}
          </p>
          <div className="space-y-3">
            {items.map((seller) => {
              const isSelf = currentUser?.id === seller.id;
              const isBusy = busy?.id === seller.id;
              const canApprove = seller.sellerStatus !== "approved";
              const moveDraft = roleDrafts[seller.id] ?? "user";
              return (
                <article key={seller.id} className="rounded-3xl border border-line bg-paper p-4 shadow-soft sm:p-5">
                  <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <Avatar src={seller.profileImage} name={seller.businessName || seller.name} size="md" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate font-display text-base font-bold text-ink">
                            {seller.businessName || seller.name}
                          </h3>
                          <Badge tone={sellerStatusTone(seller.sellerStatus)}>
                            {sellerStatusLabel(seller.sellerStatus)}
                          </Badge>
                          <Badge tone={roleTone(seller.role)}>Seller account</Badge>
                          {seller.isBanned && <Badge tone="red">Banned</Badge>}
                          {isSelf && <Badge tone="outline">You</Badge>}
                        </div>
                        <p className="mt-0.5 truncate text-sm text-muted">
                          {seller.name} · {seller.email}
                        </p>
                        {seller.businessDescription && (
                          <p className="mt-1.5 line-clamp-2 max-w-2xl text-xs leading-5 text-muted">
                            {seller.businessDescription}
                          </p>
                        )}
                        <p className="mt-1.5 text-[11px] text-muted">
                          Joined {formatDate(seller.createdAt)}
                          {seller.phone ? ` · ${seller.phone}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 xl:justify-end">
                      {canApprove && !seller.isBanned && (
                        <Button
                          size="sm"
                          onClick={() => setConfirm({ type: "promote", target: seller })}
                          disabled={Boolean(busy)}
                          loading={isBusy && busy?.action === "promote"}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Approve seller
                        </Button>
                      )}
                      {!isSelf && seller.sellerStatus === "approved" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-danger hover:border-danger/30 hover:bg-danger-soft"
                          onClick={() => setConfirm({ type: "demote", target: seller })}
                          disabled={Boolean(busy)}
                        >
                          <UserMinus className="h-3.5 w-3.5" aria-hidden="true" />
                          Demote to buyer
                        </Button>
                      )}
                      {!isSelf &&
                        (seller.isBanned ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setConfirm({ type: "unban", target: seller })}
                            disabled={Boolean(busy)}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Unban
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-danger hover:bg-danger-soft"
                            onClick={() => setConfirm({ type: "ban", target: seller })}
                            disabled={Boolean(busy)}
                          >
                            <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                            Ban
                          </Button>
                        ))}
                    </div>
                  </div>

                  {!isSelf && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                      <Label htmlFor={`move-role-${seller.id}`} className="mb-0 shrink-0 text-xs text-muted">
                        Move account to
                      </Label>
                      <Select
                        id={`move-role-${seller.id}`}
                        value={moveDraft}
                        onChange={(event) =>
                          setRoleDrafts((current) => ({
                            ...current,
                            [seller.id]: event.target.value as "user" | "admin",
                          }))
                        }
                        disabled={Boolean(busy) || seller.isBanned}
                        wrapperClassName="w-40"
                        className="h-9 text-xs"
                      >
                        <option value="user">Buyer</option>
                        <option value="admin">Admin</option>
                      </Select>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void handleRoleMove(seller, moveDraft)}
                        loading={isBusy && busy?.action === `role-${moveDraft}`}
                        disabled={Boolean(busy) || seller.isBanned}
                      >
                        Change role
                      </Button>
                      <span className="text-[11px] text-muted">
                        {moveDraft === "user"
                          ? "Removes seller access and seller status."
                          : "Grants full administrator access."}
                      </span>
                    </div>
                  )}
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
        open={Boolean(confirm)}
        onClose={() => {
          if (!busy) setConfirm(null);
        }}
        onConfirm={handleConfirm}
        title={confirmCopy.title}
        description={confirmCopy.description}
        confirmLabel={confirmCopy.confirmLabel}
        tone={confirmCopy.tone}
        loading={Boolean(confirm && busy?.id === confirm.target.id && busy.action === confirm.type)}
      />
    </div>
  );
}
