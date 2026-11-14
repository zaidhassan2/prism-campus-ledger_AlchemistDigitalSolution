import { createFileRoute } from "@tanstack/react-router";
import { DashboardPage } from "@/features/dashboard/components/dashboard-page";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — FeeDesk" },
      {
        name: "description",
        content: "Monthly fee collection overview, defaulters and recent payments.",
      },
      { property: "og:title", content: "Dashboard — FeeDesk" },
      { property: "og:type", content: "website" },
      {
        property: "og:description",
        content: "Monthly fee collection overview, defaulters and recent payments.",
      },
    ],
  }),
  component: DashboardPage,
});
