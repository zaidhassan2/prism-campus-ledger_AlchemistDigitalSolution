import { createFileRoute } from "@tanstack/react-router";
import { ProfilePage } from "@/features/auth/components/profile-page";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Profile & Settings — FeeDesk" },
      { name: "description", content: "View staff profile and change password." },
      { property: "og:title", content: "Profile & Settings — FeeDesk" },
    ],
  }),
  component: ProfilePage,
});
