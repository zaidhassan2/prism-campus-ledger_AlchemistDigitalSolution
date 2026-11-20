import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { AlertTriangle, Banknote, Hourglass, Wallet } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/shared/ui/stat-card";
import { StatusBadge } from "@/shared/ui/status-badge";
import { DataTable } from "@/shared/ui/data-table";
import { ErrorState } from "@/shared/ui/states";
import { useSelectedMonth } from "@/shared/lib/month-context";
import { formatDate, formatPKR, initials, monthLabel } from "@/shared/lib/fee-utils";
import { PaymentDialog } from "@/features/payments/components/payment-dialog";
import { PaymentMethodBadge } from "@/shared/ui/payment-method";
import { useDashboard } from "../hooks";

export function DashboardPage() {
  const { month } = useSelectedMonth();
  const { data, isLoading, error, refetch } = useDashboard(month);
  const [collect, setCollect] = useState<string | null>(null);
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  const t = data?.totals ?? { expected: 0, collected: 0, pending: 0, percent: 0 };

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-2xl bg-gradient-hero p-5 sm:p-6 md:p-8 text-primary-foreground shadow-float">
        <div className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-primary-glow/30 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-4 sm:gap-6">
          <div>
            <p className="text-sm opacity-80">{monthLabel(month)} collection</p>
            <p className="mt-1 font-display text-2xl sm:text-3xl font-semibold tabular md:text-4xl">
              {isLoading ? "…" : formatPKR(t.collected)}
            </p>
            <p className="mt-1 text-sm opacity-80">of {formatPKR(t.expected)} expected</p>
          </div>
          <div className="w-full max-w-sm">
            <div className="mb-2 flex justify-between text-sm">
              <span className="opacity-80">Collection progress</span>
              <span className="font-semibold">{t.percent}%</span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-primary-foreground/15 shadow-inner">
              <div
                className="h-full rounded-full bg-primary-foreground transition-all duration-700"
                style={{ width: `${t.percent}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          loading={isLoading}
          label="Total Expected Fee"
          value={formatPKR(t.expected)}
          hint={`${data?.voucherCount ?? 0} vouchers`}
          icon={Wallet}
        />
        <StatCard
          loading={isLoading}
          label="Total Collected"
          value={formatPKR(t.collected)}
          hint={`${t.percent}% of expected`}
          icon={Banknote}
          tone="success"
        />
        <StatCard
          loading={isLoading}
          label="Total Pending"
          value={formatPKR(t.pending)}
          hint="Outstanding balance"
          icon={Hourglass}
          tone="warning"
        />
        <StatCard
          loading={isLoading}
          label="Defaulters"
          value={String(data?.defaulters.length ?? 0)}
          hint="Students with dues"
          icon={AlertTriangle}
          tone="danger"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-5">
        <div className="surface p-4 sm:p-5 xl:col-span-3 min-w-0">
          <h3 className="font-semibold">Collected vs Pending</h3>
          <p className="text-xs text-muted-foreground">By month</p>
          <div className="mt-4 h-64 min-w-0 w-full">
            {data && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.chart} barGap={6}>
                  <CartesianGrid vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={12} />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    fontSize={12}
                    tickFormatter={(v) => `${v / 1000}k`}
                  />
                  <Tooltip
                    formatter={(v: number) => formatPKR(v)}
                    cursor={{ fill: "var(--muted)" }}
                    contentStyle={{
                      borderRadius: "var(--radius)",
                      border: "1px solid var(--border)",
                    }}
                  />
                  <Bar dataKey="Collected" fill="var(--chart-1)" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Pending" fill="var(--chart-2)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
        <div className="surface p-4 sm:p-5 xl:col-span-2 min-w-0">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">Top Defaulters</h3>
            <Link to="/vouchers" className="text-xs font-semibold text-primary">
              View all
            </Link>
          </div>
          <ul className="mt-3 divide-y">
            {data?.defaulters.slice(0, 6).map((v) => (
              <li key={v.id} className="flex items-center gap-2.5 sm:gap-3 py-2.5">
                <span className="grid size-8 sm:size-9 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold">
                  {initials(v.student.fullName)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{v.student.fullName}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {v.student.classSection} ·{" "}
                    <span className="tabular text-danger font-medium">{formatPKR(v.remainingBalance)}</span>
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="shrink-0 text-xs px-2.5 sm:px-3"
                  onClick={() => setCollect(v.id)}
                >
                  <span className="hidden sm:inline">Collect Payment</span>
                  <span className="sm:hidden">Collect</span>
                </Button>
              </li>
            ))}
            {data?.defaulters.length === 0 && (
              <li className="py-8 text-center text-sm text-muted-foreground">
                No defaulters this month
              </li>
            )}
            {isLoading &&
              Array.from({ length: 4 }).map((_, i) => (
                <li key={i} className="my-2 h-10 animate-pulse rounded bg-muted" />
              ))}
          </ul>
        </div>
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-semibold">Recent Payments</h3>
          <Link to="/payments" className="text-xs font-semibold text-primary">
            View all
          </Link>
        </div>
        <DataTable
          loading={isLoading}
          rows={data?.recentPayments}
          rowKey={(p) => p.id}
          pageSize={6}
          empty="No payments yet"
          columns={[
            {
              header: "Receipt No.",
              cell: (p) => <span className="font-medium">{p.receiptNo}</span>,
            },
            { header: "Student", cell: (p) => p.student.fullName },
            {
              header: "Amount",
              cell: (p) => <span className="tabular">{formatPKR(p.amount)}</span>,
            },
            { header: "Method", cell: (p) => <PaymentMethodBadge method={p.paymentMethod} /> },
            {
              header: "Date",
              cell: (p) => (
                <span className="text-muted-foreground">{formatDate(p.paymentDate)}</span>
              ),
            },
            { header: "Voucher", cell: (p) => <StatusBadge status={p.voucher.status} /> },
          ]}
        />
      </div>
      <PaymentDialog voucherId={collect} onClose={() => setCollect(null)} />
    </div>
  );
}
