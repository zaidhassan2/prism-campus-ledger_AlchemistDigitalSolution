import { Link, useRouterState } from "@tanstack/react-router";
import { CalendarDays, CreditCard, FileText, GraduationCap, LayoutDashboard, Printer, Users } from "lucide-react";
import type { ReactNode } from "react";
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { useSelectedMonth } from "@/shared/lib/month-context";
import { monthLabel } from "@/shared/lib/fee-utils";
import { SCHOOL } from "@/shared/api/mock-data";
import { useMonths } from "@/features/vouchers/hooks";
import { useCurrentUser } from "@/features/auth/hooks";
import { NativeSelect } from "./form";

const nav = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Students", url: "/students", icon: Users },
  { title: "Fee Vouchers", url: "/vouchers", icon: FileText },
  { title: "Payments", url: "/payments", icon: CreditCard },
  { title: "Reports & Receipts", url: "/receipts", icon: Printer },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (r) => r.location.pathname });
  const { month, setMonth } = useSelectedMonth();
  const { data: months = [month] } = useMonths();
  const { data: user } = useCurrentUser();
  const isActive = (u: string) => (u === "/" ? path === "/" : path.startsWith(u));
  const title = path.startsWith("/students/") ? "Student Profile" : nav.find((n) => isActive(n.url))?.title ?? "Dashboard";

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <Sidebar collapsible="icon" className="border-r-0 [&_[data-sidebar=sidebar]]:bg-gradient-sidebar">
          <SidebarHeader className="px-3 py-4">
            <div className="flex items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-gradient-primary text-primary-foreground shadow-raised"><GraduationCap className="size-5" /></span>
              <div className="min-w-0 group-data-[collapsible=icon]:hidden">
                <p className="truncate font-display text-sm font-semibold text-sidebar-accent-foreground">FeeDesk</p>
                <p className="truncate text-xs text-sidebar-foreground/70">{SCHOOL.name}</p>
              </div>
            </div>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel className="text-sidebar-foreground/50">Menu</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="gap-1">
                  {nav.map((n) => (
                    <SidebarMenuItem key={n.url}>
                      <SidebarMenuButton asChild isActive={isActive(n.url)} tooltip={n.title} className="h-10 data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-primary data-[active=true]:shadow-[inset_3px_0_0_var(--sidebar-primary)]">
                        <Link to={n.url}><n.icon /><span>{n.title}</span></Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter className="p-3 group-data-[collapsible=icon]:hidden">
            <div className="rounded-lg bg-sidebar-accent p-3 text-xs text-sidebar-foreground">
              <p className="font-semibold text-sidebar-accent-foreground">{user?.name ?? "…"}</p>
              <p className="opacity-70">{user?.role}</p>
            </div>
          </SidebarFooter>
        </Sidebar>
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur md:px-6">
            <SidebarTrigger />
            <h1 className="flex-1 truncate text-lg font-semibold">{title}</h1>
            <CalendarDays className="hidden size-4 text-muted-foreground sm:block" />
            <NativeSelect aria-label="Select month" value={month} onChange={(e) => setMonth(e.target.value)} className="w-44">
              {months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
            </NativeSelect>
          </header>
          <main className="flex-1 p-4 md:p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </SidebarProvider>
  );
}
