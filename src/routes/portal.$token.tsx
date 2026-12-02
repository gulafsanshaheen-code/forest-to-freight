import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useQuery } from '@tanstack/react-query';
import { useState } from "react";
import { CheckCircle2, PenLine } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/erp/field";
import { Proforma } from "@/components/erp/proforma";
import { PrintButton } from "@/components/erp/kit";
import { LogoMark } from "@/components/brand/illustrations";
import { acceptQuoteOnline, getPortalQuote } from "@/lib/public.functions";
import { acceptSchema } from "@/lib/public-schemas";
import { APP } from "@/config/app";
import { pageHead } from "@/lib/head";
import { TrustSignals } from '@/components/site/trust-signals';

export const Route = createFileRoute("/portal/$token")({
  ssr:false,
  head: () => pageHead("Your quote", "Review and accept your timber quote.", { noindex: true }),
  component: PortalAccess,
  errorComponent: () => <Shell><p className="text-destructive">This quote couldn't load. Please try again.</p></Shell>,
  notFoundComponent: () => <Shell><h1 className="text-3xl font-semibold">Quote not found</h1><p className="mt-2 text-muted-foreground">The link may be wrong or out of date. Please ask your contact for a new one.</p></Shell>,
});

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="no-print bg-burgundy text-cream"><div className="mx-auto flex max-w-4xl items-center gap-2 px-6 py-4"><LogoMark className="h-7 w-7 text-oak" /><span className="font-display text-lg font-semibold">{APP.name}</span><span className="ml-auto text-sm text-cream/70">Customer portal</span></div></header>
      <TrustSignals/>
      <main id="main" className="mx-auto max-w-4xl space-y-6 px-6 py-10">{children}</main>
    </div>
  );
}

function PortalAccess(){
 const {token}=Route.useParams();const fetch=useServerFn(getPortalQuote);
 const q=useQuery({queryKey:['buyer-quote',token],queryFn:()=>fetch({data:{token}}),retry:false});
 if(q.isLoading)return <Shell><p>Checking buyer access…</p></Shell>;
 if(q.error||!q.data)return <Shell><h1 className="text-2xl font-semibold">Verified B2B access required</h1><p>Sign in, complete VAT verification and verify your authenticator before reopening this quote link.</p><Button asChild><Link to="/b2b">Buyer portal</Link></Button></Shell>;
 return <Portal q={q.data}/>;
}
function Portal({q}:{q:NonNullable<Awaited<ReturnType<typeof getPortalQuote>>>}) {
  const { token } = Route.useParams();
  const router = useRouter();
  const accept = useServerFn(acceptQuoteOnline);
  const [f, setF] = useState({ name: "", date: new Date().toISOString().slice(0, 10), agree: false });
  const [err, setErr] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const accepted = q.status === "accepted" || done;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const r = acceptSchema.safeParse({ token, ...f });
    if (!r.success) { setErr(Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message]))); return; }
    setErr({}); setBusy(true);
    try {
      const res = await accept({ data: r.data });
      if (!res.ok) setErr({ form: res.error });
      else { setDone(true); await router.invalidate(); }
    } catch { setErr({ form: "Something went wrong. Please try again." }); }
    finally { setBusy(false); }
  }

  return (
    <Shell>
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-sm font-semibold uppercase tracking-widest text-oak-deep">Quote for {q.customer.name}</p><h1 className="text-3xl font-semibold">{q.number}</h1></div>
        <PrintButton label="Download PDF" />
      </div>
      <div className="print-area"><Proforma q={q} /></div>
      <section className="no-print rounded-3xl border bg-card p-6" aria-labelledby="sign-h">
        {accepted ? (
          <div className="flex items-start gap-3" role="status"><CheckCircle2 className="h-6 w-6 shrink-0 text-oak" /><div><h2 id="sign-h" className="text-xl font-semibold">Thank you — quote accepted</h2><p className="text-muted-foreground">{q.signed_name ? `Signed by ${q.signed_name} on ${q.signed_date}.` : "Your acceptance is recorded."} Our team will confirm the order and delivery details.</p></div></div>
        ) : (
          <form onSubmit={submit} className="space-y-4" noValidate>
            <h2 id="sign-h" className="flex items-center gap-2 text-xl font-semibold"><PenLine className="h-5 w-5" />Accept and sign</h2>
            <p className="text-sm text-muted-foreground">Typing your name below acts as your electronic signature on this pro-forma.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" id="sg-name" error={err["name"]}><Input id="sg-name" autoComplete="name" maxLength={100} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
              <Field label="Date" id="sg-date" error={err["date"]}><Input id="sg-date" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
            </div>
            {f.name.trim() ? <p className="font-display text-3xl italic" aria-hidden>{f.name}</p> : null}
            <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={f.agree} onChange={(e) => setF({ ...f, agree: e.target.checked })} />I accept this quote on behalf of {q.customer.name} on the terms shown.</label>
            {err["agree"] ? <p className="text-xs font-medium text-destructive" role="alert">{err["agree"]}</p> : null}
            {err["form"] ? <p className="text-sm font-medium text-destructive" role="alert">{err["form"]}</p> : null}
            <Button type="submit" size="lg" className="rounded-full" disabled={busy}>{busy ? "Accepting…" : "Accept quote"}</Button>
          </form>
        )}
      </section>
    </Shell>
  );
}
