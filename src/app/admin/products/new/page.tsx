import ProductForm from "@/components/admin/ProductForm";
import { PageHeader } from "@/components/admin/ui";
import { requireArea } from "@/lib/staff";

export const metadata = { title: "New product" };

export default async function NewProductPage() {
  await requireArea("products");
  return (
    <div>
      <PageHeader back={{ href: "/admin/products", label: "Products" }} title="New product" />
      <ProductForm />
    </div>
  );
}
