import { Suspense } from "react";
import { OrdersAdmin } from "@/components/admin/OrdersAdmin";

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={null}>
      <OrdersAdmin />
    </Suspense>
  );
}
