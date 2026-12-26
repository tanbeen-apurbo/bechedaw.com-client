"use client";

import { useParams } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { OrderDetailView } from "@/components/dashboard/order-detail-view";

function orderBackTarget(role: string | undefined): { href: string; label: string } {
  if (role === "admin") return { href: "/dashboard/admin/orders", label: "Back to all orders" };
  if (role === "seller") return { href: "/dashboard/seller/sales", label: "Back to sales" };
  return { href: "/dashboard/user/orders", label: "Back to my orders" };
}

export default function SharedOrderDetailPage() {
  const params = useParams();
  const orderId = String(params?.id ?? "");
  const { user } = useAuth();
  const back = orderBackTarget(user?.role);

  return (
    <DashboardShell role={user?.role ?? "user"}>
      <OrderDetailView orderId={orderId} backHref={back.href} backLabel={back.label} />
    </DashboardShell>
  );
}
