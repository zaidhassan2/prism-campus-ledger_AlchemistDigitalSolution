import { useMemo, useState } from "react";
import { Printer, Search, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/shared/ui/data-table";
import { PageHeader } from "@/shared/ui/form";
import { StatusBadge } from "@/shared/ui/status-badge";
import { PaymentMethodBadge } from "@/shared/ui/payment-method";
import { formatDate, formatPKR, monthLabel } from "@/shared/lib/fee-utils";
import type { Payment, Voucher } from "@/shared/lib/types";
import { usePayments } from "@/features/payments/hooks";
import { useVouchers } from "@/features/vouchers/hooks";
import { PrintDialog } from "./print-dialog";

export function ReceiptsPage() {
  const [tab, setTab] = useState<"receipt" | "challan">("receipt");
  const [q, setQ] = useState("");
  const [activeReceipt, setActiveReceipt] = useState<Payment | null>(null);
  const [activeChallan, setActiveChallan] = useState<Voucher | null>(null);

  const pq = usePayments();
  const vq = useVouchers();

  const receipts = useMemo(() => {
    const ql = q.toLowerCase();
    return (pq.data ?? []).filter(
      (p) =>
        p.receiptNo.toLowerCase().includes(ql) ||
        p.student.fullName.toLowerCase().includes(ql) ||
        p.student.rollNumber.toLowerCase().includes(ql) ||
        p.student.classSection.toLowerCase().includes(ql),
    );
  }, [pq.data, q]);

  const challans = useMemo(() => {
    const ql = q.toLowerCase();
    return (vq.data ?? []).filter(
      (v) =>
        v.remainingBalance > 0 &&
        (v.voucherNo.toLowerCase().includes(ql) ||
          v.student.fullName.toLowerCase().includes(ql) ||
          v.student.rollNumber.toLowerCase().includes(ql) ||
          v.student.classSection.toLowerCase().includes(ql)),
    );
  }, [vq.data, q]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Reports & Receipts"
        subtitle={
          tab === "receipt"
            ? `${receipts.length} recent receipts available to view or print`
            : `${challans.length} unpaid challans ready for collection or print`
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex w-full sm:w-auto rounded-lg border bg-muted p-1 text-sm font-medium">
          <button
            type="button"
            onClick={() => {
              setTab("receipt");
              setQ("");
            }}
            className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              tab === "receipt"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Printer className="size-3.5" />
            <span>Recent Receipts</span>
            <span className="opacity-75">({pq.data?.length ?? 0})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("challan");
              setQ("");
            }}
            className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              tab === "challan"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <FileText className="size-3.5" />
            <span>Unpaid Challans</span>
            <span className="opacity-75">({challans.length})</span>
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="bg-card pl-9 text-sm"
            placeholder={
              tab === "receipt"
                ? "Search receipt, student or class…"
                : "Search voucher, student or class…"
            }
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>

      {tab === "receipt" ? (
        <DataTable
          loading={pq.isLoading}
          error={pq.error}
          onRetry={pq.refetch}
          rows={receipts}
          rowKey={(p) => p.id}
          empty="No receipts found matching your search"
          pageSize={10}
          columns={[
            {
              header: "Receipt No.",
              cell: (p) => (
                <span className="font-medium font-mono text-xs md:text-sm">{p.receiptNo}</span>
              ),
            },
            {
              header: "Student",
              cell: (p) => (
                <div>
                  <p className="font-medium">{p.student.fullName}</p>
                  <p className="text-xs text-muted-foreground">
                    {p.student.rollNumber} · {p.student.classSection}
                  </p>
                </div>
              ),
            },
            {
              header: "Voucher Month",
              cell: (p) => monthLabel(p.voucher.month),
            },
            {
              header: "Amount Paid",
              cell: (p) => (
                <span className="tabular font-medium text-success">{formatPKR(p.amount)}</span>
              ),
            },
            {
              header: "Method",
              cell: (p) => <PaymentMethodBadge method={p.paymentMethod} />,
            },
            {
              header: "Payment Date",
              cell: (p) => (
                <span className="text-muted-foreground">{formatDate(p.paymentDate)}</span>
              ),
            },
            {
              header: "Action",
              className: "text-right",
              cell: (p) => (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setActiveReceipt(p)}
                  className="gap-1.5"
                >
                  <Printer className="size-3.5" />
                  Print
                </Button>
              ),
            },
          ]}
        />
      ) : (
        <DataTable
          loading={vq.isLoading}
          error={vq.error}
          onRetry={vq.refetch}
          rows={challans}
          rowKey={(v) => v.id}
          empty="No unpaid challans found matching your search"
          pageSize={10}
          columns={[
            {
              header: "Voucher No.",
              cell: (v) => (
                <span className="font-medium font-mono text-xs md:text-sm">{v.voucherNo}</span>
              ),
            },
            {
              header: "Student",
              cell: (v) => (
                <div>
                  <p className="font-medium">{v.student.fullName}</p>
                  <p className="text-xs text-muted-foreground">
                    {v.student.rollNumber} · {v.student.classSection}
                  </p>
                </div>
              ),
            },
            {
              header: "Month",
              cell: (v) => monthLabel(v.month),
            },
            {
              header: "Remaining Dues",
              cell: (v) => (
                <span className="tabular font-semibold text-danger">
                  {formatPKR(v.remainingBalance)}
                </span>
              ),
            },
            {
              header: "Due Date",
              cell: (v) => <span className="text-muted-foreground">{formatDate(v.dueDate)}</span>,
            },
            {
              header: "Status",
              cell: (v) => <StatusBadge status={v.status} />,
            },
            {
              header: "Action",
              className: "text-right",
              cell: (v) => (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setActiveChallan(v)}
                  className="gap-1.5"
                >
                  <Printer className="size-3.5" />
                  Print Challan
                </Button>
              ),
            },
          ]}
        />
      )}

      {/* Print receipt modal */}
      <PrintDialog
        open={!!activeReceipt}
        onOpenChange={(open) => !open && setActiveReceipt(null)}
        voucher={activeReceipt?.voucher ?? null}
        payment={activeReceipt ?? undefined}
      />

      {/* Print fee challan modal */}
      <PrintDialog
        open={!!activeChallan}
        onOpenChange={(open) => !open && setActiveChallan(null)}
        voucher={activeChallan}
      />
    </div>
  );
}
