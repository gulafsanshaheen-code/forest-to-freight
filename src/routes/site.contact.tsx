import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { CheckCircle2, Mail, MapPin, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field } from "@/components/erp/field";
import { CargoShip } from "@/components/brand/illustrations";
import { publicProductsQuery } from "@/components/site/public-products";
import { submitQuoteRequest } from "@/lib/public.functions";
import { quoteRequestSchema } from "@/lib/public-schemas";
import { FORMS, INCOTERMS } from "@/config/trade";
import { PORTS } from "@/config/ports";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/site/contact")({
  validateSearch: (s: Record<string, unknown>): { species?: string } => (typeof s["species"] === "string" ? { species: s["species"].slice(0, 80) } : {}),
  head: () => pageHead("Contact and quote request", "Request a timber quote: species, sizes, volume and destination."),
  loader: ({ context }) => context.queryClient.ensureQueryData(publicProductsQuery),
  component: Contact,
  errorComponent: () => <p className="p-10 text-destructive">This page didn't load. Please refresh.</p>,
  notFoundComponent: () => <p className="p-10">Not found.</p>,
});

type F = { name: string; company: string; email: string; phone: string; country: string; species: string; form: string; grade: string; volume: string; volume_unit: "m3" | "cuft"; destination_port: string; incoterm: string; message: string; website: string };

function Contact() {
  const search = Route.useSearch();
  const { data: products } = useSuspenseQuery(publicProductsQuery);
  const species = Array.from(new Set(products.map((p) => p.species))).sort();
  const submit = useServerFn(submitQuoteRequest);
  const [f, setF] = useState<F>({ name: "", company: "", email: "", phone: "", country: "Germany", species: search.species ?? "", form: "Sawn", grade: "", volume: "", volume_unit: "m3", destination_port: "Hamburg", incoterm: "CIF Hamburg", message: "", website: "" });
  const [err, setErr] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const grades = Array.from(new Set(products.filter((p) => p.species === f.species).map((p) => p.grade)));
  const set = (k: keyof F) => (v: string) => setF({ ...f, [k]: v });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const r = quoteRequestSchema.safeParse({ ...f, volume: f.volume === "" ? undefined : Number(f.volume) });
    if (!r.success) { setErr(Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message]))); return; }
    setErr({}); setBusy(true);
    try {
      const res = await submit({ data: r.data });
      if (res.ok) { setDone(true); window.scrollTo({ top: 0 }); } else setErr({ form: res.error });
    } catch { setErr({ form: "Something went wrong sending your request. Please try again." }); }
    finally { setBusy(false); }
  }

  if (done) return (
    <div className="mx-auto max-w-2xl px-6 py-20 text-center" role="status">
      <div className="mx-auto w-64 rounded-[2rem] bg-burgundy p-4"><CargoShip className="w-full" aria-hidden /></div>
      <CheckCircle2 className="mx-auto mt-8 h-10 w-10 text-oak" />
      <h1 className="mt-4 font-display text-4xl font-semibold">Thanks, {f.name.split(" ")[0]} — request received</h1>
      <p className="mt-3 text-muted-foreground">Our sales team has your request for {f.volume} {f.volume_unit === "m3" ? "m³" : "ft³"} of {f.species}. We'll reply to {f.email}.</p>
      <Button asChild className="mt-8 rounded-full"><Link to="/site/products">Back to products</Link></Button>
    </div>
  );

  const sel = (k: keyof F, opts: readonly string[], id: string, placeholder = "Choose") => (
    <Select value={f[k]} onValueChange={set(k)}><SelectTrigger id={id}><SelectValue placeholder={placeholder} /></SelectTrigger><SelectContent>{opts.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select>
  );
  const input = (k: keyof F, label: string, props: React.ComponentProps<typeof Input> = {}) => (
    <Field label={label} id={`rq-${k}`} error={err[k]}><Input id={`rq-${k}`} value={f[k]} onChange={(e) => set(k)(e.target.value)} aria-invalid={!!err[k]} {...props} /></Field>
  );

  return (
    <div className="mx-auto grid max-w-7xl gap-12 px-6 py-16 lg:grid-cols-[1fr_2fr]">
      <aside>
        <h1 className="font-display text-5xl font-semibold">Request a quote</h1>
        <p className="mt-3 text-muted-foreground">Tell us what you need. The public catalogue is high-level. Pricing and availability require verified B2B access.</p>
        <ul className="mt-8 space-y-3 text-sm">
          <li className="flex gap-2"><MapPin className="h-4 w-4 text-oak" />Hamburg, Germany · address pending</li>
          <li className="flex gap-2"><Phone className="h-4 w-4 text-oak" />German telephone contact pending</li>
          <li className="flex gap-2"><Mail className="h-4 w-4 text-oak" />sales@example.com (placeholder)</li>
        </ul>
      </aside>
      <form onSubmit={onSubmit} noValidate className="grid gap-5 rounded-[2rem] border bg-card p-6 sm:grid-cols-2 md:p-8" aria-label="Quote request">
        {input("name", "Your name", { autoComplete: "name", maxLength: 100 })}
        {input("company", "Company", { autoComplete: "organization", maxLength: 120 })}
        {input("email", "Email", { type: "email", autoComplete: "email", maxLength: 255 })}
        {input("phone", "Phone or WhatsApp", { type: "tel", autoComplete: "tel", maxLength: 30 })}
        {input("country", "Country", { autoComplete: "country-name", maxLength: 60 })}
        <Field label="Species" id="rq-species" error={err["species"]}>{sel("species", species, "rq-species")}</Field>
        <Field label="Form" id="rq-form" error={err["form"]}>{sel("form", FORMS, "rq-form")}</Field>
        <Field label="Grade (optional)" id="rq-grade">{grades.length ? sel("grade", grades, "rq-grade", "Any grade") : <Input id="rq-grade" maxLength={60} value={f.grade} onChange={(e) => set("grade")(e.target.value)} />}</Field>
        <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-2">
          {input("volume", "Volume", { type: "number", min: 0, step: "0.1", inputMode: "decimal" })}
          <Field label="Unit" id="rq-unit"><Select value={f.volume_unit} onValueChange={(v) => setF({ ...f, volume_unit: v as "m3" | "cuft" })}><SelectTrigger id="rq-unit"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="m3">m³</SelectItem><SelectItem value="cuft">cubic ft</SelectItem></SelectContent></Select></Field>
        </div>
        <Field label="Destination port (optional)" id="rq-port"><Input id="rq-port" list="rq-ports" maxLength={80} value={f.destination_port} onChange={(e) => set("destination_port")(e.target.value)} /><datalist id="rq-ports">{Object.keys(PORTS).map((p) => <option key={p} value={p} />)}</datalist></Field>
        <Field label="Incoterm" id="rq-inc" error={err["incoterm"]}>{sel("incoterm", INCOTERMS, "rq-inc")}</Field>
        <div className="sm:col-span-2"><Field label="Message (optional)" id="rq-msg" error={err["message"]}><Textarea id="rq-msg" rows={4} maxLength={2000} value={f.message} onChange={(e) => set("message")(e.target.value)} /></Field></div>
        <div className="hidden" aria-hidden><label htmlFor="rq-website">Website</label><input id="rq-website" tabIndex={-1} autoComplete="off" value={f.website} onChange={(e) => set("website")(e.target.value)} /></div>
        {err["form"] ? <p className="text-sm font-medium text-destructive sm:col-span-2" role="alert">{err["form"]}</p> : null}
        <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
          <p className="text-xs text-muted-foreground">We use your details only to reply. See our <Link to="/privacy" className="underline">privacy policy</Link>.</p>
          <Button type="submit" size="lg" className="rounded-full" disabled={busy}>{busy ? "Sending…" : "Send request"}</Button>
        </div>
      </form>
    </div>
  );
}
