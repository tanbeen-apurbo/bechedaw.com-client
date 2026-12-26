"use client";

import { useParams } from "next/navigation";
import { OrderDetailView } from "@/components/dashboard/order-detail-view";

export default function SellerPurchaseDetailPage() {
  const params = useParams<{ id: string }>();
  const id = typeof params?.id === "string" ? params.id : "";
  return <OrderDetailView orderId={id} backHref="/dashboard/seller/purchases" backLabel="Back to purchases" />;
}
