"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowUpRight, Pencil, Plus, Power, RefreshCw, Tags, Trash2 } from "lucide-react";
import { useToast } from "@/context/toast-context";
import { api, getErrorMessage, isApiError } from "@/lib/api";
import { formatNumber, resolveImageUrl } from "@/lib/format";
import type { Category } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, InlineAlert } from "@/components/ui/empty-state";
import { Input, Label, Select, Textarea } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";

interface CategoryFormState {
  name: string;
  description: string;
  image: string;
  isActive: boolean;
}

const EMPTY_FORM: CategoryFormState = { name: "", description: "", image: "", isActive: true };

export default function AdminCategoriesPage() {
  const { success, error: toastError } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState<CategoryFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleteNeedsReassign, setDeleteNeedsReassign] = useState(false);
  const [reassignTo, setReassignTo] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const { data } = await api.get<Category[]>("/categories?includeInactive=true");
      setCategories(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load categories."));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (category: Category) => {
    setEditing(category);
    setForm({
      name: category.name,
      description: category.description ?? "",
      image: category.image ?? "",
      isActive: category.isActive,
    });
    setFormError(null);
    setFormOpen(true);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (form.name.trim().length < 2) {
      setFormError("Category name must be at least 2 characters.");
      return;
    }
    if (form.name.trim().length > 60) {
      setFormError("Category name must be 60 characters or fewer.");
      return;
    }
    setFormError(null);
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        image: form.image.trim(),
        isActive: form.isActive,
      };
      if (editing) {
        const { data } = await api.patch<Category>(`/categories/${editing.id}`, payload);
        setCategories((current) => current.map((item) => (item.id === editing.id ? data : item)));
        success(`Category "${data.name}" updated.`);
      } else {
        const { data } = await api.post<Category>("/categories", payload);
        setCategories((current) =>
          [...current, data].sort((a, b) => a.name.localeCompare(b.name)),
        );
        success(`Category "${data.name}" created.`);
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(getErrorMessage(err, "Could not save this category."));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (category: Category) => {
    if (busyId) return;
    setBusyId(category.id);
    setActionError(null);
    try {
      const { data } = await api.patch<Category>(`/categories/${category.id}`, {
        isActive: !category.isActive,
      });
      setCategories((current) => current.map((item) => (item.id === category.id ? data : item)));
      success(`Category "${data.name}" ${data.isActive ? "activated" : "deactivated"}.`);
    } catch (err) {
      const message = getErrorMessage(err, "Could not update this category.");
      setActionError(message);
      toastError(message);
    } finally {
      setBusyId(null);
    }
  };

  const openDelete = (category: Category) => {
    setDeleteTarget(category);
    setDeleteNeedsReassign(false);
    setReassignTo("");
    setDeleteError(null);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    if (deleteNeedsReassign && !reassignTo) {
      setDeleteError("Choose a category to move this category's listings to.");
      return;
    }
    setBusyId(deleteTarget.id);
    setDeleteError(null);
    try {
      await api.delete(
        `/categories/${deleteTarget.id}`,
        deleteNeedsReassign && reassignTo ? { reassignTo } : undefined,
      );
      success(`Category "${deleteTarget.name}" deleted.`);
      setDeleteTarget(null);
      await load(true);
    } catch (err) {
      if (isApiError(err) && err.code === "CATEGORY_IN_USE") {
        setDeleteNeedsReassign(true);
        setDeleteError(err.message);
      } else {
        const message = getErrorMessage(err, "Could not delete this category.");
        setDeleteError(message);
        toastError(message);
      }
    } finally {
      setBusyId(null);
    }
  };

  const otherCategories = deleteTarget
    ? categories.filter((category) => category.id !== deleteTarget.id)
    : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          {categories.length > 0
            ? `${formatNumber(categories.length)} categor${categories.length === 1 ? "y" : "ies"} · ${categories.filter((category) => category.isActive).length} active`
            : "Organize marketplace listings into categories."}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void load()} loading={loading}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add category
          </Button>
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
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-56 w-full rounded-3xl" />
          ))}
        </div>
      ) : categories.length === 0 ? (
        <EmptyState
          icon={Tags}
          title="No categories yet"
          description="Create your first category so sellers can list items on the marketplace."
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add category
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {categories.map((category) => {
            const image = resolveImageUrl(category.image);
            const isBusy = busyId === category.id;
            return (
              <article
                key={category.id}
                className="flex flex-col overflow-hidden rounded-3xl border border-line bg-paper shadow-soft"
              >
                <div className="relative h-28 w-full overflow-hidden bg-cream">
                  {image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={image} alt={category.name} className="h-full w-full object-cover" />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-brand/40">
                      <Tags className="h-9 w-9" aria-hidden="true" />
                    </span>
                  )}
                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    <Badge tone={category.isActive ? "green" : "neutral"}>
                      {category.isActive ? "Active" : "Inactive"}
                    </Badge>
                    <Badge tone="outline" className="bg-white/90">
                      {formatNumber(category.listingCount ?? 0)} listing
                      {(category.listingCount ?? 0) === 1 ? "" : "s"}
                    </Badge>
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <h3 className="font-display text-base font-bold text-ink">{category.name}</h3>
                  <p className="mt-0.5 font-mono text-[11px] text-muted">/{category.slug}</p>
                  <p className="mt-2 line-clamp-2 flex-1 text-sm leading-6 text-muted">
                    {category.description || "No description provided."}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                    <Link
                      href={`/listings?category=${encodeURIComponent(category.slug)}`}
                      className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-brand/30 hover:text-brand"
                    >
                      View listings
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <Button size="sm" variant="outline" onClick={() => openEdit(category)} disabled={isBusy}>
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void toggleActive(category)}
                      loading={isBusy}
                    >
                      <Power className="h-3.5 w-3.5" aria-hidden="true" />
                      {category.isActive ? "Deactivate" : "Activate"}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-danger hover:bg-danger-soft"
                      onClick={() => openDelete(category)}
                      disabled={isBusy}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => {
          if (!saving) setFormOpen(false);
        }}
        title={editing ? "Edit category" : "Add category"}
        description={
          editing
            ? "Update how this category appears across the marketplace."
            : "Create a new category for sellers to list items in."
        }
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setFormOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="category-form" loading={saving}>
              {editing ? "Save changes" : "Create category"}
            </Button>
          </>
        }
      >
        <form id="category-form" onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="category-name" required hint={`${form.name.length}/60`}>
              Name
            </Label>
            <Input
              id="category-name"
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              placeholder="e.g. Mobile Phones"
              maxLength={60}
              invalid={Boolean(formError)}
              data-autofocus
            />
          </div>
          <div>
            <Label htmlFor="category-description" hint={`${form.description.length}/500`}>
              Description
            </Label>
            <Textarea
              id="category-description"
              value={form.description}
              onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
              placeholder="Short description shown to buyers browsing this category."
              maxLength={500}
            />
          </div>
          <div>
            <Label htmlFor="category-image" hint="Optional">
              Image URL
            </Label>
            <Input
              id="category-image"
              value={form.image}
              onChange={(event) => setForm((current) => ({ ...current, image: event.target.value }))}
              placeholder="https://… or /uploads/…"
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-cream/50 px-3.5 py-3 text-sm font-medium text-ink">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(event) => setForm((current) => ({ ...current, isActive: event.target.checked }))}
              className="h-4 w-4 accent-[#0f6b4f]"
            />
            Active — visible to sellers when creating listings
          </label>
          {formError && <InlineAlert tone="error">{formError}</InlineAlert>}
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!busyId) setDeleteTarget(null);
        }}
        title={deleteNeedsReassign ? "Reassign listings and delete" : "Delete category"}
        description={
          deleteTarget
            ? deleteNeedsReassign
              ? `"${deleteTarget.name}" still has listings. Choose another category to move them to before deleting.`
              : `Delete "${deleteTarget.name}"? This cannot be undone.`
            : undefined
        }
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={Boolean(busyId)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => void handleDelete()}
              loading={Boolean(deleteTarget && busyId === deleteTarget.id)}
              disabled={deleteNeedsReassign && !reassignTo}
            >
              {deleteNeedsReassign ? "Reassign & delete" : "Delete category"}
            </Button>
          </>
        }
      >
        {deleteNeedsReassign && (
          <div className="space-y-2">
            <Label htmlFor="reassign-category" required>
              Move existing listings to
            </Label>
            <Select
              id="reassign-category"
              value={reassignTo}
              onChange={(event) => {
                setReassignTo(event.target.value);
                setDeleteError(null);
              }}
              data-autofocus
            >
              <option value="">Select a category…</option>
              {otherCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                  {category.isActive ? "" : " (inactive)"}
                </option>
              ))}
            </Select>
          </div>
        )}
        {deleteError && (
          <div className="mt-3">
            <InlineAlert tone={deleteNeedsReassign ? "warning" : "error"}>{deleteError}</InlineAlert>
          </div>
        )}
      </Modal>
    </div>
  );
}
