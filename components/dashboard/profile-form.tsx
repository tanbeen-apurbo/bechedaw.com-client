"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Camera, Save, Trash2, UserCog } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/context/toast-context";
import { api, getErrorMessage } from "@/lib/api";
import { formatDate, roleLabel, sellerStatusLabel, sellerStatusTone, roleTone } from "@/lib/format";
import type { User, UserRole } from "@/lib/types";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { InlineAlert } from "@/components/ui/empty-state";
import { FieldError, Input, Label, Textarea } from "@/components/ui/field";

export function ProfileForm({ role }: { role: UserRole }) {
  const { user, setUser } = useAuth();
  const { success } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [address, setAddress] = useState(user?.address ?? "");
  const [profileImageUrl, setProfileImageUrl] = useState(user?.profileImage ?? "");
  const [imageTouched, setImageTouched] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [businessName, setBusinessName] = useState(user?.businessName ?? "");
  const [businessDescription, setBusinessDescription] = useState(user?.businessDescription ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name ?? "");
    setPhone(user.phone ?? "");
    setAddress(user.address ?? "");
    setProfileImageUrl(user.profileImage ?? "");
    setBusinessName(user.businessName ?? "");
    setBusinessDescription(user.businessDescription ?? "");
    setImageTouched(false);
    setFile(null);
    setPreviewUrl(null);
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] ?? null;
    if (selected && selected.size > 5 * 1024 * 1024) {
      setFormError("Profile photo must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }
    setFormError(null);
    setFile(selected);
    if (selected) setImageTouched(true);
  };

  const removePhoto = () => {
    setFile(null);
    setProfileImageUrl("");
    setImageTouched(true);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = "Name must be at least 2 characters.";
    if (phone.trim() && !/^[+\d][\d\s-]{5,24}$/.test(phone.trim())) {
      next.phone = "Enter a valid phone number (e.g. +8801712345678).";
    }
    if (profileImageUrl.trim() && !/^https?:\/\//i.test(profileImageUrl.trim()) && !profileImageUrl.trim().startsWith("/uploads/")) {
      next.profileImage = "Enter a full image URL starting with http(s):// or upload a file.";
    }
    if (role === "seller" && businessName.trim().length < 2) {
      next.businessName = "Business name must be at least 2 characters.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    if (!validate()) return;
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("name", name.trim());
      formData.append("phone", phone.trim());
      formData.append("address", address.trim());
      if (file) formData.append("profileImage", file);
      else if (imageTouched) formData.append("profileImage", profileImageUrl.trim());
      if (role === "seller") {
        formData.append("businessName", businessName.trim());
        formData.append("businessDescription", businessDescription.trim());
      }
      const { data } = await api.patch<User>("/users/me", formData);
      setUser(data);
      setFile(null);
      setImageTouched(false);
      success("Profile updated successfully.");
    } catch (err) {
      setFormError(getErrorMessage(err, "Could not update your profile."));
    } finally {
      setSaving(false);
    }
  };

  const previewSrc = previewUrl ?? (profileImageUrl.trim() || null);

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <Card className="lg:col-span-1">
        <CardHeader title="Account" description="Your account details and role." />
        <CardBody className="space-y-4">
          <div className="flex flex-col items-center text-center">
            <Avatar src={previewSrc} name={name || user?.name} size="xl" />
            <p className="mt-3 font-display text-lg font-bold text-ink">{user?.name}</p>
            <p className="text-sm text-muted">{user?.email}</p>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
              <Badge tone={roleTone(user?.role)}>{roleLabel(user?.role)}</Badge>
              {user?.role === "seller" && (
                <Badge tone={sellerStatusTone(user.sellerStatus)}>{sellerStatusLabel(user.sellerStatus)}</Badge>
              )}
              {user?.isBanned && <Badge tone="red">Suspended</Badge>}
            </div>
          </div>
          <dl className="space-y-2 rounded-2xl bg-cream/60 p-4 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Member since</dt>
              <dd className="font-medium text-ink">{formatDate(user?.createdAt)}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Wishlist items</dt>
              <dd className="font-medium text-ink">{user?.wishlistCount ?? 0}</dd>
            </div>
          </dl>
          <p className="flex items-start gap-2 rounded-2xl bg-brand-soft/60 p-3 text-xs leading-5 text-brand-dark">
            <UserCog className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            Your email address is used to sign in and cannot be changed here.
          </p>
        </CardBody>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader title="Personal information" description="Keep your contact details up to date for smooth deliveries." />
        <CardBody>
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {formError && <InlineAlert tone="error">{formError}</InlineAlert>}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="profile-name" required>
                  Full name
                </Label>
                <Input
                  id="profile-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  invalid={Boolean(errors.name)}
                  autoComplete="name"
                  maxLength={80}
                />
                <FieldError>{errors.name}</FieldError>
              </div>
              <div>
                <Label htmlFor="profile-phone">Phone number</Label>
                <Input
                  id="profile-phone"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  invalid={Boolean(errors.phone)}
                  placeholder="+8801712345678"
                  autoComplete="tel"
                  maxLength={30}
                />
                <FieldError>{errors.phone}</FieldError>
              </div>
            </div>

            <div>
              <Label htmlFor="profile-address">Address</Label>
              <Textarea
                id="profile-address"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="House, road, area, city"
                maxLength={300}
                autoComplete="street-address"
              />
            </div>

            <div className="space-y-3 rounded-2xl border border-line bg-cream/40 p-4">
              <Label htmlFor="profile-photo">Profile photo</Label>
              <div className="flex flex-wrap items-center gap-3">
                <input
                  ref={fileInputRef}
                  id="profile-photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleFileChange}
                  className="sr-only"
                />
                <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  Upload photo
                </Button>
                {(previewSrc || file) && (
                  <Button variant="ghost" size="sm" onClick={removePhoto} className="text-danger hover:bg-danger-soft">
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Remove photo
                  </Button>
                )}
                <span className="text-xs text-muted">JPG, PNG, WebP or GIF · up to 5 MB</span>
              </div>
              <div>
                <Label htmlFor="profile-image-url" hint="Optional">
                  Or paste an image URL
                </Label>
                <Input
                  id="profile-image-url"
                  value={profileImageUrl}
                  onChange={(event) => {
                    setProfileImageUrl(event.target.value);
                    setImageTouched(true);
                    setFile(null);
                  }}
                  placeholder="https://example.com/photo.jpg"
                  invalid={Boolean(errors.profileImage)}
                />
                <FieldError>{errors.profileImage}</FieldError>
              </div>
            </div>

            {role === "seller" && (
              <div className="space-y-4 rounded-2xl border border-line bg-brand-soft/30 p-4">
                <div>
                  <h3 className="font-display text-sm font-bold text-ink">Business information</h3>
                  <p className="text-xs text-muted">Shown to buyers on your listings and reviews.</p>
                </div>
                <div>
                  <Label htmlFor="profile-business-name" required>
                    Business name
                  </Label>
                  <Input
                    id="profile-business-name"
                    value={businessName}
                    onChange={(event) => setBusinessName(event.target.value)}
                    invalid={Boolean(errors.businessName)}
                    maxLength={100}
                  />
                  <FieldError>{errors.businessName}</FieldError>
                </div>
                <div>
                  <Label htmlFor="profile-business-description">Business description</Label>
                  <Textarea
                    id="profile-business-description"
                    value={businessDescription}
                    onChange={(event) => setBusinessDescription(event.target.value)}
                    placeholder="Tell buyers what you sell and how you work…"
                    maxLength={1200}
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end border-t border-line pt-4">
              <Button type="submit" loading={saving}>
                <Save className="h-4 w-4" aria-hidden="true" />
                Save changes
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
