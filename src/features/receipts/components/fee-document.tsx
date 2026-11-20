import type { ReactNode } from "react";
import { formatDate, formatPKR, monthLabel } from "@/shared/lib/fee-utils";
import { SCHOOL } from "@/shared/config/school";
import { PaymentMethodBadge } from "@/shared/ui/payment-method";
import { BrandLogoIcon } from "@/shared/ui/brand-logo";
import type { Payment, Voucher } from "@/shared/lib/types";

function Row({ k, v }: { k: string; v: ReactNode }) {
  return (
    <div className="flex justify-between border-b border-dashed py-2 text-sm">
      <span className="text-muted-foreground">{k}</span>
      <span className="font-medium tabular inline-flex items-center gap-1">{v}</span>
    </div>
  );
}

/** Printable receipt (when payment given) or fee challan (voucher only). */
export function FeeDocument({
  voucher,
  payment,
}: {
  voucher: Voucher;
  payment?: Payment | undefined;
}) {
  const s = voucher.student;
  const r = !!payment;
  const balance = r ? payment!.voucher.remainingBalance : voucher.remainingBalance;
  return (
    <div className="print-area rounded-xl border bg-card p-4 sm:p-6 md:p-8">
      <div className="flex flex-col sm:flex-row items-start justify-between gap-3 border-b-2 border-foreground pb-4">
        <div className="flex items-center gap-3">
          <span className="grid size-11 sm:size-12 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary border border-primary/20 p-2 shadow-xs">
            <BrandLogoIcon size={30} />
          </span>
          <div className="min-w-0">
            <p className="font-display text-base sm:text-lg font-bold truncate">{SCHOOL.name}</p>
            <p className="text-xs text-muted-foreground truncate">
              {SCHOOL.address} · {SCHOOL.phone}
            </p>
          </div>
        </div>
        <div className="text-left sm:text-right w-full sm:w-auto">
          <p className="font-display text-xs sm:text-sm font-bold uppercase tracking-widest">
            {r ? "Fee Receipt" : "Fee Challan"}
          </p>
          <p className="text-xs text-muted-foreground">
            {r ? payment!.receiptNo : voucher.voucherNo}
          </p>
          <p className="text-xs text-muted-foreground">
            {r ? formatDate(payment!.paymentDate) : `Due ${formatDate(voucher.dueDate)}`}
          </p>
        </div>
      </div>
      <div className="mt-4 grid gap-x-8 sm:grid-cols-2">
        <Row k="Student" v={s.fullName} />
        <Row k="Roll No." v={s.rollNumber} />
        <Row k="Class / Section" v={s.classSection} />
        <Row k="Fee Month" v={monthLabel(voucher.month)} />
        <Row k="Fee Amount" v={formatPKR(voucher.amount)} />
        <Row
          k={r ? "Amount Paid" : "Already Paid"}
          v={formatPKR(r ? payment!.amount : voucher.paidAmount)}
        />
        <Row k="Remaining Balance" v={formatPKR(balance)} />
        <Row
          k={r ? "Payment Method" : "Due Date"}
          v={
            r ? <PaymentMethodBadge method={payment!.paymentMethod} /> : formatDate(voucher.dueDate)
          }
        />
      </div>
      {!r && (
        <p className="mt-4 text-xs text-muted-foreground">
          A late fee of PKR 500 applies after the due date. Pay at the school office or via bank
          transfer.
        </p>
      )}
      <div className="mt-14 grid grid-cols-2 gap-12 text-center text-xs text-muted-foreground">
        <div className="border-t pt-2">{r ? "Received By" : "Accounts Office"}</div>
        <div className="border-t pt-2">{r ? "Guardian Signature" : "Bank / Cashier Stamp"}</div>
      </div>
    </div>
  );
}
