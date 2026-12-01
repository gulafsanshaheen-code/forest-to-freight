import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Reveal } from "@/components/brand/reveal";
import { TimberPile } from "@/components/brand/illustrations";
import { publicProductsQuery } from "@/components/site/public-products";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/site/products/")({
  head: () => pageHead("Products", "Our timber species catalogue: softwood, hardwood and panels."),
  loader: ({ context }) => context.queryClient.ensureQueryData(publicProductsQuery),
  component: Products,
  errorComponent: () => <p className="p-10 text-destructive">The catalogue didn't load. Please refresh.</p>,
  notFoundComponent: () => <p className="p-10">Not found.</p>,
});

const ALL = "__all";
function Products() {
  const { data } = useSuspenseQuery(publicProductsQuery);
  const [q, setQ] = useState(""), [form, setForm] = useState(ALL), [origin, setOrigin] = useState(ALL);
  const forms = Array.from(new Set(data.map((p) => p.form))).sort();
  const origins = Array.from(new Set(data.map((p) => p.origin))).sort();
  const rows = data.filter((p) => (form === ALL || p.form === form) && (origin === ALL || p.origin === origin) && `${p.species} ${p.grade} ${p.dimensions}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="mx-auto max-w-7xl px-6 py-16">
      <h1 className="font-display text-5xl font-semibold">Products</h1>
      <p className="mt-2 max-w-xl text-muted-foreground">Species, grades and sizes we regularly supply. Ask us about anything not listed.</p>
      <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Filter products">
        <Input aria-label="Search products" placeholder="Search species or size" value={q} onChange={(e) => setQ(e.target.value)} className="w-64 rounded-full" />
        <Select value={form} onValueChange={setForm}><SelectTrigger className="w-44 rounded-full" aria-label="Filter by form"><SelectValue /></SelectTrigger><SelectContent><SelectItem value={ALL}>All forms</SelectItem>{forms.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent></Select>
        <Select value={origin} onValueChange={setOrigin}><SelectTrigger className="w-44 rounded-full" aria-label="Filter by origin"><SelectValue /></SelectTrigger><SelectContent><SelectItem value={ALL}>All origins</SelectItem>{origins.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select>
      </div>
      <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">{rows.length} product{rows.length === 1 ? "" : "s"}</p>
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((p, i) => (
          <Reveal key={p.id} delay={(i % 3) * 80}>
            <Link to="/site/products/$id" params={{ id: p.id }} className="block h-full rounded-[2rem] border bg-card p-6 transition hover:-translate-y-1 hover:shadow-md">
              <div className="rounded-2xl bg-burgundy p-3"><TimberPile className="h-20 w-full" aria-hidden /></div>
              <h2 className="mt-4 text-xl font-semibold">{p.species}</h2>
              <p className="text-sm text-muted-foreground">{p.grade} · {p.form} · {p.dimensions}</p>
              <p className="mt-1 text-xs text-muted-foreground">Origin: {p.origin}</p>
            </Link>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
