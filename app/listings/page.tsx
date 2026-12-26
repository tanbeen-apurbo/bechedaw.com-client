"use client";

import { Suspense, useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PackageSearch, RefreshCw, Search, SlidersHorizontal, X } from "lucide-react";
import { api, buildQuery, getErrorMessage } from "@/lib/api";
import { conditionLabel } from "@/lib/format";
import type { Category, Listing, Pagination as PaginationMeta } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { EmptyState, InlineAlert } from "@/components/ui/empty-state";
import { Input, Label, Select } from "@/components/ui/field";
import { ListingCard } from "@/components/ui/listing-card";
import { Pagination } from "@/components/ui/pagination";
import { ListingGridSkeleton } from "@/components/ui/skeleton";
import { PageLoader } from "@/components/ui/spinner";

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "popular", label: "Most viewed" },
  { value: "oldest", label: "Oldest first" },
];

const CONDITIONS = ["new", "like-new", "used", "refurbished"];

function ListingsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const paramsKey = searchParams.toString();
  const params = useMemo(() => new URLSearchParams(paramsKey), [paramsKey]);

  const search = params.get("search") ?? "";
  const category = params.get("category") ?? "";
  const condition = params.get("condition") ?? "";
  const minPrice = params.get("minPrice") ?? "";
  const maxPrice = params.get("maxPrice") ?? "";
  const location = params.get("location") ?? "";
  const sort = params.get("sort") ?? "newest";
  const page = Math.max(1, Number(params.get("page")) || 1);

  const [categories, setCategories] = useState<Category[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [draftSearch, setDraftSearch] = useState(search);
  const [draftLocation, setDraftLocation] = useState(location);
  const [draftMin, setDraftMin] = useState(minPrice);
  const [draftMax, setDraftMax] = useState(maxPrice);
  const [priceError, setPriceError] = useState<string | null>(null);

  useEffect(() => {
    setDraftSearch(search);
    setDraftLocation(location);
    setDraftMin(minPrice);
    setDraftMax(maxPrice);
    setPriceError(null);
  }, [search, location, minPrice, maxPrice]);

  useEffect(() => {
    void (async () => {
      try {
        const { data } = await api.get<Category[]>("/categories");
        setCategories(Array.isArray(data) ? data : []);
      } catch {
        setCategories([]);
      }
    })();
  }, []);

  const updateParams = useCallback(
    (updates: Record<string, string | null>, options: { resetPage?: boolean; scroll?: boolean } = {}) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value === null || value === "") next.delete(key);
        else next.set(key, value);
      }
      if (options.resetPage !== false) next.delete("page");
      const qs = next.toString();
      router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: options.scroll ?? false });
    },
    [pathname, router, searchParams],
  );

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    const query = buildQuery({
      search: search || undefined,
      category: category || undefined,
      condition: condition || undefined,
      minPrice: minPrice || undefined,
      maxPrice: maxPrice || undefined,
      location: location || undefined,
      sort: sort || undefined,
      page,
      limit: 12,
    });
    api
      .get<Listing[]>(`/listings${query}`, { signal: controller.signal })
      .then(({ data, meta: pagination }) => {
        setListings(Array.isArray(data) ? data : []);
        setMeta(pagination ?? null);
      })
      .catch((err: unknown) => {
        if ((err as { name?: string } | null)?.name === "AbortError") return;
        setError(getErrorMessage(err, "Could not load listings."));
        setListings([]);
        setMeta(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [search, category, condition, minPrice, maxPrice, location, sort, page]);

  const applyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const min = draftMin.trim() === "" ? null : Number(draftMin);
    const max = draftMax.trim() === "" ? null : Number(draftMax);
    if (min !== null && (!Number.isFinite(min) || min < 0)) {
      setPriceError("Minimum price must be a positive number.");
      return;
    }
    if (max !== null && (!Number.isFinite(max) || max < 0)) {
      setPriceError("Maximum price must be a positive number.");
      return;
    }
    if (min !== null && max !== null && min > max) {
      setPriceError("Minimum price cannot be greater than maximum price.");
      return;
    }
    setPriceError(null);
    setFiltersOpen(false);
    updateParams({
      search: draftSearch.trim() || null,
      location: draftLocation.trim() || null,
      minPrice: min !== null ? String(min) : null,
      maxPrice: max !== null ? String(max) : null,
    });
  };

  const clearAll = () => {
    setDraftSearch("");
    setDraftLocation("");
    setDraftMin("");
    setDraftMax("");
    setPriceError(null);
    router.push(pathname, { scroll: false });
  };

  const categoryName = categories.find((item) => item.slug === category || item.id === category)?.name ?? category;

  const chips: Array<{ key: string; label: string; onRemove: () => void }> = [];
  if (search) chips.push({ key: "search", label: `“${search}”`, onRemove: () => updateParams({ search: null }) });
  if (category) chips.push({ key: "category", label: categoryName, onRemove: () => updateParams({ category: null }) });
  if (condition)
    chips.push({ key: "condition", label: conditionLabel(condition), onRemove: () => updateParams({ condition: null }) });
  if (minPrice) chips.push({ key: "minPrice", label: `Min ৳${minPrice}`, onRemove: () => updateParams({ minPrice: null }) });
  if (maxPrice) chips.push({ key: "maxPrice", label: `Max ৳${maxPrice}`, onRemove: () => updateParams({ maxPrice: null }) });
  if (location) chips.push({ key: "location", label: `In ${location}`, onRemove: () => updateParams({ location: null }) });

  const filterFields = (
    <form onSubmit={applyFilters} className="space-y-4" noValidate>
      <div>
        <Label htmlFor="filter-search">Keyword</Label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <Input
            id="filter-search"
            value={draftSearch}
            onChange={(event) => setDraftSearch(event.target.value)}
            placeholder="Title, description or place"
            className="pl-9"
          />
        </div>
      </div>

      <div>
        <Label htmlFor="filter-category">Category</Label>
        <Select
          id="filter-category"
          value={category}
          onChange={(event) => updateParams({ category: event.target.value || null })}
        >
          <option value="">All categories</option>
          {categories.map((item) => (
            <option key={item.id} value={item.slug}>
              {item.name}
            </option>
          ))}
        </Select>
      </div>

      <div>
        <Label htmlFor="filter-condition">Condition</Label>
        <Select
          id="filter-condition"
          value={condition}
          onChange={(event) => updateParams({ condition: event.target.value || null })}
        >
          <option value="">Any condition</option>
          {CONDITIONS.map((value) => (
            <option key={value} value={value}>
              {conditionLabel(value)}
            </option>
          ))}
        </Select>
      </div>

      <div>
        <Label>Price range (৳)</Label>
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="number"
            min="0"
            inputMode="numeric"
            value={draftMin}
            onChange={(event) => setDraftMin(event.target.value)}
            placeholder="Min"
            aria-label="Minimum price"
            invalid={Boolean(priceError)}
          />
          <Input
            type="number"
            min="0"
            inputMode="numeric"
            value={draftMax}
            onChange={(event) => setDraftMax(event.target.value)}
            placeholder="Max"
            aria-label="Maximum price"
            invalid={Boolean(priceError)}
          />
        </div>
        {priceError && <p className="mt-1.5 text-xs font-medium text-danger">{priceError}</p>}
      </div>

      <div>
        <Label htmlFor="filter-location">Location</Label>
        <Input
          id="filter-location"
          value={draftLocation}
          onChange={(event) => setDraftLocation(event.target.value)}
          placeholder="e.g. Dhaka, Chattogram"
        />
      </div>

      <div className="flex gap-2 pt-1">
        <Button type="submit" className="flex-1">
          Apply filters
        </Button>
        <Button type="button" variant="outline" onClick={clearAll}>
          Reset
        </Button>
      </div>
    </form>
  );

  return (
    <div className="bg-cream">
      {/* Page header */}
      <section className="border-b border-line bg-paper/80">
        <div className="container-page py-8 sm:py-10">
          <nav aria-label="Breadcrumb" className="text-xs font-medium text-muted">
            <Link href="/" className="hover:text-brand">
              Home
            </Link>
            <span className="mx-2" aria-hidden="true">
              /
            </span>
            <span className="text-ink">Browse listings</span>
          </nav>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">
                {search ? `Results for “${search}”` : categoryName ? categoryName : "Browse listings"}
              </h1>
              <p className="mt-2 text-sm text-muted">
                {loading
                  ? "Finding approved listings…"
                  : `${meta?.total ?? 0} approved listing${(meta?.total ?? 0) === 1 ? "" : "s"} available right now`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                className="lg:hidden"
                onClick={() => setFiltersOpen((open) => !open)}
                aria-expanded={filtersOpen}
              >
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                Filters
                {chips.length > 0 && (
                  <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-[11px] font-bold text-white">
                    {chips.length}
                  </span>
                )}
              </Button>
              <div className="flex items-center gap-2">
                <label htmlFor="sort-select" className="hidden text-xs font-semibold text-muted sm:block">
                  Sort by
                </label>
                <Select
                  id="sort-select"
                  value={sort}
                  onChange={(event) => updateParams({ sort: event.target.value === "newest" ? null : event.target.value })}
                  wrapperClassName="w-44"
                  className="h-10 rounded-full"
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          </div>

          {chips.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {chips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onRemove}
                  className="inline-flex items-center gap-1.5 rounded-full border border-brand/20 bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-dark transition hover:border-brand/40"
                  aria-label={`Remove filter ${chip.label}`}
                >
                  {chip.label}
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ))}
              <button
                type="button"
                onClick={clearAll}
                className="text-xs font-semibold text-muted underline-offset-2 hover:text-brand hover:underline"
              >
                Clear all
              </button>
            </div>
          )}
        </div>
      </section>

      <div className="container-page py-8 lg:py-10">
        <div className="flex gap-8">
          {/* Desktop filters */}
          <aside className="hidden w-64 shrink-0 lg:block">
            <div className="sticky top-24 rounded-3xl border border-line bg-paper p-5 shadow-soft">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-ink">Filters</h2>
                <SlidersHorizontal className="h-4 w-4 text-muted" aria-hidden="true" />
              </div>
              {filterFields}
            </div>
          </aside>

          <div className="min-w-0 flex-1">
            {filtersOpen && (
              <div className="animate-fade-in mb-5 rounded-3xl border border-line bg-paper p-5 shadow-soft lg:hidden">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-ink">Filters</h2>
                  <button
                    type="button"
                    onClick={() => setFiltersOpen(false)}
                    className="rounded-full p-1.5 text-muted hover:bg-cream"
                    aria-label="Close filters"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                {filterFields}
              </div>
            )}

            {error ? (
              <InlineAlert tone="error">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>{error}</span>
                  <Button size="sm" variant="outline" onClick={() => updateParams({}, { resetPage: false })}>
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    Retry
                  </Button>
                </div>
              </InlineAlert>
            ) : loading ? (
              <ListingGridSkeleton count={9} />
            ) : listings.length === 0 ? (
              <EmptyState
                icon={PackageSearch}
                title="No listings match your filters"
                description="Try removing a filter, widening your price range, or searching with a different keyword."
                action={
                  <Button variant="outline" onClick={clearAll}>
                    Clear all filters
                  </Button>
                }
              />
            ) : (
              <>
                <div className={cn("grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3")}>
                  {listings.map((listing) => (
                    <ListingCard key={listing.id} listing={listing} />
                  ))}
                </div>
                <Pagination
                  page={page}
                  totalPages={meta?.totalPages ?? 1}
                  onChange={(nextPage) => {
                    updateParams({ page: nextPage > 1 ? String(nextPage) : null }, { resetPage: false, scroll: true });
                  }}
                  className="mt-9"
                />
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ListingsPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading listings…" />}>
      <ListingsContent />
    </Suspense>
  );
}
