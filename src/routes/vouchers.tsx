import { createFileRoute } from "@tanstack/react-router";
import { VouchersPage } from "@/features/vouchers/components/vouchers-page";

export const Route = createFileRoute("/vouchers")({
  head: () => ({
    meta: [
      { title: "Fee Vouchers — FeeDesk" },
      { name: "description", content: "Generate and track monthly fee vouchers." },
      { property: "og:title", content: "Fee Vouchers — FeeDesk" },
      { property: "og:description", content: "Generate and track monthly fee vouchers." },
    ],
  }),
  component: VouchersPage,
});
