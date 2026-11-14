import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Pencil, Phone, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/shared/ui/data-table";
import { StatusBadge } from "@/shared/ui/status-badge";
import { ErrorState, TableSkeleton } from "@/shared/ui/states";
import { formatDate, formatPKR, initials, monthLabel, monthTotals } from "@/shared/lib/fee-utils";
import { useVouchers } from "@/features/vouchers/hooks";
import { PaymentDialog } from "@/features/payments/components/payment-dialog";
import { useStudent } from "../hooks";
import { StudentFormDialog } from "./student-form-dialog";

export function StudentDetailPage({ id }: { id: string }) {
  const sq = useStudent(id);
  const vq = useVouchers();
  const [edit, setEdit] = useState(false);
  const [collect, setCollect] = useState<string | null>(null);
  if (sq.isLoading) return <TableSkeleton />;
  if (sq.error) return <ErrorState error={sq.error} onRetry={sq.refetch} />;
  const s = sq.data;
  if (!s)
    return (
      <div className="surface mx-auto max-w-md p-10 text-center">
        <p className="font-semibold">Student not found</p>
        <Button asChild variant="outline" className="mt-4">
          <Link to="/students">Back to students</Link>
        </Button>
      </div>
    );
  const history = (vq.data ?? [])
    .filter((v) => v.studentId === id)
    .sort((a, b) => b.month.localeCompare(a.month));
  const t = monthTotals(history);

  return (
    <div className="space-y-6">
      <Link
        to="/students"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> All students
      </Link>
      <div className="surface flex flex-wrap items-center gap-5 p-6">
        <span className="grid size-16 place-items-center rounded-2xl bg-gradient-primary font-display text-xl font-semibold text-primary-foreground shadow-raised">
          {initials(s.fullName)}
        </span>
        <div className="flex-1">
          <h2 className="text-xl font-semibold">{s.fullName}</h2>
          <p className="text-sm text-muted-foreground">
            {s.rollNumber} · {s.classSection} · {formatPKR(s.monthlyFee)}/month
          </p>
          <div className="mt-2 flex flex-wrap gap-4 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <User className="size-4" />
              {s.guardianName}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Phone className="size-4" />
              {s.guardianContact}
            </span>
          </div>
        </div>
        <div className="flex gap-6 text-right">
          <div>
            <p className="text-xs text-muted-foreground">Total paid</p>
            <p className="font-display text-lg font-semibold tabular text-success">
              {formatPKR(t.collected)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Outstanding</p>
            <p className="font-display text-lg font-semibold tabular text-danger">
              {formatPKR(t.pending)}
            </p>
          </div>
        </div>
        <Button variant="outline" onClick={() => setEdit(true)}>
          <Pencil /> Edit
        </Button>
      </div>
      <h3 className="font-semibold">Fee History</h3>
      <DataTable
        loading={vq.isLoading}
        rows={history}
        rowKey={(v) => v.id}
        empty="No vouchers generated yet"
        columns={[
          {
            header: "Month",
            cell: (v) => <span className="font-medium">{monthLabel(v.month)}</span>,
          },
          {
            header: "Voucher No.",
            cell: (v) => <span className="text-muted-foreground">{v.voucherNo}</span>,
          },
          { header: "Amount", cell: (v) => <span className="tabular">{formatPKR(v.amount)}</span> },
          {
            header: "Paid",
            cell: (v) => <span className="tabular">{formatPKR(v.paidAmount)}</span>,
          },
          {
            header: "Balance",
            cell: (v) => <span className="tabular">{formatPKR(v.remainingBalance)}</span>,
          },
          { header: "Due Date", cell: (v) => formatDate(v.dueDate) },
          { header: "Status", cell: (v) => <StatusBadge status={v.status} /> },
          {
            header: "",
            className: "text-right",
            cell: (v) =>
              v.remainingBalance > 0 ? (
                <Button size="sm" onClick={() => setCollect(v.id)}>
                  Collect
                </Button>
              ) : null,
          },
        ]}
      />
      <StudentFormDialog open={edit} onOpenChange={setEdit} student={s} />
      <PaymentDialog voucherId={collect} onClose={() => setCollect(null)} />
    </div>
  );
}
