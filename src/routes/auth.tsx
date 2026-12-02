import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { APP, DEMO_USERS, ROLE_LABEL, type AppRole } from "@/config/app";
import { prepareDemoUser } from "@/lib/demo.functions";
import { CargoShip, Crane, LogoMark } from "@/components/brand/illustrations";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: `Sign in — ${APP.name}` },
      { name: "description", content: `Sign in to ${APP.name}.` },
      { property: "og:title", content: `Sign in — ${APP.name}` },
      { property: "og:description", content: `Sign in to ${APP.name}.` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const prepare = useServerFn(prepareDemoUser);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  async function signIn(e: string, p: string) {
    const { error } = await supabase.auth.signInWithPassword({ email: e, password: p });
    if (error) {
      toast.error(error.message === "Invalid login credentials" ? "Email or password is incorrect." : error.message);
      return false;
    }
    const { data: user } = await supabase.auth.getUser();
    const { data: roles } = await supabase.from('user_roles').select('role').eq('user_id', user.user?.id ?? '');
    if(roles?.some(r=>r.role==='freight_forwarder'||r.role==='customs_broker')) await navigate({to:'/partner',replace:true});
    else if(!roles?.some(r=>['admin','sales','logistics','yard','accounts','management'].includes(r.role))) await navigate({to:'/b2b',replace:true});
    else await navigate({ to: "/dashboard", replace: true });
    return true;
  }

  async function onSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    setBusy("form");
    await signIn(email.trim(), password);
    setBusy(null);
  }

  async function demo(role: AppRole) {
    setBusy(role);
    try {
      const { email: demoEmail } = await prepare({ data: { role } });
      await signIn(demoEmail, APP.demoPassword);
    } catch {
      toast.error("The demo account couldn't be prepared. Please try again.");
    }
    setBusy(null);
  }

  return (
    <main id="main" className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden overflow-hidden bg-burgundy text-cream lg:block">
        <div className="absolute -left-40 top-0 h-full w-[140%] rounded-r-[50vh] bg-burgundy-deep/40" aria-hidden />
        <div className="relative flex h-full flex-col justify-between p-12">
          <Link to="/" className="flex items-center gap-3 text-cream">
            <LogoMark className="h-9 w-9 text-oak" />
            <span className="font-display text-2xl font-semibold">{APP.name}</span>
          </Link>
          <div>
            <h1 className="max-w-md font-display text-5xl font-semibold leading-[1.05]">
              Every plank, <span className="text-oak">every port</span>, one ledger.
            </h1>
            <p className="mt-4 max-w-sm text-cream/75">{APP.tagline}</p>
          </div>
          <div className="relative h-64">
            <Crane className="absolute bottom-0 left-0 h-60" />
            <CargoShip className="absolute bottom-0 right-0 w-[70%]" />
          </div>
        </div>
      </section>

      <section className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md animate-page-in">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <LogoMark className="h-8 w-8 text-primary" />
            <span className="font-display text-xl font-semibold">{APP.name}</span>
          </div>
          <h2 className="text-3xl font-semibold">Sign in</h2>
          <p className="mt-1 text-sm text-muted-foreground">Use your work email and password.</p>

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <Button type="submit" size="lg" className="w-full rounded-full" disabled={busy !== null}>
              {busy === "form" ? <Loader2 className="animate-spin" /> : null}
              Sign in
            </Button>
          </form>
          <p className="mt-4 text-sm"><Link to="/b2b" className="underline">Register a B2B buyer account</Link></p>

          <div className="mt-10 rounded-3xl border border-dashed bg-card p-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-oak-deep">Demo only</p>
            <h3 className="mt-1 text-lg font-semibold">Sign in as…</h3>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {DEMO_USERS.map((d) => (
                <Button
                  key={d.role}
                  type="button"
                  variant="secondary"
                  className="h-auto flex-col items-start gap-0 rounded-2xl px-3 py-2 text-left"
                  disabled={busy !== null}
                  onClick={() => void demo(d.role)}
                >
                  <span className="flex items-center gap-1 font-semibold">
                    {busy === d.role ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
                    {ROLE_LABEL[d.role]}
                  </span>
                  <span className="text-xs font-normal text-muted-foreground">{d.name}</span>
                </Button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
