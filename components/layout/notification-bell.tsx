"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BadgeCheck, Bell, CheckCheck, CreditCard, Package, Star, UserCog } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import { notificationTypeLabel, timeAgo } from "@/lib/format";
import type { AppNotification, NotificationListResponse, NotificationType } from "@/lib/types";
import { cn } from "@/lib/utils";

const TYPE_ICONS: Record<NotificationType, typeof Bell> = {
  seller_application: BadgeCheck,
  listing: Package,
  order: Package,
  payment: CreditCard,
  review: Star,
  account: UserCog,
};

export function NotificationBell() {
  const { user } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const { data } = await api.get<NotificationListResponse>("/notifications?limit=5");
      setItems(Array.isArray(data?.items) ? data.items : []);
      setUnread(Number(data?.unreadCount) || 0);
    } catch {
      // Notifications are non-critical; keep the last known state.
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setItems([]);
      setUnread(0);
      setOpen(false);
      return;
    }
    void load();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 30000);
    return () => window.clearInterval(timer);
  }, [user, load]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const toggleOpen = () => {
    const next = !open;
    setOpen(next);
    if (next) {
      setLoading(true);
      void load().finally(() => setLoading(false));
    }
  };

  const handleOpenNotification = async (notification: AppNotification) => {
    if (!notification.read) {
      setItems((current) =>
        current.map((item) => (item.id === notification.id ? { ...item, read: true } : item)),
      );
      setUnread((count) => Math.max(0, count - 1));
      try {
        await api.patch(`/notifications/${notification.id}/read`);
      } catch {
        // Best effort; the list refreshes on next open.
      }
    }
    setOpen(false);
    if (notification.link) router.push(notification.link);
  };

  const markAllRead = async () => {
    if (markingAll || unread === 0) return;
    setMarkingAll(true);
    try {
      await api.patch("/notifications/read-all");
      setItems((current) => current.map((item) => ({ ...item, read: true })));
      setUnread(0);
    } catch {
      // Ignore; user can retry.
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={toggleOpen}
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        aria-haspopup="true"
        aria-expanded={open}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-white hover:text-brand"
      >
        <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold leading-none text-white ring-2 ring-cream">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="animate-pop absolute right-0 z-50 mt-2 w-[min(92vw,23rem)] overflow-hidden rounded-2xl border border-line bg-paper shadow-pop">
          <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
            <div>
              <p className="font-display text-sm font-bold text-ink">Notifications</p>
              <p className="text-xs text-muted">
                {unread > 0 ? `${unread} unread` : "You're all caught up"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void markAllRead()}
              disabled={unread === 0 || markingAll}
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold text-brand transition hover:bg-brand-soft disabled:cursor-not-allowed disabled:opacity-45"
            >
              <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Mark all read
            </button>
          </div>
          <div className="max-h-[22rem] overflow-y-auto">
            {loading && items.length === 0 ? (
              <div className="space-y-3 p-4">
                {[0, 1, 2].map((row) => (
                  <div key={row} className="flex gap-3">
                    <div className="h-8 w-8 animate-pulse rounded-full bg-line/60" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3 w-2/3 animate-pulse rounded bg-line/60" />
                      <div className="h-3 w-full animate-pulse rounded bg-line/50" />
                    </div>
                  </div>
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <Bell className="mx-auto h-6 w-6 text-muted/60" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-ink">No notifications yet</p>
                <p className="mt-1 text-xs text-muted">Order and account updates will show up here.</p>
              </div>
            ) : (
              <ul className="divide-y divide-line/70">
                {items.map((notification) => {
                  const Icon = TYPE_ICONS[notification.type] ?? Bell;
                  return (
                    <li key={notification.id}>
                      <button
                        type="button"
                        onClick={() => void handleOpenNotification(notification)}
                        className={cn(
                          "flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-cream",
                          !notification.read && "bg-brand-soft/40",
                        )}
                      >
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-start justify-between gap-2">
                            <span className="text-sm font-semibold leading-5 text-ink">{notification.title}</span>
                            {!notification.read && (
                              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-danger" aria-label="Unread" />
                            )}
                          </span>
                          <span className="mt-0.5 line-clamp-2 block text-xs leading-5 text-muted">
                            {notification.message}
                          </span>
                          <span className="mt-1 block text-[11px] text-muted/80">
                            {notificationTypeLabel(notification.type)} · {timeAgo(notification.createdAt)}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <Link
            href="/dashboard/notifications"
            onClick={() => setOpen(false)}
            className="block border-t border-line px-4 py-3 text-center text-sm font-semibold text-brand transition hover:bg-brand-soft"
          >
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
