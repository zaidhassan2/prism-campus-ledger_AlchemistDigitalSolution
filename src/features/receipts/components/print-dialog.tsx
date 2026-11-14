import { Download, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/shared/ui/modal";
import type { Payment, Voucher } from "@/shared/lib/types";
import { FeeDocument } from "./fee-document";

export function PrintActions() {
  // Browser print dialog offers "Save as PDF"; print stylesheet isolates .print-area.
  return (
    <div className="flex justify-end gap-2">
      <Button variant="outline" onClick={() => window.print()}><Download /> Download PDF</Button>
      <Button onClick={() => window.print()}><Printer /> Print</Button>
    </div>
  );
}

export function PrintDialog({ voucher, payment, open, onOpenChange }: { voucher: Voucher | null; payment?: Payment | undefined; open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Modal size="lg" open={open} onOpenChange={onOpenChange} title={payment ? "Payment Receipt" : "Fee Challan"}>
      {voucher && <FeeDocument voucher={voucher} payment={payment} />}
      <PrintActions />
    </Modal>
  );
}
