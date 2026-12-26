"use client";

import { MyOrdersView } from "@/components/dashboard/my-orders-view";

export default function SellerPurchasesPage() {
  return <MyOrdersView detailBase="/dashboard/seller/purchases" />;
}
