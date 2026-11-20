import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const tones = {
  primary: "bg-accent text-accent-foreground",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
};

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "primary",
  loading,
}: {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  tone?: keyof typeof tones;
  loading?: boolean;
}) {
  return (
    <div className="surface lift p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs sm:text-sm font-medium text-muted-foreground">{label}</p>
        <span
          className={cn(
            "grid size-9 sm:size-10 shrink-0 place-items-center rounded-lg shadow-sm ring-1 ring-inset ring-border",
            tones[tone],
          )}
        >
          <Icon className="size-4 sm:size-5" />
        </span>
      </div>
      {loading ? (
        <div className="mt-2.5 sm:mt-3 h-8 w-32 animate-pulse rounded bg-muted" />
      ) : (
        <p className="mt-2.5 sm:mt-3 font-display text-xl sm:text-2xl font-semibold tabular truncate">{value}</p>
      )}
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
