import { Outlet, useRouterState } from "@tanstack/react-router";
import { Suspense } from "react";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { useSession } from "@/hooks/use-session";
import { AppSidebar } from "./app-sidebar";
import { TopBar } from "./top-bar";

function ShellInner() {
  const me = useSession();
  const path = useRouterState({ select: (s) => s.location.pathname });
  if (!me) return null;
  return (
    <SidebarProvider>
      <div className="workspace flex min-h-screen w-full">
        <AppSidebar roles={me.roles} />
        <SidebarInset className="min-w-0 bg-background">
          <TopBar me={me} />
          <main id="main" key={path} className="animate-page-in flex-1 p-5 md:px-10 md:py-8">
            <Outlet />
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}

export function AppShell() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <ShellInner />
    </Suspense>
  );
}
