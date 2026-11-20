import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Modal } from "@/shared/ui/modal";
import { Field, NativeSelect } from "@/shared/ui/form";
import { monthLabel } from "@/shared/lib/fee-utils";
import { useClassSections } from "@/features/students/hooks";
import { useGenerateVouchers, useVoucherPreview } from "../hooks";

const MONTH_NAMES = Array.from({ length: 12 }, (_, i) =>
  new Date(2000, i, 1).toLocaleString("en-US", { month: "long" }),
);

export function GenerateVouchersDialog({
  open,
  onOpenChange,
  defaultMonth,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  defaultMonth: string;
}) {
  const [mm, setMm] = useState(defaultMonth.slice(5));
  const [yyyy, setYyyy] = useState(defaultMonth.slice(0, 4));
  const [cls, setCls] = useState("");
  useEffect(() => {
    if (open) {
      setMm(defaultMonth.slice(5));
      setYyyy(defaultMonth.slice(0, 4));
      setCls("");
    }
  }, [open, defaultMonth]);
  const classSections = useClassSections();
  const baseYear = Number(defaultMonth.slice(0, 4)) || new Date().getFullYear();
  const years = [baseYear - 1, baseYear, baseYear + 1].map(String);
  const month = `${yyyy}-${mm}`;
  const preview = useVoucherPreview(month, cls || undefined, open);
  const gen = useGenerateVouchers();

  const run = () =>
    gen.mutate(
      { month, classSection: cls || undefined },
      {
        onSuccess: ({ created }) => {
          toast.success(`${created} vouchers generated`, { description: monthLabel(month) });
          onOpenChange(false);
        },
        onError: (e) => toast.error(e.message),
      },
    );

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Generate Monthly Vouchers"
      description="Creates one voucher per student who doesn't have one for the selected month."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Month">
          <NativeSelect value={mm} onChange={(e) => setMm(e.target.value)}>
            {MONTH_NAMES.map((n, i) => (
              <option key={n} value={String(i + 1).padStart(2, "0")}>
                {n}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Year">
          <NativeSelect value={yyyy} onChange={(e) => setYyyy(e.target.value)}>
            {years.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </NativeSelect>
        </Field>
      </div>
      <Field label="Limit to class (optional)">
        <NativeSelect value={cls} onChange={(e) => setCls(e.target.value)}>
          <option value="">All classes</option>
          {classSections.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </NativeSelect>
      </Field>
      <div className="rounded-lg border border-primary/20 bg-accent p-4 text-center">
        <p className="text-sm text-accent-foreground">Vouchers to be created</p>
        <p className="font-display text-3xl font-semibold tabular text-accent-foreground">
          {preview.isFetching ? "…" : (preview.data ?? 0)}
        </p>
        <p className="text-xs text-muted-foreground">
          {monthLabel(month)}
          {cls && ` · ${cls}`}
        </p>
      </div>
      <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-1">
        <Button variant="outline" className="w-full sm:w-auto" onClick={() => onOpenChange(false)}>
          Cancel
        </Button>
        <Button className="w-full sm:w-auto" onClick={run} disabled={gen.isPending || !preview.data}>
          {gen.isPending ? "Generating…" : "Generate Vouchers"}
        </Button>
      </div>
    </Modal>
  );
}
