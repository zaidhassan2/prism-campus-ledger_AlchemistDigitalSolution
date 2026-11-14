import { createFileRoute } from "@tanstack/react-router";
import { PaymentsPage } from "@/features/payments/components/payments-page";

export const Route = createFileRoute("/payments")({
  head: () => ({
    meta: [
      { title: "Payments — FeeDesk" },
      { name: "description", content: "History of all fee payments with filters." },
      { property: "og:title", content: "Payments — FeeDesk" },
      { property: "og:description", content: "History of all fee payments with filters." },
    ],
  }),
  component: PaymentsPage,
});
