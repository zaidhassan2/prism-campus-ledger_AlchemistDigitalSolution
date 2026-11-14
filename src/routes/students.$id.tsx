import { createFileRoute } from "@tanstack/react-router";
import { StudentDetailPage } from "@/features/students/components/student-detail-page";

export const Route = createFileRoute("/students/$id")({
  head: () => ({
    meta: [
      { title: "Student Profile — FeeDesk" },
      { name: "description", content: "Student profile and month-by-month fee history." },
      { property: "og:title", content: "Student Profile — FeeDesk" },
      { property: "og:description", content: "Student profile and month-by-month fee history." },
    ],
  }),
  component: Detail,
});

function Detail() {
  const { id } = Route.useParams();
  return <StudentDetailPage id={id} />;
}
