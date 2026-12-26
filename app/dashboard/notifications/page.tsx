"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  BadgeCheck,
  Bell,
  Check,
  CheckCheck,
  CreditCard,
  Package,
  RefreshCw,
  Star,
  UserCog,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/context/toast-context";
import { api, buildQuery, getErrorMessage } from "@/lib/api";
import { notificationTypeLabel, timeAgo } from "@/lib/format";
import type {
  AppNotification,
  NotificationListResponse,
  NotificationType,
  Pagination as PaginationMeta,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Button } from "@/components/ui/button";
import { EmptyState, InlineAlert } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { TableSkeleton } from "@/components/ui/skeleton";

const PAGE_SIZE = 10;

const TYPE_ICONS: Record<NotificationType, typeof Bell> = {
  seller_application: BadgeCheck,
  listing: Package,
  order: Package,
  payment: CreditCard,
  review: Star,
  account: UserCog,
};

function NotificationsView() {
  const router = useRouter();
  const { success, error: toastError } = useToast();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get<NotificationListResponse>(
        `/notifications${buildQuery({ page, limit: PAGE_SIZE })}`,
      );
      setItems(Array.isArray(data?.items) ? data.items : []);
      setUnreadCount(Number(data?.unreadCount) || 0);
      setPagination(data?.pagination ?? null);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load your notifications."));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void load();
  }, [load]);

  const markRead = async (notification: AppNotification): Promise<boolean> => {
    if (notification.read) return true;
    try {
      await api.patch(`/notifications/${notification.id}/read`);
      setItems((current) =>
        current.map((item) => (item.id === notification.id ? { ...item, read: true } : item)),
      );
      setUnreadCount((count) => Math.max(0, count - 1));
      return true;
    } catch (err) {
      toastError(getErrorMessage(err, "Could not mark this notification as read."));
      return false;
    }
  };

  const handleOpen = async (notification: AppNotification) => {
    setBusyId(notification.id);
    try {
      if (!notification.read) {
        const ok = await markRead(notification);
        if (!ok) return;
      }
      if (notification.link) router.push(notification.link);
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkOne = async (notification: AppNotification) => {
    if (busyId) return;
    setBusyId(notification.id);
    try {
      const ok = await markRead(notification);
      if (ok) success("Notification marked as read.");
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkAll = async () => {
    if (markingAll || unreadCount === 0) return;
    setMarkingAll(true);
    try {
      await api.patch("/notifications/read-all");
      setItems((current) => current.map((item) => ({ ...item, read: true })));
      setUnreadCount(0);
      success("All notifications marked as read.");
    } catch (err) {
      toastError(getErrorMessage(err, "Could not mark notifications as read."));
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-3.5 py-1.5 font-semibold text-ink shadow-soft">
            <Bell className="h-4 w-4 text-brand" aria-hidden="true" />
            {items.length} on this page
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-semibold",
              unreadCount > 0 ? "bg-danger-soft text-danger-dark" : "bg-brand-soft text-brand-dark",
            )}
            role="status"
          >
            {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void handleMarkAll()}
            loading={markingAll}
            disabled={unreadCount === 0}
          >
            <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Mark all as read
          </Button>
          <Button variant="outline" size="sm" onClick={() => void load()} loading={loading}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>
        </div>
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
          icon={Bell}
          title="No notifications yet"
          description="Updates about your orders, listings, reviews and account will appear here. You will also see a badge on the bell in the header."
          action={
            <Link
              href="/listings"
              className="inline-flex h-10 items-center rounded-full bg-brand px-5 text-sm font-semibold text-white shadow-soft transition hover:bg-brand-dark"
            >
              Browse listings
            </Link>
          }
        />
      ) : (
        <>
          <ul className="overflow-hidden rounded-3xl border border-line bg-paper shadow-soft">
            {items.map((notification) => {
              const Icon = TYPE_ICONS[notification.type] ?? Bell;
              const isBusy = busyId === notification.id;
              return (
                <li
                  key={notification.id}
                  className={cn(
                    "border-b border-line/70 last:border-b-0",
                    !notification.read && "bg-brand-soft/35",
                  )}
                >
                  <div className="flex items-start gap-3 px-4 py-4 sm:gap-4 sm:px-5">
                    <span
                      className={cn(
                        "mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl",
                        notification.read ? "bg-cream text-muted" : "bg-brand text-white shadow-soft",
                      )}
                    >
                      <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-ink">
                            {notification.title}
                            {!notification.read && (
                              <span className="rounded-full bg-danger-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-danger-dark">
                                New
                              </span>
                            )}
                          </p>
                          <p className="mt-1 text-sm leading-6 text-muted">{notification.message}</p>
                          <p className="mt-1.5 text-[11px] font-medium text-muted/80">
                            {notificationTypeLabel(notification.type)} · {timeAgo(notification.createdAt)}
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {notification.link && (
                          <button
                            type="button"
                            onClick={() => void handleOpen(notification)}
                            disabled={isBusy}
                            className="inline-flex items-center gap-1 rounded-full bg-brand px-3.5 py-1.5 text-xs font-semibold text-white shadow-soft transition hover:bg-brand-dark disabled:opacity-60"
                          >
                            {notification.read ? "Open" : "Open & mark read"}
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                        {!notification.read && (
                          <button
                            type="button"
                            onClick={() => void handleMarkOne(notification)}
                            disabled={isBusy}
                            className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-semibold text-ink transition hover:border-brand/40 hover:text-brand disabled:opacity-60"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            Mark as read
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <Pagination page={pagination?.page ?? page} totalPages={pagination?.totalPages ?? 1} onChange={setPage} className="pt-1" />
        </>
      )}
    </div>
  );
}

export default function NotificationsPage() {
  const { user } = useAuth();
  return (
    <DashboardShell role={user?.role ?? "user"}>
      <NotificationsView />
    </DashboardShell>
  );
}
