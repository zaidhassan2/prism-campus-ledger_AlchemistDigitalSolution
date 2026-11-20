import { Download, Printer } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Modal } from "@/shared/ui/modal";
import type { Payment, Voucher } from "@/shared/lib/types";
import { FeeDocument } from "./fee-document";

export function PrintActions() {
  const handlePrint = () => {
    toast.info("Opening print dialog…", { description: "Use system dialog to complete printing" });
    window.print();
  };

  const handleDownloadPdf = () => {
    toast.success("Preparing PDF export…", { description: "Select 'Save as PDF' destination" });
    window.print();
  };

  return (
    <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2">
      <Button variant="outline" className="w-full sm:w-auto" onClick={handleDownloadPdf}>
        <Download /> Download PDF
      </Button>
      <Button className="w-full sm:w-auto" onClick={handlePrint}>
        <Printer /> Print
      </Button>
    </div>
  );
}

export function PrintDialog({
  voucher,
  payment,
  open,
  onOpenChange,
}: {
  voucher: Voucher | null;
  payment?: Payment | undefined;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  return (
    <Modal
      size="lg"
      open={open}
      onOpenChange={onOpenChange}
      title={payment ? "Payment Receipt" : "Fee Challan"}
    >
      {voucher && <FeeDocument voucher={voucher} payment={payment} />}
      <PrintActions />
    </Modal>
  );
}
