import { Suspense } from "react";
import { ProductsAdmin } from "@/components/admin/ProductsAdmin";

export default function AdminProductsPage() {
  return (
    <Suspense fallback={null}>
      <ProductsAdmin />
    </Suspense>
  );
}
