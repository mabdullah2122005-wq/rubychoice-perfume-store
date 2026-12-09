import ProductForm from "@/components/admin/ProductForm";
import { PageHeader } from "@/components/admin/ui";
import { can, requireArea } from "@/lib/staff";

export const metadata = { title: "New product" };

export default async function NewProductPage() {
  const user = await requireArea("products");
  return (
    <div>
      <PageHeader back={{ href: "/admin/products", label: "Products" }} title="New product" />
      <ProductForm canSeeCost={can(user, "finance")} />
    </div>
  );
}
