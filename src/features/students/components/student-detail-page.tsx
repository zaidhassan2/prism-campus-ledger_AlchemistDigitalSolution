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
      <div className="surface flex flex-wrap items-center gap-4 sm:gap-5 p-4 sm:p-6">
        <span className="grid size-14 sm:size-16 shrink-0 place-items-center rounded-2xl bg-gradient-primary font-display text-lg sm:text-xl font-semibold text-primary-foreground shadow-raised">
          {initials(s.fullName)}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg sm:text-xl font-semibold truncate">{s.fullName}</h2>
          <p className="text-xs sm:text-sm text-muted-foreground truncate">
            {s.rollNumber} · {s.classSection} · {formatPKR(s.monthlyFee)}/month
          </p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs sm:text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <User className="size-3.5 sm:size-4 shrink-0" />
              <span className="truncate">{s.guardianName}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Phone className="size-3.5 sm:size-4 shrink-0" />
              <span className="tabular">{s.guardianContact}</span>
            </span>
          </div>
        </div>
        <div className="flex w-full sm:w-auto items-center justify-between sm:justify-end gap-4 sm:gap-6 border-t sm:border-0 pt-3 sm:pt-0 text-left sm:text-right">
          <div>
            <p className="text-xs text-muted-foreground">Total paid</p>
            <p className="font-display text-base sm:text-lg font-semibold tabular text-success">
              {formatPKR(t.collected)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Outstanding</p>
            <p className="font-display text-base sm:text-lg font-semibold tabular text-danger">
              {formatPKR(t.pending)}
            </p>
          </div>
          <Button variant="outline" size="sm" className="sm:size-default" onClick={() => setEdit(true)}>
            <Pencil className="size-3.5 sm:size-4" /> Edit
          </Button>
        </div>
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
