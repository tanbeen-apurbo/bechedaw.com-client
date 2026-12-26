"use client";

import { useParams } from "next/navigation";
import { ListingForm } from "@/components/dashboard/listing-form";

export default function EditListingPage() {
  const params = useParams();
  const listingId = String(params?.id ?? "");
  return <ListingForm mode="edit" listingId={listingId} />;
}
