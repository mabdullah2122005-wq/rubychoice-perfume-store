import { PageHeader, Panel } from "@/components/admin/ui";
import BulkShipForm from "@/components/admin/BulkShipForm";
import { requireArea } from "@/lib/staff";
import { whatsappConfigured } from "@/lib/whatsapp-config";

export const metadata = { title: "Add tracking numbers" };

export default async function BulkShipPage() {
  await requireArea("orders");
  return (
    <div>
      <PageHeader
        back={{ href: "/admin/orders", label: "Orders" }}
        title="Add tracking numbers"
        subtitle={`Booked parcels with the courier? Paste the numbers here: each order is marked shipped and the customer gets an email${
          whatsappConfigured() ? " and a WhatsApp message" : ""
        } with the tracking number.`}
      />
      <Panel>
        <BulkShipForm />
      </Panel>
    </div>
  );
}
