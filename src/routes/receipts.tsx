import { createFileRoute } from "@tanstack/react-router";
import { ReceiptsPage } from "@/features/receipts/components/receipts-page";

export const Route = createFileRoute("/receipts")({
  head: () => ({
    meta: [
      { title: "Reports & Receipts — FeeDesk" },
      { name: "description", content: "Print fee receipts and challans." },
      { property: "og:title", content: "Reports & Receipts — FeeDesk" },
      { property: "og:description", content: "Print fee receipts and challans." },
    ],
  }),
  component: ReceiptsPage,
});
