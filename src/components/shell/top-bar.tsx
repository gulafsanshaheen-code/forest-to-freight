import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, LogOut, Moon, Search, Sun, Cookie } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command";
import { useTheme } from "@/hooks/use-theme";
import { ROLE_LABEL, type AppRole } from "@/config/app";
import { visibleModules } from "@/config/modules";
import { openCookieSettings } from "@/components/cookie-banner";

type Me = { id: string; name: string; email: string; title: string | null; roles: AppRole[] };

export function TopBar({ me }: { me: Me }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { theme, toggle } = useTheme();
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearchOpen((o) => !o); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const companies = useQuery({
    queryKey: ["search-companies"],
    enabled: searchOpen,
    queryFn: async () => (await supabase.from("companies").select("id,name,kind,country").order("name")).data ?? [],
  });

  const notifications = useQuery({
    queryKey: ["notifications", me.id],
    queryFn: async () =>
      (await supabase.from("notifications").select("*").eq("user_id", me.id).order("created_at", { ascending: false }).limit(20)).data ?? [],
  });
  const unread = (notifications.data ?? []).filter((n) => !n.read).length;
  const markAll = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("notifications").update({ read: true }).eq("user_id", me.id).eq("read", false);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications", me.id] }),
  });

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  const initials = me.name.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-card/95 px-3 backdrop-blur md:px-5">
      <SidebarTrigger aria-label="Toggle sidebar" />
      <Button
        variant="ghost"
        type="button"
        onClick={() => setSearchOpen(true)}
        className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-md border bg-background px-4 text-sm text-muted-foreground transition hover:border-ring md:max-w-md"
      >
        <Search className="h-4 w-4 shrink-0" />
        <span className="truncate">Search workspace…</span>
        <kbd className="ml-auto hidden rounded bg-muted px-1.5 text-xs sm:inline">Ctrl K</kbd>
      </Button>
      <div className="ml-auto flex items-center gap-1">
        <Button variant="ghost" size="icon" onClick={toggle} aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}>
          {theme === "dark" ? <Sun /> : <Moon />}
        </Button>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="relative" aria-label={`Notifications, ${unread} unread`}>
              <Bell />
              {unread > 0 ? (
                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-oak px-1 text-[10px] font-bold text-burgundy-deep">{unread}</span>
              ) : null}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 rounded-2xl p-0">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <p className="font-semibold">Notifications</p>
              <Button variant="link" size="sm" className="h-auto p-0" disabled={unread === 0} onClick={() => markAll.mutate()}>Mark all read</Button>
            </div>
            <ul className="max-h-80 overflow-auto">
              {(notifications.data ?? []).length === 0 ? (
                <li className="px-4 py-6 text-center text-sm text-muted-foreground">You're all caught up.</li>
              ) : (
                (notifications.data ?? []).map((n) => (
                  <li key={n.id} className="border-b px-4 py-3 last:border-0">
                    <p className="flex items-center gap-2 text-sm font-medium">
                      {!n.read ? <span className="h-2 w-2 shrink-0 rounded-full bg-oak" aria-label="Unread" /> : null}
                      {n.title}
                    </p>
                    {n.body ? <p className="mt-0.5 text-xs text-muted-foreground">{n.body}</p> : null}
                  </li>
                ))
              )}
            </ul>
          </PopoverContent>
        </Popover>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-10 gap-2 rounded-full px-1.5 sm:pr-3" aria-label="User menu">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{initials}</span>
              <span className="hidden text-left leading-tight sm:block">
                <span className="block text-sm font-semibold">{me.name}</span>
                <span className="block text-xs text-muted-foreground">{me.roles.map((r) => ROLE_LABEL[r]).join(", ")}</span>
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <p>{me.name}</p>
              <p className="text-xs font-normal text-muted-foreground">{me.email}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={toggle}>{theme === "dark" ? <Sun /> : <Moon />}{theme === "dark" ? "Light mode" : "Dark mode"}</DropdownMenuItem>
            <DropdownMenuItem onSelect={openCookieSettings}><Cookie />Cookie settings</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => void signOut()}><LogOut />Sign out</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <CommandDialog open={searchOpen} onOpenChange={setSearchOpen}>
        <CommandInput placeholder="Search modules and companies…" />
        <CommandList>
          <CommandEmpty>No results.</CommandEmpty>
          <CommandGroup heading="Modules">
            <CommandItem onSelect={() => { setSearchOpen(false); void navigate({ to: "/dashboard" }); }}>Dashboard</CommandItem>
            {visibleModules(me.roles).map((m) => (
              <CommandItem key={m.key} onSelect={() => { setSearchOpen(false); void navigate({ to: "/m/$module", params: { module: m.key } }); }}>
                <m.icon />{m.title}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Companies">
            {(companies.data ?? []).map((c) => (
              <CommandItem key={c.id} value={`${c.name} ${c.country}`} onSelect={() => { setSearchOpen(false); void navigate({ to: "/m/$module", params: { module: "companies" } }); }}>
                {c.name}<span className="ml-auto text-xs text-muted-foreground">{c.kind} · {c.country}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </header>
  );
}
