"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Bot,
  Building2,
  Car,
  CheckCircle2,
  Dumbbell,
  Headphones,
  Laptop,
  MapPin,
  Package,
  Quote,
  Search,
  ShieldCheck,
  Shirt,
  Smartphone,
  Sofa,
  Sparkles,
  Store,
  Tag,
  Truck,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { api, buildQuery, getErrorMessage } from "@/lib/api";
import { formatPrice, resolveImageUrl } from "@/lib/format";
import type { Category, Listing, Testimonial } from "@/lib/types";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { EmptyState, InlineAlert } from "@/components/ui/empty-state";
import { ListingCard } from "@/components/ui/listing-card";
import { ListingGridSkeleton } from "@/components/ui/skeleton";
import { Stars } from "@/components/ui/stars";

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  "mobile-phones": Smartphone,
  "laptops-computers": Laptop,
  electronics: Headphones,
  vehicles: Car,
  "furniture-home": Sofa,
  "fashion-beauty": Shirt,
  "books-education": BookOpen,
  "sports-hobbies": Dumbbell,
  property: Building2,
};

const CATEGORY_TINTS = [
  "bg-brand-soft text-brand-dark",
  "bg-accent-soft text-accent-dark",
  "bg-info-soft text-info",
  "bg-[#f1eaf7] text-plum",
];

const STEPS = [
  {
    icon: Search,
    title: "Discover real listings",
    text: "Browse admin-approved items from verified community sellers across Bangladesh.",
  },
  {
    icon: Bot,
    title: "Ask Bechedaw Assistant",
    text: "Describe what you need and your budget — the assistant recommends only live listings.",
  },
  {
    icon: Wallet,
    title: "Pay securely with Stripe",
    text: "Checkout runs through Stripe. Payments are verified on our server before an order is confirmed.",
  },
  {
    icon: Truck,
    title: "Track until delivery",
    text: "Follow every order from confirmed to shipped to delivered, then leave a review.",
  },
];

const QUICK_SEARCHES = ["iPhone", "Laptop", "Books", "Sofa", "Bicycle"];

export default function HomePage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [featured, setFeatured] = useState<Listing[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const [featuredError, setFeaturedError] = useState<string | null>(null);

  const loadFeatured = useCallback(async () => {
    setFeaturedLoading(true);
    setFeaturedError(null);
    try {
      const { data } = await api.get<Listing[]>("/listings/featured?limit=8");
      setFeatured(Array.isArray(data) ? data : []);
    } catch (err) {
      setFeaturedError(getErrorMessage(err, "Could not load featured listings."));
    } finally {
      setFeaturedLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFeatured();
    void (async () => {
      try {
        const { data } = await api.get<Category[]>("/categories/popular?limit=8");
        setCategories(Array.isArray(data) ? data : []);
      } catch {
        setCategories([]);
      }
    })();
    void (async () => {
      try {
        const { data } = await api.get<Testimonial[]>("/reviews/testimonials?limit=3");
        setTestimonials(Array.isArray(data) ? data : []);
      } catch {
        setTestimonials([]);
      }
    })();
  }, [loadFeatured]);

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = buildQuery({ search: search.trim() || undefined, category: category || undefined });
    router.push(`/listings${query}`);
  };

  const openAssistant = () => {
    window.dispatchEvent(new Event("bechedaw:open-assistant"));
  };

  const heroListing = featured[0] ?? null;
  const heroImage = resolveImageUrl(heroListing?.images?.[0]);

  return (
    <div className="overflow-hidden">
      {/* Hero */}
      <section className="hero-mesh relative text-white">
        <div className="hero-grid absolute inset-0 opacity-70" aria-hidden="true" />
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-sun/25 blur-3xl" aria-hidden="true" />
        <div className="absolute -bottom-32 left-1/4 h-72 w-72 rounded-full bg-brand-mint/15 blur-3xl" aria-hidden="true" />

        <div className="container-page relative grid items-center gap-12 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:py-20">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-brand-mint backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-sun" aria-hidden="true" />
              Bangladesh&apos;s friendly community marketplace
            </span>
            <h1 className="mt-5 max-w-2xl text-balance font-display text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-[56px]">
              Buy and sell with people right in your{" "}
              <span className="relative inline-block text-sun">
                community
                <svg
                  className="absolute -bottom-2 left-0 h-3 w-full text-sun/70"
                  viewBox="0 0 200 12"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path d="M3 9C45 3 120 2 197 7" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                </svg>
              </span>
              .
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-white/80 sm:text-lg">
              Discover approved listings from verified local sellers, get honest recommendations from Bechedaw
              Assistant, and check out securely with Stripe — all in one place.
            </p>

            <form
              onSubmit={submitSearch}
              role="search"
              className="mt-8 flex flex-col gap-2 rounded-3xl border border-white/15 bg-white/95 p-2 shadow-pop sm:flex-row sm:items-center"
            >
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="What are you looking for?"
                  aria-label="Search listings"
                  className="h-11 w-full rounded-2xl bg-transparent pl-10 pr-3 text-sm text-ink placeholder:text-muted/65 focus:outline-none"
                />
              </div>
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                aria-label="Filter by category"
                className="h-11 cursor-pointer rounded-2xl border border-line bg-cream/60 px-3 text-sm font-medium text-ink focus:border-brand focus:outline-none sm:w-44"
              >
                <option value="">All categories</option>
                {categories.map((item) => (
                  <option key={item.id} value={item.slug}>
                    {item.name}
                  </option>
                ))}
              </select>
              <Button type="submit" size="lg" className="sm:px-7">
                Search
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </form>

            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-white/70">
              <span className="font-semibold text-white/85">Popular:</span>
              {QUICK_SEARCHES.map((term) => (
                <Link
                  key={term}
                  href={`/listings?search=${encodeURIComponent(term)}`}
                  className="rounded-full border border-white/15 bg-white/5 px-3 py-1 font-medium text-white/85 transition hover:border-sun/50 hover:bg-white/10 hover:text-white"
                >
                  {term}
                </Link>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-white/80">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-brand-mint" aria-hidden="true" />
                Admin-approved listings
              </span>
              <span className="inline-flex items-center gap-2">
                <BadgeCheck className="h-4 w-4 text-brand-mint" aria-hidden="true" />
                Verified sellers
              </span>
              <span className="inline-flex items-center gap-2">
                <Wallet className="h-4 w-4 text-brand-mint" aria-hidden="true" />
                Stripe-secured checkout
              </span>
            </div>
          </div>

          {/* Hero visual */}
          <div className="relative mx-auto hidden w-full max-w-md lg:block" aria-hidden="true">
            <div className="animate-float relative rounded-4xl border border-white/15 bg-white/10 p-3 shadow-pop backdrop-blur-sm">
              <div className="overflow-hidden rounded-3xl bg-paper text-ink shadow-card">
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-cream">
                  {heroImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={heroImage} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className="dot-grid flex h-full w-full items-center justify-center bg-brand-soft">
                      <Package className="h-12 w-12 text-brand/50" />
                    </div>
                  )}
                  <span className="absolute left-3 top-3 rounded-full bg-sun px-2.5 py-1 text-[11px] font-bold text-brand-deep">
                    Featured
                  </span>
                </div>
                <div className="p-4">
                  <p className="line-clamp-1 font-display text-base font-bold text-ink">
                    {heroListing?.title ?? "Fresh community listings every day"}
                  </p>
                  <div className="mt-1.5 flex items-center justify-between">
                    <span className="font-display text-lg font-bold text-brand">
                      {heroListing ? formatPrice(heroListing.price) : "৳0"}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-muted">
                      <MapPin className="h-3.5 w-3.5" />
                      {heroListing?.location ?? "Bangladesh"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="animate-float absolute -left-10 top-8 w-52 rounded-2xl border border-white/20 bg-paper p-3.5 text-ink shadow-pop [animation-delay:1.2s]">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand text-white">
                  <Bot className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-bold">Bechedaw Assistant</p>
                  <p className="text-[10px] text-muted">Online · Gemini powered</p>
                </div>
              </div>
              <p className="mt-2.5 rounded-xl rounded-tl-sm bg-brand-soft px-3 py-2 text-[11px] leading-4 text-brand-dark">
                Found 3 phones under ৳20,000 from approved sellers.
              </p>
            </div>

            <div className="animate-float absolute -bottom-6 -right-4 flex items-center gap-2.5 rounded-2xl border border-white/20 bg-paper px-4 py-3 text-ink shadow-pop [animation-delay:0.6s]">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent-dark">
                <CheckCircle2 className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-bold">Payment verified</p>
                <p className="text-[10px] text-muted">Order confirmed by server</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-b border-line bg-paper">
        <div className="container-page grid grid-cols-2 gap-4 py-6 sm:grid-cols-4">
          {[
            { icon: ShieldCheck, label: "Admin-moderated listings" },
            { icon: Wallet, label: "Stripe Checkout only" },
            { icon: Bot, label: "AI shopping assistant" },
            { icon: Store, label: "Local community sellers" },
          ].map((item) => (
            <div key={item.label} className="flex items-center gap-2.5 text-sm font-semibold text-ink/80">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <item.icon className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              {item.label}
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="container-page py-14 lg:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Explore</p>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-ink sm:text-3xl">Browse by category</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
              From phones and laptops to furniture and books — find what your neighbours are selling.
            </p>
          </div>
          <Link
            href="/listings"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand transition hover:gap-2.5"
          >
            View all listings
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {categories.length > 0 ? (
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {categories.map((item, index) => {
              const Icon = CATEGORY_ICONS[item.slug] ?? Tag;
              return (
                <Link
                  key={item.id}
                  href={`/listings?category=${encodeURIComponent(item.slug)}`}
                  className="group relative overflow-hidden rounded-3xl border border-line bg-paper p-5 shadow-soft transition duration-300 hover:-translate-y-1 hover:border-brand/25 hover:shadow-card"
                >
                  <span
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl ${CATEGORY_TINTS[index % CATEGORY_TINTS.length]}`}
                  >
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-display text-base font-bold text-ink group-hover:text-brand">
                    {item.name}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-muted">
                    {item.listingCount ?? 0} live listing{(item.listingCount ?? 0) === 1 ? "" : "s"}
                  </p>
                  <ArrowRight
                    className="absolute right-5 top-5 h-4 w-4 text-line-strong transition group-hover:translate-x-0.5 group-hover:text-brand"
                    aria-hidden="true"
                  />
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4" aria-hidden="true">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-36 animate-pulse rounded-3xl border border-line bg-paper/70" />
            ))}
          </div>
        )}
      </section>

      {/* Featured listings */}
      <section className="bg-paper/70 py-14 lg:py-16">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Handpicked</p>
              <h2 className="mt-1.5 font-display text-2xl font-bold text-ink sm:text-3xl">Featured finds</h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
                A rotating selection of approved listings chosen by the Bechedaw team.
              </p>
            </div>
            <Link
              href="/listings?sort=newest"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand transition hover:gap-2.5"
            >
              Browse all listings
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8">
            {featuredLoading ? (
              <ListingGridSkeleton count={8} />
            ) : featuredError ? (
              <InlineAlert tone="error">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>{featuredError}</span>
                  <Button size="sm" variant="outline" onClick={() => void loadFeatured()}>
                    Try again
                  </Button>
                </div>
              </InlineAlert>
            ) : featured.length === 0 ? (
              <EmptyState
                icon={Package}
                title="No featured listings yet"
                description="New approved listings will appear here as soon as sellers start posting."
                action={
                  <Link href="/listings" className={buttonClasses({ variant: "primary" })}>
                    Browse all listings
                  </Link>
                }
              />
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {featured.map((listing) => (
                  <ListingCard key={listing.id} listing={listing} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="container-page py-14 lg:py-16">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Simple &amp; safe</p>
          <h2 className="mt-1.5 font-display text-2xl font-bold text-ink sm:text-3xl">How Bechedaw works</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Every listing is reviewed by an admin, and every payment is verified on our server before an order is
            confirmed.
          </p>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <div
              key={step.title}
              className="relative rounded-3xl border border-line bg-paper p-6 shadow-soft transition hover:-translate-y-1 hover:shadow-card"
            >
              <span className="absolute right-5 top-5 font-display text-4xl font-extrabold text-line/80" aria-hidden="true">
                0{index + 1}
              </span>
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand-dark">
                <step.icon className="h-6 w-6" aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-display text-base font-bold text-ink">{step.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* AI assistant CTA */}
      <section className="container-page pb-14 lg:pb-16">
        <div className="hero-mesh relative overflow-hidden rounded-4xl px-6 py-10 text-white shadow-card sm:px-10 lg:px-14 lg:py-14">
          <div className="hero-grid absolute inset-0 opacity-60" aria-hidden="true" />
          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-sun/25 blur-3xl" aria-hidden="true" />
          <div className="relative grid items-center gap-8 lg:grid-cols-[1.2fr_0.8fr]">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-brand-mint">
                <Bot className="h-3.5 w-3.5 text-sun" aria-hidden="true" />
                Bechedaw Assistant
              </span>
              <h2 className="mt-4 max-w-xl text-balance font-display text-2xl font-bold sm:text-3xl lg:text-4xl">
                Not sure what to buy? Just describe it in your own words.
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-7 text-white/80 sm:text-base">
                Tell the assistant your budget, category or condition. It searches real approved listings in our
                database and never invents products or prices.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button variant="accent" size="lg" onClick={openAssistant}>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Ask Bechedaw Assistant
                </Button>
                <Link href="/listings" className={buttonClasses({ variant: "outline", size: "lg", className: "border-white/25 bg-white/10 text-white hover:border-white/50 hover:bg-white/15" })}>
                  Browse manually
                </Link>
              </div>
            </div>
            <div className="hidden space-y-3 lg:block" aria-hidden="true">
              <div className="ml-auto w-fit max-w-xs rounded-2xl rounded-br-sm bg-white/15 px-4 py-2.5 text-sm text-white backdrop-blur">
                I need a laptop under ৳45,000 for university.
              </div>
              <div className="max-w-sm rounded-2xl rounded-bl-sm bg-paper px-4 py-3 text-sm leading-6 text-ink shadow-pop">
                <p className="flex items-center gap-1.5 text-xs font-bold text-brand">
                  <Bot className="h-4 w-4" /> Bechedaw Assistant
                </p>
                <p className="mt-1.5">
                  Here are approved laptops within your budget, with exact prices from live listings:
                </p>
                <p className="mt-2 rounded-xl bg-brand-soft px-3 py-2 text-xs text-brand-dark">
                  • Student laptop — ৳38,500 · Dhaka
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sell CTA */}
      <section className="bg-paper/70 py-14 lg:py-16">
        <div className="container-page grid items-center gap-10 lg:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent-dark">Sell with confidence</p>
            <h2 className="mt-1.5 text-balance font-display text-2xl font-bold text-ink sm:text-3xl">
              Turn things you no longer need into extra cash.
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-7 text-muted">
              Apply for a seller account, list your items with photos and honest details, and manage orders from a
              dedicated seller dashboard. Buyers pay through Stripe, so you never chase cash.
            </p>
            <ul className="mt-5 space-y-2.5 text-sm text-ink/85">
              {[
                "Free seller application reviewed by an admin",
                "Simple listing form with up to 5 photos",
                "Track sales, revenue and reviews in one dashboard",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/become-seller" className={buttonClasses({ variant: "primary", size: "lg" })}>
                Become a seller
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/register?role=sell" className={buttonClasses({ variant: "outline", size: "lg" })}>
                Create a seller account
              </Link>
            </div>
          </div>

          <div className="relative" aria-hidden="true">
            <div className="dot-grid absolute -inset-4 rounded-4xl opacity-60" />
            <div className="relative rounded-4xl border border-line bg-paper p-5 shadow-card sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">Seller dashboard</p>
                  <p className="font-display text-lg font-bold text-ink">This month</p>
                </div>
                <Badge tone="green">Approved seller</Badge>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-brand-soft p-4">
                  <p className="text-xs font-semibold text-brand-dark/70">Revenue</p>
                  <p className="mt-1 font-display text-2xl font-bold text-brand-dark">৳48,500</p>
                </div>
                <div className="rounded-2xl bg-accent-soft p-4">
                  <p className="text-xs font-semibold text-accent-dark/70">Paid orders</p>
                  <p className="mt-1 font-display text-2xl font-bold text-accent-dark">7</p>
                </div>
              </div>
              <div className="mt-4 flex items-end gap-2 rounded-2xl border border-line bg-cream/50 p-4">
                {[38, 55, 42, 70, 62, 88, 76].map((height, index) => (
                  <div key={index} className="flex-1 rounded-t-md bg-brand/70" style={{ height: `${height}px` }} />
                ))}
              </div>
              <div className="mt-4 space-y-2">
                {[
                  { title: "iPhone 13 128GB", status: "Sold", tone: "ink" as const },
                  { title: "Study desk with chair", status: "Live", tone: "green" as const },
                  { title: "Canon DSLR camera", status: "Pending review", tone: "amber" as const },
                ].map((row) => (
                  <div
                    key={row.title}
                    className="flex items-center justify-between rounded-xl border border-line bg-white px-3 py-2.5 text-sm"
                  >
                    <span className="font-medium text-ink">{row.title}</span>
                    <Badge tone={row.tone}>{row.status}</Badge>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      {testimonials.length > 0 && (
        <section className="container-page py-14 lg:py-16">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Community love</p>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-ink sm:text-3xl">What buyers are saying</h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              Real reviews from delivered orders on Bechedaw.com.
            </p>
          </div>
          <div className="mt-9 grid gap-5 md:grid-cols-3">
            {testimonials.map((item) => (
              <figure
                key={item.id}
                className="relative flex h-full flex-col rounded-3xl border border-line bg-paper p-6 shadow-soft"
              >
                <Quote className="absolute right-5 top-5 h-8 w-8 text-line" aria-hidden="true" />
                <Stars value={item.rating} size={16} />
                <blockquote className="mt-3 flex-1 text-sm leading-7 text-ink/85">
                  &ldquo;{item.comment}&rdquo;
                </blockquote>
                <figcaption className="mt-5 flex items-center gap-3 border-t border-line pt-4">
                  <Avatar src={item.reviewer?.profileImage} name={item.reviewer?.name} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink">{item.reviewer?.name ?? "Bechedaw buyer"}</p>
                    <p className="truncate text-xs text-muted">
                      {item.listing?.title ?? "Purchase"}
                      {item.sellerBusinessName ? ` · ${item.sellerBusinessName}` : ""}
                    </p>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
