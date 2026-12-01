import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { AppRole } from "@/config/app";

export const sessionQuery = queryOptions({
  queryKey: ["session-profile"],
  queryFn: async () => {
    const { data: auth } = await supabase.auth.getUser();
    const user = auth.user;
    if (!user) return null;
    const [{ data: profile }, { data: roles }] = await Promise.all([
      supabase.from("profiles").select("full_name, email, job_title").eq("id", user.id).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", user.id),
    ]);
    return {
      id: user.id,
      email: user.email ?? "",
      name: profile?.full_name || user.email || "User",
      title: profile?.job_title ?? null,
      roles: (roles ?? []).map((r) => r.role as AppRole),
    };
  },
});

export function useSession() {
  return useSuspenseQuery(sessionQuery).data;
}
