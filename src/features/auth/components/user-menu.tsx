import { LogOut, UserCircle2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { initials } from "@/shared/lib/fee-utils";
import { useAuth } from "../auth-context";

export function UserMenu() {
  const { user, logout, openProfile } = useAuth();
  if (!user) return null;

  const userInitials = initials(user.name);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="User account menu"
          className="flex w-full items-center gap-3 rounded-lg bg-sidebar-accent p-2.5 text-left text-xs transition-colors hover:bg-sidebar-accent/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          {/* Initials Avatar */}
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-sidebar-primary text-xs font-bold text-sidebar-primary-foreground shadow-sm">
            {userInitials}
          </span>
          <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
            <p className="truncate font-semibold text-sidebar-accent-foreground">{user.name}</p>
            <p className="truncate text-[11px] text-sidebar-foreground/70">{user.role}</p>
          </div>
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="start"
        side="top"
        sideOffset={8}
        className="w-56 rounded-xl border border-border bg-card p-1 shadow-lg"
      >
        <DropdownMenuLabel className="p-2 font-normal">
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-semibold text-foreground">{user.name}</p>
            <p className="text-xs text-muted-foreground">{user.email ?? "teacher@feedesk.edu"}</p>
            <span className="inline-block w-fit rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
              {user.role}
            </span>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={openProfile}
          className="cursor-pointer gap-2 rounded-md p-2 text-xs font-medium focus:bg-accent focus:text-accent-foreground"
        >
          <UserCircle2 className="size-4 text-primary" />
          <span>Profile & Change Password</span>
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={() => logout("manual")}
          className="cursor-pointer gap-2 rounded-md p-2 text-xs font-medium text-danger focus:bg-danger-soft focus:text-danger"
        >
          <LogOut className="size-4" />
          <span>Sign out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
