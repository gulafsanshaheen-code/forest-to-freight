import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Checkbox } from "@/components/ui/checkbox";
import { APP, ROLE_LABEL, type AppRole } from "@/config/app";
import { useSession } from "@/hooks/use-session";
import { EmptyState } from "@/components/brand/empty-state";

const ROLES = Object.keys(ROLE_LABEL) as AppRole[];

const usersQuery = queryOptions({
  queryKey: ["admin-users"],
  queryFn: async () => {
    const [{ data: profiles }, { data: roles }] = await Promise.all([
      supabase.from("profiles").select("id, full_name, email, job_title").order("full_name"),
      supabase.from("user_roles").select("user_id, role"),
    ]);
    return (profiles ?? []).map((p) => ({
      ...p,
      roles: (roles ?? []).filter((r) => r.user_id === p.id).map((r) => r.role as AppRole),
    }));
  },
});

export const Route = createFileRoute("/_authenticated/admin/users")({
  head: () => ({
    meta: [
      { title: `Users & roles — ${APP.name}` },
      { name: "description", content: "Manage who can do what." },
      { property: "og:title", content: `Users & roles — ${APP.name}` },
      { property: "og:description", content: "Manage who can do what." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(usersQuery),
  component: UsersPage,
  errorComponent: () => <p className="text-destructive">Users didn't load. Please refresh.</p>,
  notFoundComponent: () => <p>Not found.</p>,
});

function UsersPage() {
  const me = useSession();
  const qc = useQueryClient();
  const { data: users } = useSuspenseQuery(usersQuery);
  const toggle = useMutation({
    mutationFn: async ({ userId, role, on }: { userId: string; role: AppRole; on: boolean }) => {
      const res = on
        ? await supabase.from("user_roles").insert({ user_id: userId, role })
        : await supabase.from("user_roles").delete().eq("user_id", userId).eq("role", role);
      if (res.error) throw res.error;
    },
    onSuccess: () => {
      toast.success("Role updated");
      void qc.invalidateQueries({ queryKey: ["admin-users"] });
      void qc.invalidateQueries({ queryKey: ["session-profile"] });
    },
    onError: () => toast.error("Only admins can change roles."),
  });

  if (!me?.roles.includes("admin")) {
    return <EmptyState art="crane" title="Admins only">Only an admin can manage users and roles.</EmptyState>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Users & roles</h1>
        <p className="text-sm text-muted-foreground">Tick a box to grant a role. Changes apply immediately.</p>
      </div>
      <div className="overflow-x-auto rounded-3xl border bg-card">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-b bg-muted/60 text-left">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">User</th>
              {ROLES.map((r) => <th key={r} scope="col" className="px-3 py-3 text-center font-semibold">{ROLE_LABEL[r]}</th>)}
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b last:border-0">
                <td className="px-4 py-3">
                  <p className="font-medium">{u.full_name}</p>
                  <p className="text-xs text-muted-foreground">{u.email}{u.job_title ? ` · ${u.job_title}` : ""}</p>
                </td>
                {ROLES.map((r) => {
                  const on = u.roles.includes(r);
                  const self = u.id === me.id && r === "admin";
                  return (
                    <td key={r} className="px-3 py-3 text-center">
                      <Checkbox
                        checked={on}
                        disabled={self || toggle.isPending}
                        aria-label={`${ROLE_LABEL[r]} role for ${u.full_name}`}
                        onCheckedChange={(v) => toggle.mutate({ userId: u.id, role: r, on: v === true })}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
