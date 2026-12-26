"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  FileText,
  RefreshCw,
  Search,
  X,
  XCircle,
} from "lucide-react";
import { useToast } from "@/context/toast-context";
import { api, buildQuery, getErrorMessage } from "@/lib/api";
import { formatDate, formatDateTime, resolveImageUrl, sellerStatusTone } from "@/lib/format";
import type { Pagination as PaginationMeta, SellerApplication, SellerApplicationStatus } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, InlineAlert } from "@/components/ui/empty-state";
import { Input, Label, Textarea } from "@/components/ui/field";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { Pagination } from "@/components/ui/pagination";
import { TableSkeleton } from "@/components/ui/skeleton";

type StatusTab = "" | SellerApplicationStatus;
const STATUS_TABS: Array<{ value: StatusTab; label: string }> = [
  { value: "pending", label: "Pending" },
  { value: "", label: "All applications" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

const PAGE_SIZE = 8;

export default function AdminSellerApplicationsPage() {
  const { success, error: toastError } = useToast();
  const [status, setStatus] = useState<StatusTab>("pending");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<SellerApplication[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [approveTarget, setApproveTarget] = useState<SellerApplication | null>(null);
  const [rejectTarget, setRejectTarget] = useState<SellerApplication | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, meta: pagination } = await api.get<SellerApplication[]>(
        `/seller-applications${buildQuery({
          status: status || undefined,
          search: search || undefined,
          page,
          limit: PAGE_SIZE,
        })}`,
      );
      setItems(Array.isArray(data) ? data : []);
      setMeta(pagination ?? null);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load seller applications."));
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

  const changeStatus = (next: StatusTab) => {
    setStatus(next);
    setPage(1);
  };

  const handleApprove = async () => {
    if (!approveTarget) return;
    setBusyId(approveTarget.id);
    setActionError(null);
    try {
      const { data } = await api.patch<SellerApplication>(`/seller-applications/${approveTarget.id}/approve`);
      success(`"${approveTarget.businessName}" is now an approved seller.`);
      setApproveTarget(null);
      setItems((current) =>
        status === "pending"
          ? current.filter((item) => item.id !== data.id)
          : current.map((item) => (item.id === data.id ? { ...item, ...data, user: item.user } : item)),
      );
      void load();
    } catch (err) {
      const message = getErrorMessage(err, "Could not approve this application.");
      setActionError(message);
      toastError(message);
      setApproveTarget(null);
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async () => {
    if (!rejectTarget) return;
    if (rejectReason.trim().length < 3) {
      setRejectError("Please give the applicant a clear reason (at least 3 characters).");
      return;
    }
    setRejectError(null);
    setBusyId(rejectTarget.id);
    setActionError(null);
    try {
      const { data } = await api.patch<SellerApplication>(`/seller-applications/${rejectTarget.id}/reject`, {
        reason: rejectReason.trim(),
      });
      success(`Application from "${rejectTarget.businessName}" was rejected.`);
      setItems((current) =>
        status === "pending"
          ? current.filter((item) => item.id !== data.id)
          : current.map((item) => (item.id === data.id ? { ...item, ...data, user: item.user } : item)),
      );
      setRejectTarget(null);
      setRejectReason("");
      void load();
    } catch (err) {
      const message = getErrorMessage(err, "Could not reject this application.");
      setRejectError(message);
      toastError(message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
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
            placeholder="Search by business name…"
            aria-label="Search applications"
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
        <TableSkeleton rows={3} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title={
            status === "pending"
              ? "No applications are waiting for review"
              : status || search
                ? "No applications match these filters"
                : "No seller applications yet"
          }
          description={
            status === "pending"
              ? "New seller applications will appear here as soon as buyers apply."
              : "Try a different status or clear the search."
          }
          action={
            status !== "pending" || search ? (
              <Button
                variant="outline"
                onClick={() => {
                  changeStatus("pending");
                  setSearchInput("");
                  setSearch("");
                  setPage(1);
                }}
              >
                View pending applications
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <p className="text-xs font-medium text-muted" role="status">
            Showing {items.length} of {meta?.total ?? items.length} application
            {(meta?.total ?? items.length) === 1 ? "" : "s"}
          </p>
          <div className="space-y-4">
            {items.map((application) => {
              const isPending = application.status === "pending";
              const docUrl = resolveImageUrl(application.nidOrDocument);
              const isPdf = (application.nidOrDocument ?? "").toLowerCase().endsWith(".pdf");
              return (
                <article key={application.id} className="rounded-3xl border border-line bg-paper p-4 shadow-soft sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <Avatar
                        src={application.user?.profileImage ?? null}
                        name={application.user?.name ?? application.businessName}
                        size="md"
                      />
                      <div className="min-w-0">
                        <h3 className="font-display text-base font-bold text-ink sm:text-lg">
                          {application.businessName}
                        </h3>
                        <p className="mt-0.5 truncate text-sm text-muted">
                          {application.user?.name ?? "Applicant"}
                          {application.user?.email ? ` · ${application.user.email}` : ""}
                        </p>
                        <p className="mt-0.5 text-xs text-muted">Submitted {formatDateTime(application.createdAt)}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={sellerStatusTone(application.status)}>{application.status}</Badge>
                      {application.user?.isBanned && <Badge tone="red">Banned account</Badge>}
                    </div>
                  </div>

                  <p className="mt-3 rounded-2xl bg-cream/60 px-4 py-3 text-sm leading-6 text-ink/85">
                    {application.businessDescription}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                    {docUrl && (
                      <a
                        href={docUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 font-semibold text-brand hover:underline"
                      >
                        {isPdf ? (
                          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        View verification document
                      </a>
                    )}
                    {application.reviewedAt && (
                      <span className="inline-flex items-center gap-1 text-muted">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        Reviewed {formatDate(application.reviewedAt)}
                      </span>
                    )}
                  </div>

                  {application.status === "rejected" && application.rejectionReason && (
                    <div className="mt-3 rounded-xl border border-danger/15 bg-danger-soft px-3.5 py-2.5 text-sm text-danger-dark">
                      <span className="font-semibold">Rejection reason:</span> {application.rejectionReason}
                    </div>
                  )}

                  {isPending && (
                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                      <Button
                        size="sm"
                        onClick={() => setApproveTarget(application)}
                        disabled={Boolean(busyId)}
                      >
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Approve application
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => {
                          setRejectTarget(application);
                          setRejectReason("");
                          setRejectError(null);
                        }}
                        disabled={Boolean(busyId)}
                      >
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        Reject
                      </Button>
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
        open={Boolean(approveTarget)}
        onClose={() => {
          if (!busyId) setApproveTarget(null);
        }}
        onConfirm={handleApprove}
        title="Approve this seller application?"
        description={
          approveTarget
            ? `"${approveTarget.businessName}" will become an approved seller and can start creating listings immediately.`
            : undefined
        }
        confirmLabel="Approve seller"
        loading={Boolean(approveTarget && busyId === approveTarget.id)}
      />

      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => {
          if (!busyId) setRejectTarget(null);
        }}
        title="Reject seller application"
        description={
          rejectTarget
            ? `Tell ${rejectTarget.user?.name ?? "the applicant"} why "${rejectTarget.businessName}" was not approved. They will see this reason and can reapply.`
            : undefined
        }
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setRejectTarget(null)} disabled={Boolean(busyId)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => void handleReject()} loading={Boolean(busyId)}>
              Reject application
            </Button>
          </>
        }
      >
        <Label htmlFor="rejection-reason" required hint={`${rejectReason.length}/500`}>
          Reason for rejection
        </Label>
        <Textarea
          id="rejection-reason"
          value={rejectReason}
          onChange={(event) => setRejectReason(event.target.value)}
          placeholder="e.g. Business description is unclear. Please add your shop address and what you sell."
          maxLength={500}
          invalid={Boolean(rejectError)}
          data-autofocus
        />
        {rejectError && <p className="mt-1.5 text-xs font-medium text-danger">{rejectError}</p>}
      </Modal>
    </div>
  );
}
