import { useMemo, useState } from "react";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/shared/ui/data-table";
import { Field, NativeSelect, PageHeader } from "@/shared/ui/form";
import { formatDate, formatPKR, monthLabel, PAYMENT_METHODS } from "@/shared/lib/fee-utils";
import { PaymentMethodBadge } from "@/shared/ui/payment-method";
import type { Payment } from "@/shared/lib/types";
import { PrintDialog } from "@/features/receipts/components/print-dialog";
import { usePayments } from "../hooks";

export function PaymentsPage() {
  const { data, isLoading, error, refetch } = usePayments();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [method, setMethod] = useState("");
  const [receipt, setReceipt] = useState<Payment | null>(null);
  const rows = useMemo(
    () =>
      data?.filter(
        (p) =>
          (!from || p.paymentDate >= from) &&
          (!to || p.paymentDate <= to) &&
          (!method || p.paymentMethod === method),
      ),
    [data, from, to, method],
  );
  const total = rows?.reduce((a, p) => a + p.amount, 0) ?? 0;

  return (
    <div>
      <PageHeader
        title="Payments History"
        subtitle={`${rows?.length ?? 0} payments · ${formatPKR(total)}`}
      />
      <div className="surface mb-4 grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 p-3.5 sm:p-4">
        <Field label="From">
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </Field>
        <Field label="To">
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </Field>
        <Field label="Method">
          <NativeSelect value={method} onChange={(e) => setMethod(e.target.value)}>
            <option value="">All methods</option>
            {PAYMENT_METHODS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </NativeSelect>
        </Field>
        <div className="flex items-end">
          <Button
            variant="outline"
            className="w-full"
            onClick={() => {
              setFrom("");
              setTo("");
              setMethod("");
            }}
          >
            Reset filters
          </Button>
        </div>
      </div>
      <DataTable
        loading={isLoading}
        error={error}
        onRetry={refetch}
        rows={rows}
        rowKey={(p) => p.id}
        empty="No payments in this range"
        columns={[
          {
            header: "Receipt No.",
            cell: (p) => <span className="font-medium">{p.receiptNo}</span>,
          },
          {
            header: "Student",
            cell: (p) => (
              <div>
                <p className="font-medium">{p.student.fullName}</p>
                <p className="text-xs text-muted-foreground">{p.student.classSection}</p>
              </div>
            ),
          },
          { header: "Voucher Month", cell: (p) => monthLabel(p.voucher.month) },
          {
            header: "Amount",
            cell: (p) => <span className="tabular font-medium">{formatPKR(p.amount)}</span>,
          },
          { header: "Method", cell: (p) => <PaymentMethodBadge method={p.paymentMethod} /> },
          { header: "Date", cell: (p) => formatDate(p.paymentDate) },
          {
            header: "",
            className: "text-right",
            cell: (p) => (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Print receipt"
                onClick={() => setReceipt(p)}
              >
                <Printer />
              </Button>
            ),
          },
        ]}
      />
      <PrintDialog
        open={!!receipt}
        onOpenChange={(o) => !o && setReceipt(null)}
        voucher={receipt?.voucher ?? null}
        payment={receipt ?? undefined}
      />
    </div>
  );
}
