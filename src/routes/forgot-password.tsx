import { createFileRoute } from "@tanstack/react-router";
import { ForgotPasswordPage } from "@/features/auth/components/forgot-password-page";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Forgot Password — FeeDesk" },
      { name: "description", content: "Reset your FeeDesk account password." },
      { property: "og:title", content: "Forgot Password — FeeDesk" },
    ],
  }),
  component: ForgotPasswordPage,
});
