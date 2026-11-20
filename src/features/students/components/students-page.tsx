import { Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Eye, Pencil, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/shared/ui/data-table";
import { NativeSelect, PageHeader } from "@/shared/ui/form";
import { formatPKR } from "@/shared/lib/fee-utils";
import type { Student } from "@/shared/lib/types";
import { useClassSections, useStudents } from "../hooks";
import { StudentFormDialog } from "./student-form-dialog";

export function StudentsPage() {
  const { data, isLoading, error, refetch } = useStudents();
  const classSections = useClassSections();
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const [cls, setCls] = useState("");
  const [edit, setEdit] = useState<Student | null>(null);
  const [open, setOpen] = useState(false);
  const rows = useMemo(
    () =>
      data?.filter(
        (s) =>
          (!cls || s.classSection === cls) &&
          (s.fullName.toLowerCase().includes(q.toLowerCase()) ||
            s.rollNumber.toLowerCase().includes(q.toLowerCase())),
      ),
    [data, q, cls],
  );

  return (
    <div>
      <PageHeader
        title="Students"
        subtitle={`${data?.length ?? "–"} enrolled students`}
        actions={
          <Button
            onClick={() => {
              setEdit(null);
              setOpen(true);
            }}
          >
            <Plus /> Add Student
          </Button>
        }
      />
      <div className="mb-4 flex flex-wrap gap-2.5 sm:gap-3">
        <div className="relative min-w-full sm:min-w-60 flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="bg-card pl-9"
            placeholder="Search by name or roll number"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <NativeSelect
          className="w-full sm:w-48"
          value={cls}
          onChange={(e) => setCls(e.target.value)}
          aria-label="Class filter"
        >
          <option value="">All classes</option>
          {classSections.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </NativeSelect>
      </div>
      <DataTable
        loading={isLoading}
        error={error}
        onRetry={refetch}
        rows={rows}
        rowKey={(r) => r.id}
        empty="No students match your search"
        onRowClick={(s) => nav({ to: "/students/$id", params: { id: s.id } })}
        columns={[
          { header: "Full Name", cell: (s) => <span className="font-medium">{s.fullName}</span> },
          {
            header: "Roll No.",
            cell: (s) => <span className="text-muted-foreground">{s.rollNumber}</span>,
          },
          { header: "Class / Section", cell: (s) => s.classSection },
          {
            header: "Monthly Fee",
            cell: (s) => <span className="tabular">{formatPKR(s.monthlyFee)}</span>,
          },
          {
            header: "Guardian Contact",
            cell: (s) => <span className="tabular text-muted-foreground">{s.guardianContact}</span>,
          },
          {
            header: "Actions",
            className: "text-right",
            cell: (s) => (
              <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                <Button asChild variant="ghost" size="icon" aria-label="View">
                  <Link to="/students/$id" params={{ id: s.id }}>
                    <Eye />
                  </Link>
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Edit"
                  onClick={() => {
                    setEdit(s);
                    setOpen(true);
                  }}
                >
                  <Pencil />
                </Button>
              </div>
            ),
          },
        ]}
      />
      <StudentFormDialog open={open} onOpenChange={setOpen} student={edit} />
    </div>
  );
}
