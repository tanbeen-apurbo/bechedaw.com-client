"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Ban,
  CheckCircle2,
  Eye,
  RefreshCw,
  Search,
  ShieldCheck,
  Store,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/context/toast-context";
import { api, buildQuery, getErrorMessage } from "@/lib/api";
import {
  formatDate,
  formatDateTime,
  formatNumber,
  formatPrice,
  listingStatusLabel,
  listingStatusTone,
  resolveImageUrl,
  roleLabel,
  roleTone,
  sellerStatusLabel,
  sellerStatusTone,
} from "@/lib/format";
import type {
  AdminUserDetails,
  Pagination as PaginationMeta,
  User as UserRecord,
  UserRole,
} from "@/lib/types";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, InlineAlert } from "@/components/ui/empty-state";
import { Input, Label, Select } from "@/components/ui/field";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { Pagination } from "@/components/ui/pagination";
import { Skeleton, TableSkeleton } from "@/components/ui/skeleton";

const PAGE_SIZE = 10;

type ConfirmState = {
  type: "ban" | "unban" | "promote";
  target: UserRecord;
};

const ROLE_OPTIONS: Array<{ value: UserRole; label: string }> = [
  { value: "user", label: "Buyer" },
  { value: "seller", label: "Seller (approved)" },
  { value: "admin", label: "Admin" },
];

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const { success, error: toastError } = useToast();
  const [role, setRole] = useState<"" | UserRole>("");
  const [sellerStatus, setSellerStatus] = useState("");
  const [bannedOnly, setBannedOnly] = useState(false);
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

  const [detailsTargetId, setDetailsTargetId] = useState<string | null>(null);
  const [details, setDetails] = useState<AdminUserDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [roleDraft, setRoleDraft] = useState<UserRole>("user");

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const { data, meta: pagination } = await api.get<UserRecord[]>(
          `/users${buildQuery({
            role: role || undefined,
            sellerStatus: sellerStatus || undefined,
            banned: bannedOnly ? "true" : undefined,
            search: search || undefined,
            page,
            limit: PAGE_SIZE,
          })}`,
        );
        setItems(Array.isArray(data) ? data : []);
        setMeta(pagination ?? null);
      } catch (err) {
        setError(getErrorMessage(err, "Could not load users."));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [bannedOnly, page, role, search, sellerStatus],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const hasFilters = Boolean(role || sellerStatus || bannedOnly || search);

  const clearFilters = () => {
    setRole("");
    setSellerStatus("");
    setBannedOnly(false);
    setSearch("");
    setSearchInput("");
    setPage(1);
  };

  const openDetails = async (target: UserRecord) => {
    setDetailsTargetId(target.id);
    setDetails(null);
    setDetailsError(null);
    setDetailsLoading(true);
    try {
      const { data } = await api.get<AdminUserDetails>(`/users/${target.id}`);
      setDetails(data);
      setRoleDraft(data.user.role);
    } catch (err) {
      setDetailsError(getErrorMessage(err, "Could not load this user's details."));
    } finally {
      setDetailsLoading(false);
    }
  };

  const closeDetails = () => {
    if (busy) return;
    setDetailsTargetId(null);
    setDetails(null);
    setDetailsError(null);
  };

  const handleConfirm = async () => {
    if (!confirm || busy) return;
    const { type, target } = confirm;
    setBusy({ id: target.id, action: type });
    setActionError(null);
    try {
      const path =
        type === "ban"
          ? `/users/${target.id}/ban`
          : type === "unban"
            ? `/users/${target.id}/unban`
            : `/users/${target.id}/promote`;
      const { data } = await api.patch<UserRecord>(path);
      success(
        type === "ban"
          ? `${data.name} has been banned.`
          : type === "unban"
            ? `${data.name} has been restored.`
            : `${data.name} is now an approved seller.`,
      );
      setItems((current) => current.map((item) => (item.id === data.id ? data : item)));
      if (details?.user.id === data.id) {
        setDetails((current) => (current ? { ...current, user: data } : current));
        setRoleDraft(data.role);
      }
      setConfirm(null);
      if (type === "promote" && (role || sellerStatus)) await load(true);
    } catch (err) {
      const message = getErrorMessage(err, "Could not update this user.");
      setActionError(message);
      toastError(message);
      setConfirm(null);
    } finally {
      setBusy(null);
    }
  };

  const handleRoleChange = async () => {
    if (!details || busy) return;
    if (roleDraft === details.user.role) return;
    setBusy({ id: details.user.id, action: "role" });
    setActionError(null);
    try {
      const { data } = await api.patch<UserRecord>(`/users/${details.user.id}/role`, {
        role: roleDraft,
      });
      success(`${data.name} is now ${roleLabel(data.role).toLowerCase()}.`);
      setItems((current) => current.map((item) => (item.id === data.id ? data : item)));
      setDetails((current) => (current ? { ...current, user: data } : current));
      setRoleDraft(data.role);
      if (role || sellerStatus) await load(true);
    } catch (err) {
      const message = getErrorMessage(err, "Could not change this user's role.");
      setActionError(message);
      toastError(message);
    } finally {
      setBusy(null);
    }
  };

  const confirmCopy = (() => {
    if (!confirm) return { title: "", description: "", confirmLabel: "", tone: "default" as const };
    const name = confirm.target.name;
    if (confirm.type === "ban") {
      return {
        title: `Ban ${name}?`,
        description:
          "Banned users cannot sign in or use the marketplace. Their listings are hidden and seller tools are blocked. You can restore the account at any time.",
        confirmLabel: "Ban user",
        tone: "danger" as const,
      };
    }
    if (confirm.type === "unban") {
      return {
        title: `Restore ${name}?`,
        description: "This account will be able to sign in and use Bechedaw.com again.",
        confirmLabel: "Restore account",
        tone: "default" as const,
      };
    }
    return {
      title: `Promote ${name} to seller?`,
      description:
        "The account will become an approved seller immediately and can start creating listings without a seller application.",
      confirmLabel: "Promote to seller",
      tone: "default" as const,
    };
  })();

  const detailsIsSelf = Boolean(details && currentUser && details.user.id === currentUser.id);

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
              placeholder="Search by name or email…"
              aria-label="Search users"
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
            aria-label="Filter by role"
            value={role}
            onChange={(event) => {
              setRole(event.target.value as "" | UserRole);
              setPage(1);
            }}
            wrapperClassName="xl:col-span-2"
          >
            <option value="">All roles</option>
            <option value="user">Buyers</option>
            <option value="seller">Sellers</option>
            <option value="admin">Admins</option>
          </Select>
          <Select
            aria-label="Filter by seller status"
            value={sellerStatus}
            onChange={(event) => {
              setSellerStatus(event.target.value);
              setPage(1);
            }}
            wrapperClassName="xl:col-span-2"
          >
            <option value="">Any seller status</option>
            <option value="approved">Approved</option>
            <option value="pending">Pending approval</option>
            <option value="rejected">Rejected</option>
          </Select>
          <div className="flex items-center gap-2 xl:col-span-4">
            <Button type="submit" size="sm" variant="secondary">
              Search
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void load()}
              loading={loading}
              aria-label="Refresh users"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-semibold text-brand hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>
        </form>
        <div className="mt-3 border-t border-line pt-3">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink">
            <input
              type="checkbox"
              checked={bannedOnly}
              onChange={(event) => {
                setBannedOnly(event.target.checked);
                setPage(1);
              }}
              className="h-4 w-4 accent-[#0f6b4f]"
            />
            Banned users only
          </label>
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
        <TableSkeleton rows={5} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Users}
          title={hasFilters ? "No users match these filters" : "No users found"}
          description={
            hasFilters
              ? "Try a different role, seller status or search term."
              : "Registered accounts will show up here."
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
            Showing {items.length} of {meta?.total ?? items.length} user
            {(meta?.total ?? items.length) === 1 ? "" : "s"}
          </p>
          <div className="space-y-3">
            {items.map((account) => {
              const isSelf = currentUser?.id === account.id;
              const isBusy = busy?.id === account.id;
              const canPromote =
                account.role !== "admin" &&
                !(account.role === "seller" && account.sellerStatus === "approved");
              return (
                <article
                  key={account.id}
                  className="rounded-3xl border border-line bg-paper p-4 shadow-soft sm:p-5"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <Avatar src={account.profileImage} name={account.name} size="md" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate font-display text-base font-bold text-ink">
                            {account.name || "Unnamed user"}
                          </h3>
                          {isSelf && <Badge tone="outline">You</Badge>}
                          {account.isBanned && <Badge tone="red">Banned</Badge>}
                        </div>
                        <p className="truncate text-sm text-muted">{account.email}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <Badge tone={roleTone(account.role)}>{roleLabel(account.role)}</Badge>
                          {account.role === "seller" && (
                            <Badge tone={sellerStatusTone(account.sellerStatus)}>
                              {sellerStatusLabel(account.sellerStatus)}
                            </Badge>
                          )}
                          {account.businessName && account.role === "seller" && (
                            <span className="text-xs text-muted">{account.businessName}</span>
                          )}
                        </div>
                        <p className="mt-1.5 text-[11px] text-muted">
                          Joined {formatDate(account.createdAt)}
                          {account.phone ? ` · ${account.phone}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                      <Button size="sm" variant="outline" onClick={() => void openDetails(account)}>
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        View
                      </Button>
                      {canPromote && !account.isBanned && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => setConfirm({ type: "promote", target: account })}
                          disabled={Boolean(busy)}
                          loading={isBusy && busy?.action === "promote"}
                        >
                          <Store className="h-3.5 w-3.5" aria-hidden="true" />
                          Promote
                        </Button>
                      )}
                      {!isSelf &&
                        (account.isBanned ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setConfirm({ type: "unban", target: account })}
                            disabled={Boolean(busy)}
                            loading={isBusy && busy?.action === "unban"}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Unban
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-danger hover:bg-danger-soft"
                            onClick={() => setConfirm({ type: "ban", target: account })}
                            disabled={Boolean(busy)}
                            loading={isBusy && busy?.action === "ban"}
                          >
                            <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                            Ban
                          </Button>
                        ))}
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

      <Modal
        open={Boolean(detailsTargetId)}
        onClose={closeDetails}
        title="User details"
        description={details ? details.user.email : undefined}
        size="lg"
      >
        {detailsLoading ? (
          <div className="space-y-4" role="status" aria-label="Loading user details">
            <div className="flex items-center gap-3">
              <Skeleton className="h-14 w-14 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-56" />
              </div>
            </div>
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
          </div>
        ) : detailsError ? (
          <InlineAlert tone="error">{detailsError}</InlineAlert>
        ) : details ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-start gap-3">
              <Avatar src={details.user.profileImage} name={details.user.name} size="lg" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-lg font-bold text-ink">
                    {details.user.name || "Unnamed user"}
                  </h3>
                  <Badge tone={roleTone(details.user.role)}>{roleLabel(details.user.role)}</Badge>
                  {details.user.role === "seller" && (
                    <Badge tone={sellerStatusTone(details.user.sellerStatus)}>
                      {sellerStatusLabel(details.user.sellerStatus)}
                    </Badge>
                  )}
                  {details.user.isBanned && <Badge tone="red">Banned</Badge>}
                </div>
                <p className="mt-0.5 break-all text-sm text-muted">{details.user.email}</p>
                <p className="mt-0.5 text-xs text-muted">
                  Joined {formatDateTime(details.user.createdAt)}
                  {details.user.updatedAt ? ` · Updated ${formatDate(details.user.updatedAt)}` : ""}
                </p>
              </div>
            </div>

            <dl className="grid gap-3 rounded-2xl bg-cream/60 p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Phone</dt>
                <dd className="mt-0.5 font-medium text-ink">{details.user.phone || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Wishlist items</dt>
                <dd className="mt-0.5 font-medium text-ink">{formatNumber(details.user.wishlistCount)}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Address</dt>
                <dd className="mt-0.5 whitespace-pre-line leading-6 text-ink/85">
                  {details.user.address || "—"}
                </dd>
              </div>
              {(details.user.businessName || details.user.businessDescription) && (
                <div className="sm:col-span-2">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Business</dt>
                  <dd className="mt-0.5 font-semibold text-ink">{details.user.businessName || "—"}</dd>
                  {details.user.businessDescription && (
                    <dd className="mt-1 text-sm leading-6 text-ink/80">{details.user.businessDescription}</dd>
                  )}
                </div>
              )}
            </dl>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-2xl border border-line bg-white px-2 py-3">
                <p className="font-display text-xl font-bold text-ink">{formatNumber(details.stats.orderCount)}</p>
                <p className="text-[11px] text-muted">Orders as buyer</p>
              </div>
              <div className="rounded-2xl border border-line bg-white px-2 py-3">
                <p className="font-display text-xl font-bold text-ink">{formatNumber(details.stats.listingCount)}</p>
                <p className="text-[11px] text-muted">Listings</p>
              </div>
              <div className="rounded-2xl border border-line bg-white px-2 py-3">
                <p className="font-display text-xl font-bold text-ink">{formatNumber(details.stats.salesCount)}</p>
                <p className="text-[11px] text-muted">Sales as seller</p>
              </div>
            </div>

            {details.recentListings.length > 0 && (
              <div>
                <h4 className="mb-2 text-sm font-bold text-ink">Recent listings</h4>
                <ul className="space-y-2">
                  {details.recentListings.map((listing) => {
                    const image = resolveImageUrl(listing.image);
                    return (
                      <li key={listing.id}>
                        <Link
                          href={`/listings/${listing.id}`}
                          className="flex items-center gap-3 rounded-2xl border border-line bg-white p-2.5 transition hover:border-brand/30"
                        >
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-cream">
                            {image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={image} alt={listing.title} className="h-full w-full object-cover" />
                            ) : (
                              <Store className="h-4 w-4 text-muted" aria-hidden="true" />
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-ink">{listing.title}</span>
                            <span className="mt-0.5 flex flex-wrap items-center gap-1.5">
                              <Badge tone={listingStatusTone(listing.status)}>
                                {listingStatusLabel(listing.status)}
                              </Badge>
                              <span className="text-[11px] text-muted">
                                {formatNumber(listing.views)} views
                              </span>
                            </span>
                          </span>
                          <span className="shrink-0 text-right">
                            <span className="block font-display text-sm font-bold text-ink">
                              {formatPrice(listing.price)}
                            </span>
                            <ArrowUpRight className="ml-auto mt-1 h-3.5 w-3.5 text-muted" aria-hidden="true" />
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            <div className="rounded-2xl border border-line bg-cream/40 p-4">
              <div className="mb-2 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-brand" aria-hidden="true" />
                <h4 className="text-sm font-bold text-ink">Account role</h4>
              </div>
              {detailsIsSelf ? (
                <p className="text-xs leading-5 text-muted">
                  You cannot change your own admin role. Ask another admin if this is needed.
                </p>
              ) : (
                <div className="flex flex-wrap items-end gap-2">
                  <div className="min-w-[180px] flex-1">
                    <Label htmlFor="user-role-select">Role</Label>
                    <Select
                      id="user-role-select"
                      value={roleDraft}
                      onChange={(event) => setRoleDraft(event.target.value as UserRole)}
                      disabled={Boolean(busy)}
                    >
                      {ROLE_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => void handleRoleChange()}
                    loading={Boolean(busy && busy.action === "role")}
                    disabled={Boolean(busy) || roleDraft === details.user.role}
                  >
                    Update role
                  </Button>
                </div>
              )}
              <p className="mt-2 text-[11px] leading-5 text-muted">
                Setting the role to Seller approves the account immediately. Moving to Buyer or Admin clears the
                seller status. The last active admin cannot be demoted.
              </p>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
