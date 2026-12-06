import ProductForm from "@/components/admin/ProductForm";
import { PageHeader } from "@/components/admin/ui";

export const metadata = { title: "New product" };

export default function NewProductPage() {
  return (
    <div>
      <PageHeader back={{ href: "/admin/products", label: "Products" }} title="New product" />
      <ProductForm />
    </div>
  );
}
