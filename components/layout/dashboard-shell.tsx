"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ClipboardCheck,
  CreditCard,
  ExternalLink,
  Heart,
  LayoutDashboard,
  ListPlus,
  LogOut,
  Menu,
  Package,
  PlusCircle,
  ReceiptText,
  Search,
  ShoppingBag,
  Star,
  Store,
  Tags,
  UserCog,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/context/toast-context";
import { roleLabel } from "@/lib/format";
import type { UserRole } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { BrandLogo } from "./brand-logo";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

const NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  user: [
    { href: "/dashboard/user", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/user/orders", label: "My Orders", icon: Package },
    { href: "/dashboard/user/wishlist", label: "Wishlist", icon: Heart },
    { href: "/dashboard/user/reviews", label: "My Reviews", icon: Star },
    { href: "/dashboard/notifications", label: "Notifications", icon: Bell },
    { href: "/dashboard/user/profile", label: "Profile", icon: UserCog },
  ],
  seller: [
    { href: "/dashboard/seller", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/seller/listings", label: "My Listings", icon: Package },
    { href: "/dashboard/seller/listings/create", label: "Add Listing", icon: PlusCircle },
    { href: "/dashboard/seller/sales", label: "Sales", icon: ShoppingBag },
    { href: "/dashboard/seller/purchases", label: "Purchases", icon: ReceiptText },
    { href: "/dashboard/seller/reviews", label: "Reviews", icon: Star },
    { href: "/dashboard/notifications", label: "Notifications", icon: Bell },
    { href: "/dashboard/seller/profile", label: "Profile", icon: UserCog },
  ],
  admin: [
    { href: "/dashboard/admin", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/admin/users", label: "Users", icon: Users },
    { href: "/dashboard/admin/sellers", label: "Sellers", icon: Store },
    { href: "/dashboard/admin/seller-applications", label: "Seller Applications", icon: ClipboardCheck },
    { href: "/dashboard/admin/listings", label: "Listings", icon: Package },
    { href: "/dashboard/admin/categories", label: "Categories", icon: Tags },
    { href: "/dashboard/admin/orders", label: "Orders", icon: ShoppingBag },
    { href: "/dashboard/admin/transactions", label: "Transactions", icon: CreditCard },
    { href: "/dashboard/admin/reviews", label: "Reviews", icon: Star },
    { href: "/dashboard/notifications", label: "Notifications", icon: Bell },
    { href: "/dashboard/profile", label: "Profile", icon: UserCog },
  ],
};

const ROLE_LABEL: Record<UserRole, string> = {
  user: "Buyer dashboard",
  seller: "Seller dashboard",
  admin: "Admin console",
};

const TITLE_OVERRIDES: Array<{ pattern: RegExp; title: string; subtitle?: string }> = [
  { pattern: /^\/dashboard\/orders\/[^/]+$/, title: "Order Details", subtitle: "Track payment, shipping and reviews." },
  { pattern: /^\/dashboard\/user\/orders\/[^/]+$/, title: "Order Details", subtitle: "Track payment, shipping and reviews." },
  { pattern: /^\/dashboard\/seller\/listings\/[^/]+\/edit$/, title: "Edit Listing", subtitle: "Changes are sent for admin review before going live." },
  { pattern: /^\/dashboard\/seller\/listings\/create$/, title: "Add Listing", subtitle: "Create a listing for admin approval." },
  { pattern: /^\/dashboard\/notifications$/, title: "Notifications", subtitle: "Updates about your orders, listings and account." },
  { pattern: /^\/dashboard\/profile$/, title: "Profile", subtitle: "Manage your personal information." },
];

function isNavActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function activeNavItem(pathname: string, items: NavItem[]): NavItem | null {
  let best: NavItem | null = null;
  for (const item of items) {
    if (!isNavActive(pathname, item.href)) continue;
    if (!best || item.href.length > best.href.length) best = item;
  }
  return best;
}

function pageHeading(pathname: string, items: NavItem[]): { title: string; subtitle?: string } {
  for (const override of TITLE_OVERRIDES) {
    if (override.pattern.test(pathname)) return { title: override.title, subtitle: override.subtitle };
  }
  const active = activeNavItem(pathname, items);
  return { title: active?.label ?? "Dashboard" };
}

export function DashboardShell({ role, children }: { role: UserRole; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { success } = useToast();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const items = NAV_BY_ROLE[role];
  const active = useMemo(() => activeNavItem(pathname, items), [items, pathname]);
  const heading = useMemo(() => pageHeading(pathname, items), [items, pathname]);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  const handleLogout = async () => {
    await logout();
    success("You have been logged out.");
    router.push("/");
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-line px-4">
        <BrandLogo />
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-cream lg:hidden"
          aria-label="Close dashboard menu"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="border-b border-line px-4 py-4">
        <div className="flex items-center gap-3">
          <Avatar src={user?.profileImage} name={user?.name} size="md" />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-ink">{user?.name ?? "Account"}</p>
            <p className="truncate text-xs text-muted">{user?.email ?? ""}</p>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <Badge tone={role === "admin" ? "plum" : role === "seller" ? "blue" : "green"}>
            {roleLabel(role)}
          </Badge>
          <span className="text-xs font-medium text-muted">{ROLE_LABEL[role]}</span>
        </div>
      </div>

      <nav aria-label="Dashboard navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = active?.href === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                isActive
                  ? "bg-brand text-white shadow-soft"
                  : "text-ink/80 hover:bg-brand-soft/70 hover:text-brand-dark",
              )}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-1 border-t border-line p-3">
        <Link
          href="/listings"
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ink/80 transition hover:bg-cream hover:text-brand"
        >
          <Search className="h-[18px] w-[18px]" aria-hidden="true" />
          Browse marketplace
        </Link>
        {role === "seller" && (
          <Link
            href="/dashboard/seller/listings/create"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ink/80 transition hover:bg-cream hover:text-brand"
          >
            <ListPlus className="h-[18px] w-[18px]" aria-hidden="true" />
            Sell an item
          </Link>
        )}
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-danger transition hover:bg-danger-soft"
        >
          <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />
          Log out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-cream">
      <div className="container-page py-6 lg:py-8">
        <div className="flex gap-6">
          <aside className="hidden w-64 shrink-0 lg:block">
            <div className="sticky top-24 h-[calc(100vh-7.5rem)] overflow-hidden rounded-3xl border border-line bg-paper shadow-soft">
              {sidebarContent}
            </div>
          </aside>

          <div className="min-w-0 flex-1">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-ink shadow-soft transition hover:border-brand/30 lg:hidden"
                  aria-label="Open dashboard menu"
                  aria-expanded={drawerOpen}
                >
                  <Menu className="h-5 w-5" aria-hidden="true" />
                </button>
                <div>
                  <h1 className="font-display text-2xl font-bold text-ink sm:text-[28px]">{heading.title}</h1>
                  {heading.subtitle && <p className="mt-0.5 text-sm text-muted">{heading.subtitle}</p>}
                </div>
              </div>
              <Link
                href="/"
                className="hidden items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-xs font-semibold text-muted transition hover:border-brand/30 hover:text-brand sm:inline-flex"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                View storefront
              </Link>
            </div>

            <div className="animate-fade-in">{children}</div>
          </div>
        </div>
      </div>

      {drawerOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden" role="dialog" aria-modal="true" aria-label="Dashboard menu">
          <button
            type="button"
            className="absolute inset-0 bg-brand-deep/45 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close dashboard menu"
            tabIndex={-1}
          />
          <div className="animate-fade-in absolute inset-y-0 left-0 w-[290px] max-w-[85vw] bg-paper shadow-pop">
            {sidebarContent}
          </div>
        </div>
      )}
    </div>
  );
}
