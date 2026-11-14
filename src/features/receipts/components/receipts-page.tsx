import { useEffect, useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { NativeSelect, PageHeader } from "@/shared/ui/form";
import { TableSkeleton } from "@/shared/ui/states";
import { EmptyState } from "@/shared/ui/states";
import { formatPKR } from "@/shared/lib/fee-utils";
import { usePayments } from "@/features/payments/hooks";
import { useVouchers } from "@/features/vouchers/hooks";
import { FeeDocument } from "./fee-document";
import { PrintActions } from "./print-dialog";

export function ReceiptsPage() {
  const [tab, setTab] = useState<"receipt" | "challan">("receipt");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState("");
  const pq = usePayments(), vq = useVouchers();
  const list = useMemo(() => {
    const ql = q.toLowerCase();
    return tab === "receipt"
      ? (pq.data ?? []).filter((p) => (p.receiptNo + p.student.fullName).toLowerCase().includes(ql)).map((p) => ({ id: p.id, label: `${p.receiptNo} · ${p.student.fullName} · ${formatPKR(p.amount)}` }))
      : (vq.data ?? []).filter((v) => v.remainingBalance > 0 && (v.voucherNo + v.student.fullName).toLowerCase().includes(ql)).map((v) => ({ id: v.id, label: `${v.voucherNo} · ${v.student.fullName} · ${formatPKR(v.remainingBalance)}` }));
  }, [tab, q, pq.data, vq.data]);
  useEffect(() => { if (!list.find((x) => x.id === sel)) setSel(list[0]?.id ?? ""); }, [list, sel]);
  const payment = tab === "receipt" ? pq.data?.find((p) => p.id === sel) : undefined;
  const voucher = tab === "receipt" ? payment?.voucher : vq.data?.find((v) => v.id === sel);

  return (
    <div>
      <PageHeader title="Reports & Receipts" subtitle="Print receipts for payments or challans for unpaid vouchers" />
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <div className="surface space-y-3 p-4">
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
            {(["receipt", "challan"] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)} className={"rounded-md py-1.5 text-sm font-medium transition " + (tab === t ? "bg-card shadow-sm" : "text-muted-foreground")}>{t === "receipt" ? "Receipts" : "Challans"}</button>
            ))}
          </div>
          <Input placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
          <NativeSelect size={12} className="h-auto py-1" value={sel} onChange={(e) => setSel(e.target.value)}>
            {list.slice(0, 200).map((x) => <option key={x.id} value={x.id} className="rounded px-2 py-1.5">{x.label}</option>)}
          </NativeSelect>
        </div>
        <div className="space-y-4">
          {pq.isLoading || vq.isLoading ? <TableSkeleton /> : voucher ? (<><PrintActions /><FeeDocument voucher={voucher} payment={payment} /></>) : <div className="surface"><EmptyState message="Nothing to print" /></div>}
        </div>
      </div>
    </div>
  );
}
