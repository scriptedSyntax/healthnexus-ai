import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { ChevronRight, LogOut, Settings, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useProfile } from "@/lib/profile";
import { signOut } from "@/lib/auth";
import { DataStatusBadge } from "./DataStatusBadge";
import { ALL_NAV, NAV_GROUPS } from "./nav";

export function TopBar() {
  const navigate = useNavigate();
  const path = useRouterState({ select: (r) => r.location.pathname });
  const item = ALL_NAV.find((i) => (i.url === "/" ? path === "/" : path.startsWith(i.url)));
  const group = NAV_GROUPS.find((g) => g.items.some((i) => i.url === item?.url));
  const { profile } = useProfile();
  const initials = profile.name.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase();

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-sidebar-border bg-sidebar/95 px-3 sm:px-5">
      <SidebarTrigger className="text-muted-foreground" aria-label="Toggle navigation" />
      <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
        <span className="hidden text-muted-foreground md:inline">{group?.label ?? "HealthNexus"}</span>
        <ChevronRight className="hidden h-3.5 w-3.5 text-muted-foreground md:inline" />
        <span className="truncate font-medium text-foreground">{item?.title ?? "HealthNexus AI"}</span>
      </nav>
      <div className="ml-auto flex items-center gap-3">
        <Link
          to="/ai-insights"
          search={(prev) => prev}
          aria-label="Ask AI"
          className="ai-nav-glow inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:px-3"
        >
          <Sparkles aria-hidden="true" className="h-4 w-4" />
          <span className="hidden sm:inline">Ask AI</span>
        </Link>
        <DataStatusBadge className="hidden sm:inline-flex" />
        <DropdownMenu>
          <DropdownMenuTrigger className="rounded-full focus-visible:outline-2 focus-visible:outline-ring" aria-label="Profile menu">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="bg-accent text-xs font-medium text-accent-foreground">{initials || "HN"}</AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuLabel className="font-normal">
              <div className="text-sm font-medium">{profile.name}</div>
              <div className="text-xs text-muted-foreground">{profile.email}</div>
              <div className="mt-1 text-xs text-muted-foreground">{profile.role} · {profile.organisation}</div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to="/settings"><Settings className="h-4 w-4" /> Settings & profile</Link>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => {
              signOut();
              void navigate({ to: "/sign-in", replace: true });
              toast("Signed out.");
            }}>
              <LogOut className="h-4 w-4" /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
