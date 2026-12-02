import { Link, useRouterState } from "@tanstack/react-router";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarRail,
} from "@/components/ui/sidebar";
import { APP, ROLE_LABEL, type AppRole } from "@/config/app";
import { DASHBOARD, GROUPS, USERS_MODULE, visibleModules } from "@/config/modules";
import { LogoMark } from "@/components/brand/illustrations";

export function AppSidebar({ roles }: { roles: AppRole[] }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const mods = visibleModules(roles);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border/60 mb-2">
        <Link to="/dashboard" className="flex items-center gap-3 px-3 py-4 text-sidebar-foreground">
          <LogoMark className="h-8 w-8 shrink-0 text-sidebar-primary" />
          <span className="truncate font-display text-lg font-semibold group-data-[collapsible=icon]:hidden">{APP.name}</span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={path === "/dashboard"} tooltip={DASHBOARD.title}>
                  <Link to="/dashboard"><DASHBOARD.icon /><span>{DASHBOARD.title}</span></Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        {GROUPS.map((g) => {
          const items = mods.filter((m) => m.group === g);
          if (items.length === 0) return null;
          return (
            <SidebarGroup key={g}>
              <SidebarGroupLabel className="text-sidebar-foreground/55">{g}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {items.map((m) => (
                    <SidebarMenuItem key={m.key}>
                      <SidebarMenuButton asChild isActive={path === `/m/${m.key}`} tooltip={m.title}>
                        <Link to="/m/$module" params={{ module: m.key }}><m.icon /><span>{m.title}</span></Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          );
        })}
        {roles.includes("admin") ? (
          <SidebarGroup>
            <SidebarGroupLabel className="text-sidebar-foreground/55">Admin</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={path === "/admin/users"} tooltip={USERS_MODULE.title}>
                    <Link to="/admin/users"><USERS_MODULE.icon /><span>{USERS_MODULE.title}</span></Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ) : null}
      </SidebarContent>
      <SidebarFooter>
        <div className="px-2 pb-2 text-xs text-sidebar-foreground/60 group-data-[collapsible=icon]:hidden">
          Role: {roles.map((r) => ROLE_LABEL[r]).join(", ") || "none assigned"}
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
