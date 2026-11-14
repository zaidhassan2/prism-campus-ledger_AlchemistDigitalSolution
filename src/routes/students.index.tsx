import { createFileRoute } from "@tanstack/react-router";
import { StudentsPage } from "@/features/students/components/students-page";

export const Route = createFileRoute("/students/")({
  head: () => ({
    meta: [
      { title: "Students — FeeDesk" },
      { name: "description", content: "Manage student records, classes and monthly fees." },
      { property: "og:title", content: "Students — FeeDesk" },
      { property: "og:description", content: "Manage student records, classes and monthly fees." },
    ],
  }),
  component: StudentsPage,
});
