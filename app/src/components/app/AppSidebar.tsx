import { Link, useRouterState } from "@tanstack/react-router";
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { useDataState } from "@/lib/data/store";
import { BrandMark } from "./BrandMark";
import { NAV_GROUPS } from "./nav";

export function AppSidebar() {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;
  const path = useRouterState({ select: (r) => r.location.pathname });
  const { source, validCount } = useDataState();

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-14 justify-center border-b border-sidebar-border">
        <Link to="/" className="flex items-center gap-2.5 px-1" onClick={() => setOpenMobile(false)}>
          <BrandMark className="h-7 w-7 shrink-0" />
          {!collapsed && <span className="text-[15px] font-semibold tracking-tight text-foreground">HealthNexus AI</span>}
        </Link>
      </SidebarHeader>
      <SidebarContent className="py-2">
        {NAV_GROUPS.map((g) => (
          <SidebarGroup key={g.label} className="py-1">
            <SidebarGroupLabel className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{g.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {g.items.map((item) => {
                  const active = item.url === "/" ? path === "/" : path.startsWith(item.url);
                  return (
                    <SidebarMenuItem key={item.url}>
                      <SidebarMenuButton asChild isActive={active} tooltip={item.title} className="h-8 text-[13px] data-[active=true]:bg-sidebar-accent data-[active=true]:font-medium data-[active=true]:text-primary">
                        <Link to={item.url} search={(prev) => prev} onClick={() => setOpenMobile(false)}>
                          <item.icon className="h-4 w-4" strokeWidth={1.75} />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      {!collapsed && (
        <SidebarFooter className="border-t border-sidebar-border p-3">
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            {source === "uploaded"
              ? "Five CSV datasets saved in persistent storage."
              : validCount > 0
                ? `${validCount} of 5 files saved. Upload all five to show analytics.`
                : "No dataset uploaded yet. Add your five CSV files."}
          </p>
        </SidebarFooter>
      )}
    </Sidebar>
  );
}
