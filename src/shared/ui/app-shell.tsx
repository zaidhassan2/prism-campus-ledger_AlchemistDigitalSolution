import { Link, useRouterState } from "@tanstack/react-router";
import {
  CalendarDays,
  CreditCard,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Printer,
  Users,
} from "lucide-react";
import { useEffect, type ReactNode } from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { useSelectedMonth } from "@/shared/lib/month-context";
import { monthLabel } from "@/shared/lib/fee-utils";
import { SCHOOL } from "@/shared/config/school";
import { useMonths } from "@/features/vouchers/hooks";
import { useAuth } from "@/features/auth/auth-context";
import { LoginPage } from "@/features/auth/components/login-page";
import { ForgotPasswordPage } from "@/features/auth/components/forgot-password-page";
import { ProfilePage } from "@/features/auth/components/profile-page";
import { UserMenu } from "@/features/auth/components/user-menu";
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
  const { isAuthenticated, isLoading, authView } = useAuth();
  const { data: months = [] } = useMonths(isAuthenticated);

  // Once the database months load, fall back to the latest one if the
  // currently selected month has no data yet.
  useEffect(() => {
    if (months.length > 0 && !months.includes(month)) {
      setMonth(months[months.length - 1]!);
    }
  }, [months, month, setMonth]);

  const monthOptions = months.length > 0 ? months : [month];

  // Protected route handling: redirect to login if signed out
  if (!isLoading && !isAuthenticated) {
    if (authView === "forgot-password") {
      return <ForgotPasswordPage />;
    }
    return <LoginPage />;
  }

  // Active navigation helper
  const isActive = (u: string) => (u === "/" ? path === "/" : path.startsWith(u));

  // Top bar page title - shown once with no duplicates
  const title =
    authView === "profile"
      ? "Profile & Settings"
      : path.startsWith("/students/")
        ? "Student Profile"
        : (nav.find((n) => isActive(n.url))?.title ?? "Dashboard");

  return (
    <SidebarProvider data-app-root>
      <div className="flex min-h-screen w-full">
        {/* Sidebar */}
        <Sidebar
          collapsible="icon"
          className="border-r-0 [&_[data-sidebar=sidebar]]:bg-gradient-sidebar"
        >
          <SidebarHeader className="px-3 py-4">
            <div className="flex items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-gradient-primary text-primary-foreground shadow-raised">
                <GraduationCap className="size-5" />
              </span>
              <div className="min-w-0 group-data-[collapsible=icon]:hidden">
                <p className="truncate font-display text-sm font-semibold text-sidebar-accent-foreground">
                  FeeDesk
                </p>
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
                      <SidebarMenuButton
                        asChild
                        isActive={authView === "app" && isActive(n.url)}
                        tooltip={n.title}
                        className="h-10 data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-primary data-[active=true]:shadow-[inset_3px_0_0_var(--sidebar-primary)]"
                      >
                        <Link to={n.url}>
                          <n.icon />
                          <span>{n.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>

          {/* User menu with initials avatar and Sign out */}
          <SidebarFooter className="p-3">
            <UserMenu />
          </SidebarFooter>
        </Sidebar>

        {/* Main Content Area */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur md:px-6">
            <SidebarTrigger />
            <h1 className="flex-1 truncate text-lg font-semibold">{title}</h1>

            {/* Top Bar Month Selector (when not in profile view) */}
            {authView !== "profile" && (
              <>
                <CalendarDays className="hidden size-4 text-muted-foreground sm:block" />
                <NativeSelect
                  aria-label="Select month"
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                  className="w-44"
                >
                  {monthOptions.map((m) => (
                    <option key={m} value={m}>
                      {monthLabel(m)}
                    </option>
                  ))}
                </NativeSelect>
              </>
            )}
          </header>

          <main className="flex-1 p-4 md:p-6 lg:p-8">
            {authView === "profile" ? <ProfilePage /> : children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
