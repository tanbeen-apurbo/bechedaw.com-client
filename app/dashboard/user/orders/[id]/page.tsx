"use client";

import { useParams } from "next/navigation";
import { OrderDetailView } from "@/components/dashboard/order-detail-view";

export default function UserOrderDetailPage() {
  const params = useParams();
  const orderId = String(params?.id ?? "");
  return <OrderDetailView orderId={orderId} backHref="/dashboard/user/orders" backLabel="Back to my orders" />;
}
