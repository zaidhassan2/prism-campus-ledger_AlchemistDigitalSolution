import { Banknote, Landmark, Smartphone } from "lucide-react";
import type { PaymentMethod } from "@/shared/lib/types";
import { cn } from "@/lib/utils";

export function PaymentMethodIcon({
  method,
  className,
}: {
  method: PaymentMethod | string;
  className?: string;
}) {
  if (method === "Cash") {
    return (
      <Banknote className={cn("size-4 text-emerald-600 shrink-0", className)} aria-hidden="true" />
    );
  }
  if (method === "Bank Transfer") {
    return (
      <Landmark className={cn("size-4 text-blue-600 shrink-0", className)} aria-hidden="true" />
    );
  }
  return (
    <Smartphone className={cn("size-4 text-amber-600 shrink-0", className)} aria-hidden="true" />
  );
}

export function PaymentMethodBadge({
  method,
  className,
}: {
  method: PaymentMethod | string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs font-medium text-foreground",
        className,
      )}
    >
      <PaymentMethodIcon method={method} />
      <span>{method}</span>
    </span>
  );
}
