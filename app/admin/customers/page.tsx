import { Suspense } from "react";
import { CustomersAdmin } from "@/components/admin/CustomersAdmin";

export default function AdminCustomersPage() {
  return (
    <Suspense fallback={null}>
      <CustomersAdmin />
    </Suspense>
  );
}
