import { useEffect, useState } from "react";
import { CheckCircle2, Printer } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Modal } from "@/shared/ui/modal";
import { Field, FormInput, NativeSelect } from "@/shared/ui/form";
import {
  formatPKR,
  monthLabel,
  PAYMENT_METHODS,
  todayISO,
  validatePaymentAmount,
} from "@/shared/lib/fee-utils";
import type { Payment, PaymentMethod } from "@/shared/lib/types";
import { useVouchers } from "@/features/vouchers/hooks";
import { PrintDialog } from "@/features/receipts/components/print-dialog";
import { useCreatePayment } from "../hooks";

export function PaymentDialog({
  voucherId,
  onClose,
}: {
  voucherId: string | null;
  onClose: () => void;
}) {
  const { data: vouchers } = useVouchers();
  const create = useCreatePayment();
  const v = vouchers?.find((x) => x.id === voucherId) ?? null;
  const [amount, setAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(todayISO);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("Cash");
  const [notes, setNotes] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<Payment | null>(null);
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
    if (voucherId) {
      setAmount(v ? String(v.remainingBalance) : "");
      setPaymentDate(todayISO());
      setPaymentMethod("Cash");
      setNotes("");
      setErr(null);
      setDone(null);
      setPrinting(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voucherId]);

  if (!v) return null;
  const s = v.student;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const e1 =
      validatePaymentAmount(Number(amount), v.remainingBalance) ??
      (!paymentDate ? "Select a payment date" : null);
    if (e1) return setErr(e1);
    create.mutate(
      {
        voucherId: v.id,
        amount: Number(amount),
        paymentMethod,
        paymentDate,
        notes: notes || undefined,
      },
      {
        onSuccess: (p) => {
          setDone(p);
          toast.success("Payment recorded", {
            description: `${p.receiptNo} · ${formatPKR(p.amount)} from ${s.fullName}`,
          });
        },
        onError: (er) => toast.error(er.message),
      },
    );
  };

  return (
    <>
      <Modal
        open={!!voucherId && !printing}
        onOpenChange={(o) => !o && onClose()}
        title={done ? "Payment saved" : "Collect Payment"}
        description={`${s.fullName} · ${s.rollNumber} · ${s.classSection}`}
      >
        <div className="grid grid-cols-3 gap-1.5 sm:gap-2 rounded-lg bg-muted p-2.5 sm:p-3 text-center">
          {[
            ["Month", monthLabel(v.month)],
            ["Total", formatPKR(v.amount)],
            ["Already paid", formatPKR(v.paidAmount)],
          ].map(([k, val]) => (
            <div key={k} className="min-w-0">
              <p className="text-[10px] sm:text-[11px] uppercase tracking-wide text-muted-foreground truncate">{k}</p>
              <p className="text-xs sm:text-sm font-semibold tabular truncate">{val}</p>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between rounded-lg border border-primary/20 bg-accent px-4 py-3">
          <span className="text-sm text-accent-foreground">Remaining balance</span>
          <span className="font-display text-lg font-semibold tabular text-accent-foreground">
            {formatPKR(v.remainingBalance)}
          </span>
        </div>
        {done ? (
          <div className="space-y-4 text-center">
            <CheckCircle2 className="mx-auto size-12 text-success" />
            <div>
              <p className="text-sm text-muted-foreground">Receipt Number</p>
              <p className="font-display text-xl font-semibold">{done.receiptNo}</p>
            </div>
            <div className="flex flex-col-reverse sm:flex-row justify-center gap-2">
              <Button variant="outline" className="w-full sm:w-auto" onClick={onClose}>
                Close
              </Button>
              <Button className="w-full sm:w-auto" onClick={() => setPrinting(true)}>
                <Printer /> Print Receipt
              </Button>
            </div>
          </div>
        ) : v.remainingBalance === 0 ? (
          <p className="text-center text-sm text-muted-foreground">This voucher is fully paid.</p>
        ) : (
          <form onSubmit={submit} className="space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormInput
                id="amount"
                type="number"
                min={1}
                label="Amount Being Paid (PKR)"
                error={err}
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setErr(null);
                }}
              />
              <FormInput
                id="paymentDate"
                type="date"
                label="Payment Date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
              />
            </div>
            <Field label="Payment Method">
              <NativeSelect
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Notes (optional)">
              <Textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Paid by father at counter"
              />
            </Field>
            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-1">
              <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" className="w-full sm:w-auto" disabled={create.isPending}>
                {create.isPending ? "Saving…" : "Save Payment"}
              </Button>
            </div>
          </form>
        )}
      </Modal>
      {done && (
        <PrintDialog
          open={printing}
          onOpenChange={(o) => {
            if (!o) onClose();
          }}
          voucher={done.voucher}
          payment={done}
        />
      )}
    </>
  );
}
