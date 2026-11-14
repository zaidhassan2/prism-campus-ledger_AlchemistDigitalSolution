import { cn } from "@/lib/utils";
import type { VoucherStatus } from "@/shared/lib/types";

const styles: Record<VoucherStatus, string> = {
  Paid: "bg-success-soft text-success ring-success/20",
  Partial: "bg-info-soft text-info ring-info/20",
  Pending: "bg-warning-soft text-warning ring-warning/25",
  Overdue: "bg-danger-soft text-danger ring-danger/20",
};

export function StatusBadge({ status }: { status: VoucherStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
        styles[status],
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}
