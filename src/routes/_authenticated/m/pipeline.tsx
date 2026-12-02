import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ChevronLeft, ChevronRight, KanbanSquare, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { companiesQuery, dealsQuery, gbp, productsQuery, profilesQuery, SPECIES_LIST } from "@/lib/queries";
import { m3 } from "@/lib/calc";
import { useSession } from "@/hooks/use-session";
import { canWrite } from "@/config/modules";
import { STAGES, STAGE_LABEL, moveCard, probabilityFor, type Stage } from "@/config/deals";
import { PageHeader } from "@/components/erp/page-header";
import { Field } from "@/components/erp/field";
import { APP } from "@/config/app";

export const Route = createFileRoute("/_authenticated/m/pipeline")({
  head: () => ({
    meta: [
      { title: `Pipeline — ${APP.name}` },
      { name: "description", content: "Deals from lead to won." },
      { property: "og:title", content: `Pipeline — ${APP.name}` },
      { property: "og:description", content: "Deals from lead to won." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => Promise.all([dealsQuery, companiesQuery, profilesQuery, productsQuery].map((q) => context.queryClient.ensureQueryData(q as typeof dealsQuery))),
  component: PipelinePage,
  errorComponent: () => <p className="text-destructive">The pipeline didn't load. Please refresh.</p>,
  notFoundComponent: () => <p>Not found.</p>,
});

type Deal = ReturnType<typeof useDeals>[number];
function useDeals() { return useSuspenseQuery(dealsQuery).data; }

type Form = { id?: string; title: string; company_id: string; stage: Stage; value: string; probability: string; expected_close: string; species: string; volume_m3: string };
const ALL = "__all";

function PipelinePage() {
  const me = useSession();
  const qc = useQueryClient();
  const allDeals = useDeals();
  const navigate = useNavigate();
  const { data: companies } = useSuspenseQuery(companiesQuery);
  const { data: people } = useSuspenseQuery(profilesQuery);
  const { data: products } = useSuspenseQuery(productsQuery);
  const species = SPECIES_LIST(products);
  const [fOwner, setFOwner] = useState(ALL);
  const [fSpecies, setFSpecies] = useState(ALL);
  const [fCountry, setFCountry] = useState(ALL);
  const countries = Array.from(new Set(allDeals.map((d) => d.companies?.country).filter((c): c is string => !!c))).sort();
  const deals = allDeals.filter((d) => (fOwner === ALL || d.owner_id === fOwner) && (fSpecies === ALL || d.species === fSpecies) && (fCountry === ALL || d.companies?.country === fCountry));
  const editable = canWrite(me?.roles ?? [], "deals");
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<{ stage: Stage; index: number } | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});

  const move = useMutation({
    // `changed` is computed once at call time: the optimistic update re-renders before this runs.
    mutationFn: async ({ id, stage, changed }: { id: string; stage: Stage; changed: Deal[] }) => {
      const updates = changed.map((c) => {
        const patch: { stage: Stage; position: number; probability?: number } = { stage: c.stage, position: c.position };
        if (c.id === id) patch.probability = probabilityFor(stage, c.probability);
        return supabase.from("deals").update(patch).eq("id", c.id);
      });
      const results = await Promise.all(updates);
      const err = results.find((r) => r.error);
      if (err?.error) throw err.error;
    },
    onMutate: async ({ id, stage, changed }) => {
      await qc.cancelQueries({ queryKey: ["deals"] });
      const prev = qc.getQueryData<Deal[]>(["deals"]);
      qc.setQueryData<Deal[]>(["deals"], (old) =>
        (old ?? []).map((d) => {
          const c = changed.find((x) => x.id === d.id);
          return c ? { ...d, stage: c.stage, position: c.position, probability: d.id === id ? probabilityFor(stage, d.probability) : d.probability } : d;
        }),
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => { if (ctx?.prev) qc.setQueryData(["deals"], ctx.prev); toast.error("Couldn't move the deal."); },
    onSettled: () => void qc.invalidateQueries({ queryKey: ["deals"] }),
    onSuccess: (_d, v) => v.stage === "won" && toast.success("Deal won 🎉"),
  });

  const moveTo = (id: string, stage: Stage, index: number) => move.mutate({ id, stage, changed: moveCard(allDeals, id, stage, index) });

  const save = useMutation({
    mutationFn: async (f: Form) => {
      const row = {
        title: f.title.trim(), company_id: f.company_id, stage: f.stage,
        value: Number(f.value), probability: probabilityFor(f.stage, Number(f.probability)),
        expected_close: f.expected_close || null, species: f.species || null, volume_m3: Number(f.volume_m3) || 0,
      };
      if (f.id) {
        const { error } = await supabase.from("deals").update(row).eq("id", f.id);
        if (error) throw error;
      } else {
        const position = allDeals.filter((d) => d.stage === f.stage).length;
        const { error } = await supabase.from("deals").insert({ ...row, position, owner_id: me?.id ?? null });
        if (error) throw error;
      }
    },
    onSuccess: (_d, f) => { toast.success(f.id ? "Deal saved" : "Deal created"); setForm(null); void qc.invalidateQueries({ queryKey: ["deals"] }); },
    onError: () => toast.error("Couldn't save the deal."),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("deals").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { toast.success("Deal deleted"); setForm(null); void qc.invalidateQueries({ queryKey: ["deals"] }); },
    onError: () => toast.error("Couldn't delete the deal."),
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    const errs: typeof errors = {};
    if (!form.title.trim()) errs.title = "Title is required";
    if (!form.company_id) errs.company_id = "Choose a company";
    const v = Number(form.value);
    if (!Number.isFinite(v) || v < 0) errs.value = "Enter a value of EUR 0 or more";
    const p = Number(form.probability);
    if (!Number.isInteger(p) || p < 0 || p > 100) errs.probability = "Whole number from 0 to 100";
    setErrors(errs);
    if (Object.keys(errs).length === 0) save.mutate(form);
  }

  const openTotal = deals.filter((d) => d.stage !== "won" && d.stage !== "lost").reduce((s, d) => s + Number(d.value), 0);
  const weighted = deals.filter((d) => d.stage !== "lost").reduce((s, d) => s + (Number(d.value) * d.probability) / 100, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        icon={KanbanSquare}
        title="Pipeline"
        subtitle={`${gbp(openTotal)} open · ${gbp(weighted)} weighted · drag cards or use the arrows`}
        action={editable ? <Button className="rounded-full" onClick={() => { setErrors({}); setForm({ title: "", company_id: "", stage: "lead", value: "", probability: "10", expected_close: "", species: "", volume_m3: "" }); }}><Plus />New deal</Button> : null}
      />
      {!editable ? <p className="text-sm text-muted-foreground">Your role can view the pipeline but not change it.</p> : null}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter deals">
        {([["Owner", fOwner, setFOwner, people.map((p) => [p.id, p.full_name])], ["Species", fSpecies, setFSpecies, species.map((x) => [x, x])], ["Country", fCountry, setFCountry, countries.map((x) => [x, x])]] as const).map(([label, val, set, opts]) => (
          <Select key={label} value={val} onValueChange={set}>
            <SelectTrigger className="w-48 rounded-full" aria-label={`Filter by ${label.toLowerCase()}`}><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value={ALL}>All {label === "Country" ? "countries" : label === "Species" ? "species" : "owners"}</SelectItem>{opts.map(([v, l]) => <SelectItem key={v ?? ""} value={v ?? ""}>{l}</SelectItem>)}</SelectContent>
          </Select>
        ))}
        {fOwner !== ALL || fSpecies !== ALL || fCountry !== ALL ? <Button variant="ghost" className="rounded-full" onClick={() => { setFOwner(ALL); setFSpecies(ALL); setFCountry(ALL); }}>Clear filters</Button> : null}
      </div>

      <div className="-mx-4 overflow-x-auto px-4 pb-4 md:-mx-8 md:px-8">
        <div className="grid min-w-[1200px] grid-cols-6 gap-4">
          {STAGES.map((stage) => {
            const cards = deals.filter((d) => d.stage === stage).sort((a, b) => a.position - b.position);
            const total = cards.reduce((s, d) => s + Number(d.value), 0);
            const isOver = over?.stage === stage;
            return (
              <section
                key={stage}
                aria-label={`${STAGE_LABEL[stage]} column`}
                onDragOver={(e) => { if (!dragId) return; e.preventDefault(); if (!isOver || over.index > cards.length) setOver({ stage, index: cards.length }); }}
                onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null); }}
                onDrop={(e) => { e.preventDefault(); if (dragId && over) moveTo(dragId, stage, over.index); setDragId(null); setOver(null); }}
                className={`flex min-h-[420px] flex-col rounded-3xl border p-3 transition-colors ${isOver ? "border-oak bg-accent/40" : "bg-muted/40"}`}
              >
                <header className="mb-3 px-1">
                  <div className="flex items-center justify-between">
                    <h2 className="font-sans text-sm font-bold uppercase tracking-wider">{STAGE_LABEL[stage]}</h2>
                    <span className="rounded-full bg-card px-2 text-xs font-semibold">{cards.length}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{gbp(total)}</p>
                </header>
                <ol className="flex flex-1 flex-col gap-2">
                  {cards.map((d, i) => {
                    const si = STAGES.indexOf(stage);
                    const prevStage = STAGES[si - 1];
                    const nextStage = STAGES[si + 1];
                    return (
                      <li key={d.id}>
                        {isOver && over.index === i && dragId !== d.id ? <div className="mb-2 h-1.5 rounded-full bg-oak" aria-hidden /> : null}
                        <article
                          draggable={editable}
                          onDragStart={(e) => { setDragId(d.id); e.dataTransfer.effectAllowed = "move"; }}
                          onDragEnd={() => { setDragId(null); setOver(null); }}
                          onDragOver={(e) => { if (!dragId) return; e.preventDefault(); e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect(); const idx = e.clientY < r.top + r.height / 2 ? i : i + 1; if (!isOver || over.index !== idx) setOver({ stage, index: idx }); }}
                          className={`group rounded-2xl border bg-card p-3 shadow-sm transition-all duration-200 ${editable ? "cursor-grab active:cursor-grabbing" : ""} ${dragId === d.id ? "rotate-2 scale-[1.03] opacity-60 shadow-xl" : "hover:-translate-y-0.5 hover:shadow-md"}`}
                        >
                          <button type="button" className="w-full text-left" onClick={() => void navigate({ to: "/m/leads/$id", params: { id: d.id } })} aria-label={`Open lead ${d.title}`}>
                            <p className="truncate text-sm font-semibold leading-snug">{d.companies?.name}</p>
                            <p className="mt-0.5 truncate text-xs text-muted-foreground">{d.title}</p>
                            <p className="mt-1 flex justify-between gap-2 text-xs"><span className="truncate">{d.species ?? "Species tbc"}</span><span className="shrink-0 tabular-nums">{m3(Number(d.volume_m3))}</span></p>
                            {d.source === "Website" ? <span className="mt-1 inline-block rounded-full bg-accent px-2 text-[10px] font-semibold uppercase">Website</span> : null}
                            <div className="mt-2 flex items-center justify-between text-xs">
                              <span className="font-semibold tabular-nums">{gbp(Number(d.value))}</span>
                              <span className="text-muted-foreground">{d.probability}%</span>
                            </div>
                            <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-muted"><div className="animate-fill-bar h-full rounded-full bg-oak" style={{ width: `${d.probability}%` }} /></div>
                          </button>
                          {editable ? (
                            <div className="mt-2 flex justify-between">
                              <Button variant="ghost" size="icon" className="h-7 w-7" disabled={!prevStage} aria-label={prevStage ? `Move ${d.title} to ${STAGE_LABEL[prevStage]}` : "Already first stage"} onClick={() => prevStage && moveTo(d.id, prevStage, 999)}><ChevronLeft /></Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7" disabled={!nextStage} aria-label={nextStage ? `Move ${d.title} to ${STAGE_LABEL[nextStage]}` : "Already last stage"} onClick={() => nextStage && moveTo(d.id, nextStage, 999)}><ChevronRight /></Button>
                            </div>
                          ) : null}
                        </article>
                      </li>
                    );
                  })}
                  {isOver && over.index >= cards.length ? <li className="h-1.5 rounded-full bg-oak" aria-hidden /> : null}
                  {cards.length === 0 && !isOver ? <li className="rounded-2xl border border-dashed p-4 text-center text-xs text-muted-foreground">Drop a deal here</li> : null}
                </ol>
              </section>
            );
          })}
        </div>
      </div>

      <Dialog open={form !== null} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="rounded-3xl">
          <DialogHeader><DialogTitle>{form?.id ? "Edit deal" : "New deal"}</DialogTitle></DialogHeader>
          {form ? (
            <form onSubmit={submit} className="space-y-4" noValidate>
              <Field label="Title" id="d-title" error={errors.title}><Input id="d-title" value={form.title} maxLength={140} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
              <Field label="Company" id="d-company" error={errors.company_id}>
                <Select value={form.company_id} onValueChange={(v) => setForm({ ...form, company_id: v })}>
                  <SelectTrigger id="d-company"><SelectValue placeholder="Choose a company" /></SelectTrigger>
                  <SelectContent>{companies.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Stage" id="d-stage">
                  <Select value={form.stage} onValueChange={(v) => setForm({ ...form, stage: v as Stage, probability: String(probabilityFor(v as Stage, Number(form.probability))) })}>
                    <SelectTrigger id="d-stage"><SelectValue /></SelectTrigger>
                    <SelectContent>{STAGES.map((s) => <SelectItem key={s} value={s}>{STAGE_LABEL[s]}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
                <Field label="Expected close" id="d-close"><Input id="d-close" type="date" value={form.expected_close} onChange={(e) => setForm({ ...form, expected_close: e.target.value })} /></Field>
                <Field label="Species" id="d-species">
                  <Select value={form.species} onValueChange={(v) => setForm({ ...form, species: v })}>
                    <SelectTrigger id="d-species"><SelectValue placeholder="Choose species" /></SelectTrigger>
                    <SelectContent>{species.map((x) => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
                <Field label="Volume (m³)" id="d-vol"><Input id="d-vol" type="number" min={0} step="0.1" value={form.volume_m3} onChange={(e) => setForm({ ...form, volume_m3: e.target.value })} /></Field>
                <Field label="Value (EUR)" id="d-value" error={errors.value}><Input id="d-value" type="number" min={0} step="100" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} /></Field>
                <Field label="Probability (%)" id="d-prob" error={errors.probability}><Input id="d-prob" type="number" min={0} max={100} value={form.probability} onChange={(e) => setForm({ ...form, probability: e.target.value })} /></Field>
              </div>
              <DialogFooter className="gap-2 sm:justify-between">
                {form.id ? <Button type="button" variant="ghost" className="text-destructive" onClick={() => form.id && remove.mutate(form.id)}><Trash2 />Delete</Button> : <span />}
                <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={() => setForm(null)}>Cancel</Button>
                  <Button type="submit" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save deal"}</Button>
                </div>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
