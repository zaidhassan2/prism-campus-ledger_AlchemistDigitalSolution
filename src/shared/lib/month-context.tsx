import { createContext, useContext, useState, type ReactNode } from "react";
import { MONTHS } from "@/shared/api/mock-data";

const Ctx = createContext<{ month: string; setMonth: (m: string) => void } | null>(null);
export function MonthProvider({ children }: { children: ReactNode }) {
  const [month, setMonth] = useState(MONTHS[MONTHS.length - 1]!);
  return <Ctx.Provider value={{ month, setMonth }}>{children}</Ctx.Provider>;
}
export function useSelectedMonth() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useSelectedMonth outside MonthProvider");
  return c;
}
