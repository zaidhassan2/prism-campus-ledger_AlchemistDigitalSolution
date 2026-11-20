import { useMemo, useState } from "react";
import { FilePlus2, Printer, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/shared/ui/data-table";
import { NativeSelect, PageHeader } from "@/shared/ui/form";
import { StatusBadge } from "@/shared/ui/status-badge";
import { useSelectedMonth } from "@/shared/lib/month-context";
import { useClassSections } from "@/features/students/hooks";
import { formatDate, formatPKR, monthLabel } from "@/shared/lib/fee-utils";
import type { Voucher } from "@/shared/lib/types";
import { PaymentDialog } from "@/features/payments/components/payment-dialog";
import { PrintDialog } from "@/features/receipts/components/print-dialog";
import { useMonths, useVouchers } from "../hooks";
import { GenerateVouchersDialog } from "./generate-dialog";

export function VouchersPage() {
  const { month: globalMonth } = useSelectedMonth();
  const { data, isLoading, error, refetch } = useVouchers();
  const { data: months = [] } = useMonths();
  const classSections = useClassSections();
  const [q, setQ] = useState("");
  const [cls, setCls] = useState("");
  const [pay, setPay] = useState<"all" | "paid" | "unpaid">("all");
  const [month, setMonth] = useState<string>("");
  const [gen, setGen] = useState(false);
  const [collect, setCollect] = useState<string | null>(null);
  const [challan, setChallan] = useState<Voucher | null>(null);
  const m = month || globalMonth;

  const rows = useMemo(
    () =>
      data?.filter(
        (v) =>
          (m === "all" || v.month === m) &&
          (!cls || v.student.classSection === cls) &&
          (pay === "all" || (pay === "paid" ? v.status === "Paid" : v.status !== "Paid")) &&
          (v.student.fullName.toLowerCase().includes(q.toLowerCase()) ||
            v.voucherNo.toLowerCase().includes(q.toLowerCase()) ||
            v.student.rollNumber.toLowerCase().includes(q.toLowerCase())),
      ),
    [data, m, cls, pay, q],
  );

  return (
    <div>
      <PageHeader
        title="Fee Vouchers"
        subtitle={m === "all" ? "All months" : monthLabel(m)}
        actions={
          <Button onClick={() => setGen(true)}>
            <FilePlus2 /> Generate Monthly Vouchers
          </Button>
        }
      />
      <div className="mb-4 flex flex-wrap gap-2.5 sm:gap-3">
        <div className="relative min-w-full sm:min-w-60 flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="bg-card pl-9"
            placeholder="Search student, roll or voucher no."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <NativeSelect
          aria-label="Month"
          className="w-[calc(50%-0.35rem)] sm:w-auto sm:flex-1 md:w-44"
          value={m}
          onChange={(e) => setMonth(e.target.value)}
        >
          <option value="all">All months</option>
          {months.map((x) => (
            <option key={x} value={x}>
              {monthLabel(x)}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="Class"
          className="w-[calc(50%-0.35rem)] sm:w-auto sm:flex-1 md:w-36"
          value={cls}
          onChange={(e) => setCls(e.target.value)}
        >
          <option value="">All classes</option>
          {classSections.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="Payment status"
          className="w-full sm:w-auto sm:flex-1 md:w-32"
          value={pay}
          onChange={(e) => setPay(e.target.value as typeof pay)}
        >
          <option value="all">All</option>
          <option value="paid">Paid</option>
          <option value="unpaid">Unpaid</option>
        </NativeSelect>
      </div>
      <DataTable
        loading={isLoading}
        error={error}
        onRetry={refetch}
        rows={rows}
        rowKey={(v) => v.id}
        empty="No vouchers match these filters"
        columns={[
          {
            header: "Voucher No.",
            cell: (v) => <span className="font-medium">{v.voucherNo}</span>,
          },
          {
            header: "Student",
            cell: (v) => (
              <div>
                <p className="font-medium">{v.student.fullName}</p>
                <p className="text-xs text-muted-foreground">{v.student.rollNumber}</p>
              </div>
            ),
          },
          { header: "Class / Section", cell: (v) => v.student.classSection },
          { header: "Month", cell: (v) => monthLabel(v.month) },
          { header: "Amount", cell: (v) => <span className="tabular">{formatPKR(v.amount)}</span> },
          {
            header: "Paid",
            cell: (v) => <span className="tabular">{formatPKR(v.paidAmount)}</span>,
          },
          {
            header: "Remaining",
            cell: (v) => (
              <span className="tabular font-medium">{formatPKR(v.remainingBalance)}</span>
            ),
          },
          {
            header: "Due Date",
            cell: (v) => <span className="text-muted-foreground">{formatDate(v.dueDate)}</span>,
          },
          { header: "Status", cell: (v) => <StatusBadge status={v.status} /> },
          {
            header: "",
            className: "text-right",
            cell: (v) => (
              <div className="flex justify-end gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Print challan"
                  onClick={() => setChallan(v)}
                >
                  <Printer />
                </Button>
                {v.remainingBalance > 0 && (
                  <Button size="sm" onClick={() => setCollect(v.id)}>
                    Collect
                  </Button>
                )}
              </div>
            ),
          },
        ]}
      />
      <GenerateVouchersDialog open={gen} onOpenChange={setGen} defaultMonth={globalMonth} />
      <PaymentDialog voucherId={collect} onClose={() => setCollect(null)} />
      <PrintDialog
        open={!!challan}
        onOpenChange={(o) => !o && setChallan(null)}
        voucher={challan}
      />
    </div>
  );
}
