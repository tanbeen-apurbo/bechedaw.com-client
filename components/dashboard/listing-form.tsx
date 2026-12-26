"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ImagePlus, Info, Link2, Loader2, Save, Trash2, X } from "lucide-react";
import { useToast } from "@/context/toast-context";
import { api, getErrorMessage, isApiError } from "@/lib/api";
import { conditionLabel, formatPrice, listingStatusLabel, listingStatusTone } from "@/lib/format";
import type { Category, Listing, ListingCondition } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { InlineAlert } from "@/components/ui/empty-state";
import { FieldError, Input, Label, Select, Textarea } from "@/components/ui/field";
import { PageLoader } from "@/components/ui/spinner";

const CONDITIONS: ListingCondition[] = ["new", "like-new", "used", "refurbished"];
const MAX_IMAGES = 5;

interface ListingFormProps {
  mode: "create" | "edit";
  listingId?: string;
}

export function ListingForm({ mode, listingId }: ListingFormProps) {
  const router = useRouter();
  const { success } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [existingListing, setExistingListing] = useState<Listing | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [condition, setCondition] = useState<ListingCondition>("used");
  const [price, setPrice] = useState("");
  const [location, setLocation] = useState("");
  const [keptImages, setKeptImages] = useState<string[]>([]);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [newPreviews, setNewPreviews] = useState<string[]>([]);
  const [urlInput, setUrlInput] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [categoriesRes, listingRes] = await Promise.all([
        api.get<Category[]>("/categories"),
        mode === "edit" && listingId ? api.get<Listing>(`/listings/${listingId}`) : Promise.resolve(null),
      ]);
      setCategories(Array.isArray(categoriesRes.data) ? categoriesRes.data : []);
      if (listingRes) {
        const listing = listingRes.data;
        setExistingListing(listing);
        setTitle(listing.title);
        setDescription(listing.description);
        setCategoryId(listing.categoryId);
        setCondition(listing.condition);
        setPrice(String(listing.price));
        setLocation(listing.location);
        setKeptImages(listing.images ?? []);
      }
    } catch (err) {
      setLoadError(getErrorMessage(err, "Could not load the listing form."));
    } finally {
      setLoading(false);
    }
  }, [listingId, mode]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const urls = newFiles.map((file) => URL.createObjectURL(file));
    setNewPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [newFiles]);

  const totalImages = keptImages.length + newFiles.length;

  const handleFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (selected.length === 0) return;
    const remaining = MAX_IMAGES - totalImages;
    if (remaining <= 0) {
      setFormError(`You can upload at most ${MAX_IMAGES} images.`);
      return;
    }
    const accepted: File[] = [];
    for (const file of selected.slice(0, remaining)) {
      if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
        setFormError("Images must be JPG, PNG, WebP or GIF files.");
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        setFormError(`"${file.name}" is larger than 5 MB.`);
        continue;
      }
      accepted.push(file);
    }
    if (selected.length > remaining) {
      setFormError(`Only ${remaining} more image${remaining === 1 ? "" : "s"} can be added (max ${MAX_IMAGES}).`);
    } else if (accepted.length === selected.length) {
      setFormError(null);
    }
    if (accepted.length) setNewFiles((current) => [...current, ...accepted]);
  };

  const addImageUrl = () => {
    const value = urlInput.trim();
    if (!value) return;
    if (totalImages >= MAX_IMAGES) {
      setFormError(`You can add at most ${MAX_IMAGES} images.`);
      return;
    }
    if (!/^https?:\/\//i.test(value) && !value.startsWith("/uploads/")) {
      setFormError("Image URLs must start with http:// or https://.");
      return;
    }
    if (keptImages.includes(value)) {
      setFormError("That image has already been added.");
      return;
    }
    setKeptImages((current) => [...current, value]);
    setUrlInput("");
    setFormError(null);
  };

  const removeKeptImage = (url: string) => {
    setKeptImages((current) => current.filter((item) => item !== url));
  };

  const removeNewFile = (index: number) => {
    setNewFiles((current) => current.filter((_, i) => i !== index));
  };

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();
    const trimmedLocation = location.trim();
    const numericPrice = Number(price);

    if (trimmedTitle.length < 3 || trimmedTitle.length > 120) {
      next.title = "Title must be between 3 and 120 characters.";
    }
    if (trimmedDescription.length < 10 || trimmedDescription.length > 4000) {
      next.description = "Description must be between 10 and 4000 characters.";
    }
    if (!categoryId) next.categoryId = "Choose a category.";
    if (!CONDITIONS.includes(condition)) next.condition = "Choose a condition.";
    if (!Number.isFinite(numericPrice) || numericPrice <= 0 || numericPrice > 100_000_000) {
      next.price = "Enter a price greater than 0 (up to ৳10,00,00,000).";
    }
    if (trimmedLocation.length < 2 || trimmedLocation.length > 100) {
      next.location = "Location must be between 2 and 100 characters.";
    }
    if (totalImages < 1) next.images = "Add at least one image (upload a file or paste an image URL).";
    if (totalImages > MAX_IMAGES) next.images = `A listing can have at most ${MAX_IMAGES} images.`;
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    if (!validate()) return;
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("title", title.trim());
      formData.append("description", description.trim());
      formData.append("categoryId", categoryId);
      formData.append("condition", condition);
      formData.append("price", String(Number(price)));
      formData.append("location", location.trim());
      for (const url of keptImages) formData.append("images", url);
      for (const file of newFiles) formData.append("images", file);

      if (mode === "edit" && listingId) {
        await api.patch<Listing>(`/listings/${listingId}`, formData);
        success("Listing updated and sent for admin review.");
      } else {
        await api.post<Listing>("/listings", formData);
        success("Listing submitted! An admin will review it before it goes live.");
      }
      router.push("/dashboard/seller/listings");
    } catch (err) {
      if (isApiError(err) && err.status === 401) {
        setFormError("Your session expired. Please log in again.");
      } else {
        setFormError(getErrorMessage(err, "Could not save the listing."));
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <PageLoader label="Loading listing form…" />;
  }

  if (loadError) {
    return (
      <div className="rounded-3xl border border-line bg-paper p-8 text-center shadow-soft">
        <h2 className="font-display text-lg font-bold text-ink">Could not load the form</h2>
        <p className="mt-1.5 text-sm text-muted">{loadError}</p>
        <div className="mt-5 flex justify-center gap-2">
          <Button variant="outline" onClick={() => void load()}>
            Try again
          </Button>
          <Link href="/dashboard/seller/listings" className="inline-flex">
            <Button variant="ghost">Back to listings</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard/seller/listings"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition hover:text-brand"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to my listings
        </Link>
        {existingListing && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted">Current status:</span>
            <Badge tone={listingStatusTone(existingListing.status)}>
              {listingStatusLabel(existingListing.status)}
            </Badge>
          </div>
        )}
      </div>

      {existingListing?.status === "rejected" && existingListing.rejectionReason && (
        <InlineAlert tone="error">
          <strong>Admin feedback:</strong> {existingListing.rejectionReason}
        </InlineAlert>
      )}

      {mode === "edit" && (
        <InlineAlert tone="info">
          <span className="inline-flex items-start gap-2">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            Saving any change resets this listing to <strong>Pending review</strong> and removes its featured status
            until an admin approves it again.
          </span>
        </InlineAlert>
      )}

      {formError && <InlineAlert tone="error">{formError}</InlineAlert>}

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader title="Item details" description="Clear titles and honest descriptions sell faster." />
            <CardBody className="space-y-4">
              <div>
                <Label htmlFor="listing-title" required hint={`${title.length}/120`}>
                  Title
                </Label>
                <Input
                  id="listing-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g. iPhone 13 128GB — excellent condition"
                  invalid={Boolean(errors.title)}
                  maxLength={120}
                />
                <FieldError>{errors.title}</FieldError>
              </div>

              <div>
                <Label htmlFor="listing-description" required hint={`${description.length}/4000`}>
                  Description
                </Label>
                <Textarea
                  id="listing-description"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Describe the item's condition, what's included, warranty, reason for selling…"
                  invalid={Boolean(errors.description)}
                  maxLength={4000}
                  className="min-h-[160px]"
                />
                <FieldError>{errors.description}</FieldError>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="listing-category" required>
                    Category
                  </Label>
                  <Select
                    id="listing-category"
                    value={categoryId}
                    onChange={(event) => setCategoryId(event.target.value)}
                    invalid={Boolean(errors.categoryId)}
                  >
                    <option value="">Select a category</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </Select>
                  <FieldError>{errors.categoryId}</FieldError>
                </div>
                <div>
                  <Label htmlFor="listing-condition" required>
                    Condition
                  </Label>
                  <Select
                    id="listing-condition"
                    value={condition}
                    onChange={(event) => setCondition(event.target.value as ListingCondition)}
                    invalid={Boolean(errors.condition)}
                  >
                    {CONDITIONS.map((value) => (
                      <option key={value} value={value}>
                        {conditionLabel(value)}
                      </option>
                    ))}
                  </Select>
                  <FieldError>{errors.condition}</FieldError>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="listing-price" required hint="BDT">
                    Price
                  </Label>
                  <Input
                    id="listing-price"
                    type="number"
                    min="1"
                    step="0.01"
                    inputMode="decimal"
                    value={price}
                    onChange={(event) => setPrice(event.target.value)}
                    placeholder="e.g. 18500"
                    invalid={Boolean(errors.price)}
                  />
                  <FieldError>{errors.price}</FieldError>
                  {price && Number(price) > 0 && Number.isFinite(Number(price)) && (
                    <p className="mt-1 text-xs text-muted">Buyers will see {formatPrice(Number(price))}.</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="listing-location" required>
                    Location
                  </Label>
                  <Input
                    id="listing-location"
                    value={location}
                    onChange={(event) => setLocation(event.target.value)}
                    placeholder="e.g. Dhanmondi, Dhaka"
                    invalid={Boolean(errors.location)}
                    maxLength={100}
                  />
                  <FieldError>{errors.location}</FieldError>
                </div>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Photos"
              description={`Add 1 to ${MAX_IMAGES} images. The first image is used as the cover.`}
              action={
                <span className="rounded-full bg-cream px-2.5 py-1 text-xs font-semibold text-muted">
                  {totalImages}/{MAX_IMAGES}
                </span>
              }
            />
            <CardBody className="space-y-4">
              {errors.images && <InlineAlert tone="error">{errors.images}</InlineAlert>}

              {totalImages > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {keptImages.map((url, index) => (
                    <div
                      key={`kept-${url}`}
                      className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-line bg-cream"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt={`Listing image ${index + 1}`} className="h-full w-full object-cover" />
                      {index === 0 && (
                        <span className="absolute left-2 top-2 rounded-full bg-brand-deep/85 px-2 py-0.5 text-[10px] font-semibold text-white">
                          Cover
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => removeKeptImage(url)}
                        className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-danger shadow-soft transition hover:bg-danger hover:text-white"
                        aria-label={`Remove image ${index + 1}`}
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                  {newFiles.map((file, index) => (
                    <div
                      key={`new-${file.name}-${index}`}
                      className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-line bg-cream"
                    >
                      {newPreviews[index] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={newPreviews[index]} alt={`New image ${index + 1}`} className="h-full w-full object-cover" />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center">
                          <Loader2 className="h-5 w-5 animate-spin text-muted" aria-hidden="true" />
                        </span>
                      )}
                      <span className="absolute bottom-2 left-2 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-ink">
                        New upload
                      </span>
                      <button
                        type="button"
                        onClick={() => removeNewFile(index)}
                        className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-danger shadow-soft transition hover:bg-danger hover:text-white"
                        aria-label={`Remove new upload ${index + 1}`}
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <input
                  ref={fileInputRef}
                  id="listing-files"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  multiple
                  onChange={handleFiles}
                  className="sr-only"
                />
                <Button
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={totalImages >= MAX_IMAGES}
                >
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  Upload images
                </Button>
                <span className="text-xs text-muted">JPG, PNG, WebP or GIF · up to 5 MB each</span>
              </div>

              <div className="rounded-2xl border border-dashed border-line-strong bg-cream/40 p-4">
                <Label htmlFor="listing-image-url" hint="Optional">
                  Or add an image URL
                </Label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    id="listing-image-url"
                    value={urlInput}
                    onChange={(event) => setUrlInput(event.target.value)}
                    placeholder="https://example.com/photo.jpg"
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        addImageUrl();
                      }
                    }}
                  />
                  <Button variant="secondary" onClick={addImageUrl} disabled={totalImages >= MAX_IMAGES}>
                    <Link2 className="h-4 w-4" aria-hidden="true" />
                    Add URL
                  </Button>
                </div>
              </div>
            </CardBody>
          </Card>
        </div>

        <div className="space-y-5">
          <Card className="lg:sticky lg:top-24">
            <CardHeader title="Publish" description="Listings go live after admin approval." />
            <CardBody className="space-y-4">
              <ul className="space-y-2 text-xs leading-5 text-muted">
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden="true" />
                  New and edited listings are reviewed by an admin before appearing in search.
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden="true" />
                  Buyers pay through Stripe Checkout; the listing is marked sold once payment is verified.
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden="true" />
                  You can edit or remove a listing at any time before it sells.
                </li>
              </ul>
              <div className="flex flex-col gap-2 border-t border-line pt-4">
                <Button type="submit" size="lg" loading={submitting}>
                  <Save className="h-4 w-4" aria-hidden="true" />
                  {mode === "edit" ? "Save changes" : "Submit listing"}
                </Button>
                <Link href="/dashboard/seller/listings" className="inline-flex">
                  <Button variant="ghost" className="w-full" disabled={submitting}>
                    Cancel
                  </Button>
                </Link>
              </div>
            </CardBody>
          </Card>

          {mode === "edit" && existingListing && (
            <Card>
              <CardBody className="flex items-center gap-3 text-xs text-muted">
                <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                To remove this listing, go back to My Listings and use the delete action.
              </CardBody>
            </Card>
          )}
        </div>
      </div>
    </form>
  );
}
