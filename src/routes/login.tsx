import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/features/auth/components/login-page";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign In — FeeDesk" },
      { name: "description", content: "Sign in to FeeDesk School Fee Management." },
      { property: "og:title", content: "Sign In — FeeDesk" },
    ],
  }),
  component: LoginPage,
});
