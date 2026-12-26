"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  Heart,
  ListPlus,
  LogIn,
  LogOut,
  Menu,
  Package,
  PlusCircle,
  Search,
  ShieldCheck,
  User as UserIcon,
  X,
} from "lucide-react";
import { dashboardPathForUser, useAuth } from "@/context/auth-context";
import { useToast } from "@/context/toast-context";
import { roleLabel } from "@/lib/format";
import type { User } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { BrandLogo } from "./brand-logo";
import { NotificationBell } from "./notification-bell";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/listings", label: "Browse" },
  { href: "/become-seller", label: "Become a Seller" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function menuLinksForUser(user: User): Array<{ href: string; label: string }> {
  const dashboard = { href: dashboardPathForUser(user), label: "Dashboard" };
  if (user.role === "seller") {
    return [
      dashboard,
      { href: "/dashboard/seller/listings", label: "My listings" },
      { href: "/dashboard/seller/sales", label: "Sales" },
      { href: "/dashboard/seller/listings/create", label: "Add a listing" },
    ];
  }
  if (user.role === "admin") {
    return [
      dashboard,
      { href: "/dashboard/admin/seller-applications", label: "Seller applications" },
      { href: "/dashboard/admin/listings", label: "Moderate listings" },
    ];
  }
  return [
    dashboard,
    { href: "/dashboard/user/orders", label: "My orders" },
    { href: "/dashboard/user/wishlist", label: "Wishlist" },
  ];
}

function profilePathForUser(user: User): string {
  if (user.role === "seller") return "/dashboard/seller/profile";
  if (user.role === "user") return "/dashboard/user/profile";
  return "/dashboard/profile";
}

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const { success } = useToast();
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSearch, setMobileSearch] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMenuOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const submitSearch = (event: FormEvent<HTMLFormElement>, value: string, closeMobile = false) => {
    event.preventDefault();
    const query = value.trim();
    router.push(query ? `/listings?search=${encodeURIComponent(query)}` : "/listings");
    if (closeMobile) {
      setMobileOpen(false);
      setMobileSearch("");
    }
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    setMobileOpen(false);
    await logout();
    success("You have been logged out.");
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-50 border-b border-line/80 bg-cream/90 backdrop-blur-md">
      <div className="container-page flex h-16 items-center gap-3 lg:h-[72px] lg:gap-5">
        <button
          type="button"
          onClick={() => setMobileOpen((open) => !open)}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink transition hover:bg-white lg:hidden"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          aria-controls="mobile-menu"
        >
          {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
        </button>

        <BrandLogo />

        <nav aria-label="Main navigation" className="ml-2 hidden items-center gap-0.5 lg:flex">
          {NAV_LINKS.map((link) => {
            const active = isActivePath(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-full px-3 py-2 text-sm font-medium transition",
                  active ? "bg-brand-soft text-brand-dark" : "text-ink/75 hover:bg-white hover:text-brand",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <form
          onSubmit={(event) => submitSearch(event, search)}
          role="search"
          className="relative ml-auto hidden w-full max-w-[210px] md:block xl:max-w-[250px]"
        >
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search listings…"
            aria-label="Search listings"
            className="h-10 w-full rounded-full border border-line bg-white pl-9 pr-3 text-sm text-ink placeholder:text-muted/65 transition focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
          />
        </form>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 md:ml-0 lg:gap-2">
          {loading ? (
            <div className="flex items-center gap-2" aria-hidden="true">
              <div className="h-10 w-10 animate-pulse rounded-full bg-line/60" />
              <div className="hidden h-4 w-20 animate-pulse rounded bg-line/60 sm:block" />
            </div>
          ) : user ? (
            <>
              <NotificationBell />
              <div ref={menuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((open) => !open)}
                  aria-haspopup="true"
                  aria-expanded={menuOpen}
                  className="inline-flex items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-2 text-sm font-semibold text-ink transition hover:border-brand/30 hover:shadow-soft"
                >
                  <Avatar src={user.profileImage} name={user.name} size="sm" />
                  <span className="hidden max-w-[110px] truncate xl:inline">{user.name.split(" ")[0]}</span>
                  <ChevronDown className={cn("h-4 w-4 text-muted transition", menuOpen && "rotate-180")} aria-hidden="true" />
                </button>

                {menuOpen && (
                  <div className="animate-pop absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-line bg-paper shadow-pop">
                    <div className="flex items-center gap-3 border-b border-line px-4 py-3">
                      <Avatar src={user.profileImage} name={user.name} size="md" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-ink">{user.name}</p>
                        <p className="truncate text-xs text-muted">{user.email}</p>
                        <Badge tone={user.role === "admin" ? "plum" : user.role === "seller" ? "blue" : "green"} className="mt-1">
                          {roleLabel(user.role)}
                          {user.role === "seller" && user.sellerStatus && user.sellerStatus !== "approved"
                            ? ` · ${user.sellerStatus}`
                            : ""}
                        </Badge>
                      </div>
                    </div>
                    <div className="p-1.5">
                      {menuLinksForUser(user).map((link, index) => (
                        <Link
                          key={link.href}
                          href={link.href}
                          className={cn(
                            "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink transition hover:bg-cream",
                            index === 0 && "font-semibold",
                          )}
                        >
                          {index === 0 ? (
                            <ShieldCheck className="h-4 w-4 text-brand" aria-hidden="true" />
                          ) : link.href.includes("wishlist") ? (
                            <Heart className="h-4 w-4 text-muted" aria-hidden="true" />
                          ) : link.href.includes("create") ? (
                            <PlusCircle className="h-4 w-4 text-muted" aria-hidden="true" />
                          ) : link.href.includes("orders") || link.href.includes("sales") ? (
                            <Package className="h-4 w-4 text-muted" aria-hidden="true" />
                          ) : (
                            <ListPlus className="h-4 w-4 text-muted" aria-hidden="true" />
                          )}
                          {link.label}
                        </Link>
                      ))}
                      <Link
                        href={profilePathForUser(user)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink transition hover:bg-cream"
                      >
                        <UserIcon className="h-4 w-4 text-muted" aria-hidden="true" />
                        Profile
                      </Link>
                    </div>
                    <div className="border-t border-line p-1.5">
                      <button
                        type="button"
                        onClick={() => void handleLogout()}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-danger transition hover:bg-danger-soft"
                      >
                        <LogOut className="h-4 w-4" aria-hidden="true" />
                        Log out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link href="/login" className={buttonClasses({ variant: "ghost", size: "sm" })}>
                Log in
              </Link>
              <Link href="/register" className={buttonClasses({ variant: "primary", size: "sm" })}>
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>

      {mobileOpen && (
        <div id="mobile-menu" className="animate-fade-in border-t border-line bg-paper shadow-pop lg:hidden">
          <div className="container-page space-y-4 py-4">
            <form onSubmit={(event) => submitSearch(event, mobileSearch, true)} role="search" className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input
                type="search"
                value={mobileSearch}
                onChange={(event) => setMobileSearch(event.target.value)}
                placeholder="Search listings, brands, categories…"
                aria-label="Search listings"
                className="h-11 w-full rounded-full border border-line bg-white pl-10 pr-4 text-sm text-ink placeholder:text-muted/65 focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
              />
            </form>

            <nav aria-label="Mobile navigation" className="grid gap-1">
              {NAV_LINKS.map((link) => {
                const active = isActivePath(pathname, link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "rounded-xl px-3 py-2.5 text-sm font-semibold transition",
                      active ? "bg-brand-soft text-brand-dark" : "text-ink hover:bg-cream",
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            {user ? (
              <div className="space-y-2 rounded-2xl border border-line bg-cream/60 p-3">
                <div className="flex items-center gap-3 px-1">
                  <Avatar src={user.profileImage} name={user.name} size="md" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink">{user.name}</p>
                    <p className="truncate text-xs text-muted">{user.email}</p>
                  </div>
                  <Badge tone={user.role === "admin" ? "plum" : user.role === "seller" ? "blue" : "green"} className="ml-auto">
                    {roleLabel(user.role)}
                  </Badge>
                </div>
                <div className="grid gap-1">
                  {menuLinksForUser(user).map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setMobileOpen(false)}
                      className="rounded-xl bg-white px-3 py-2.5 text-sm font-medium text-ink shadow-soft transition hover:text-brand"
                    >
                      {link.label}
                    </Link>
                  ))}
                  <Link
                    href={profilePathForUser(user)}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl bg-white px-3 py-2.5 text-sm font-medium text-ink shadow-soft transition hover:text-brand"
                  >
                    Profile
                  </Link>
                </div>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-danger-soft px-4 py-2.5 text-sm font-semibold text-danger transition hover:bg-danger hover:text-white"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Log out
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className={buttonClasses({ variant: "outline", size: "md" })}
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  Log in
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className={buttonClasses({ variant: "primary", size: "md" })}
                >
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
