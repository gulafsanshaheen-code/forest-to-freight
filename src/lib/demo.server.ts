import { APP, DEMO_USERS, type AppRole } from "@/config/app";

/** Creates (if missing) the fixed demo account for a role, confirmed, with its role and a welcome notification. */
export async function ensureDemoAccount(role: AppRole) {
  const demo = DEMO_USERS.find((d) => d.role === role);
  if (!demo) throw new Error("Unknown demo role");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  let userId: string | undefined;
  const created = await supabaseAdmin.auth.admin.createUser({
    email: demo.email,
    password: APP.demoPassword,
    email_confirm: true,
    user_metadata: { full_name: demo.name },
  });
  if (created.data.user) {
    userId = created.data.user.id;
  } else {
    const { data } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 200 });
    userId = data.users.find((u) => u.email === demo.email)?.id;
  }
  if (!userId) throw new Error("Could not prepare demo account");

  await supabaseAdmin.from("profiles").upsert({ id: userId, email: demo.email, full_name: demo.name, job_title: demo.title });
  await supabaseAdmin.from("user_roles").upsert({ user_id: userId, role }, { onConflict: "user_id,role", ignoreDuplicates: true });

  const { count } = await supabaseAdmin.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", userId);
  if (!count) {
    await supabaseAdmin.from("notifications").insert([
      { user_id: userId, title: `Welcome, ${demo.name.split(" ")[0]}`, body: `You're signed in with the ${role} role.` },
      { user_id: userId, title: "MV Pacific Hanse arriving Hamburg", body: "Chile–Hamburg container programme is progressing.", link: "/dashboard" },
      { user_id: userId, title: "Invoice INV-2026-1022 overdue", body: "Elbe Fensterbau — EUR 17,400 is 17 days late." },
    ]);
  }
  return { email: demo.email };
}
