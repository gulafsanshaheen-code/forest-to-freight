import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, Bell, Check, FilePlus2, Mail, NotebookPen, Phone, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field } from "@/components/erp/field";
import { Panel, StatusBadge } from "@/components/erp/kit";
import { companiesQuery, productsQuery, profilesQuery, SPECIES_LIST } from "@/lib/queries";
import { STAGES, STAGE_LABEL, probabilityFor, type Stage } from "@/config/deals";
import { canWrite } from "@/config/modules";
import { useSession } from "@/hooks/use-session";
import { createQuoteFromDeal } from "@/lib/sales";
import { fmtDate, m3, money } from "@/lib/calc";
import { pageHead } from "@/lib/head";

const leadQuery = (id: string) => queryOptions({
  queryKey: ["lead", id],
  queryFn: async () => {
    const [d, a, q, c] = await Promise.all([
      supabase.from("deals").select("*, companies(name, country)").eq("id", id).maybeSingle(),
      supabase.from("activities").select("*").eq("deal_id", id).order("created_at", { ascending: false }),
      supabase.from("quotes").select("id, number, status, total, currency").eq("deal_id", id).order("created_at"),
      supabase.from("contacts").select("id, full_name, company_id").order("full_name"),
    ]);
    if (d.error) throw d.error;
    if (!d.data) throw notFound();
    return { deal: d.data, activities: a.data ?? [], quotes: q.data ?? [], contacts: c.data ?? [] };
  },
});

export const Route = createFileRoute("/_authenticated/m/leads/$id")({
  head: () => pageHead("Lead", "Lead detail, activity timeline and reminders."),
  loader: ({ context, params }) => Promise.all([
    context.queryClient.ensureQueryData(leadQuery(params.id)),
    context.queryClient.ensureQueryData(companiesQuery), context.queryClient.ensureQueryData(profilesQuery), context.queryClient.ensureQueryData(productsQuery),
  ]),
  component: LeadPage,
  errorComponent: () => <p className="text-destructive">This lead didn't load. Please refresh.</p>,
  notFoundComponent: () => <p>That lead no longer exists. <Link to="/m/$module" params={{ module: "pipeline" }} className="underline">Back to pipeline</Link></p>,
});

const KINDS = [{ k: "call", label: "Log call", icon: Phone }, { k: "email", label: "Log email", icon: Mail }, { k: "note", label: "Add note", icon: NotebookPen }] as const;

function LeadPage() {
  const { id } = Route.useParams();
  const me = useSession();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { deal, activities, quotes, contacts } = useSuspenseQuery(leadQuery(id)).data;
  const { data: companies } = useSuspenseQuery(companiesQuery);
  const { data: people } = useSuspenseQuery(profilesQuery);
  const { data: products } = useSuspenseQuery(productsQuery);
  const editable = canWrite(me?.roles ?? [], "deals");
  const canQuote = canWrite(me?.roles ?? [], "quotes");
  const [f, setF] = useState({
    title: deal.title, company_id: deal.company_id, contact_id: deal.contact_id ?? "", stage: deal.stage as Stage, species: deal.species ?? "",
    volume_m3: String(deal.volume_m3), value: String(deal.value), probability: String(deal.probability), expected_close: deal.expected_close ?? "", owner_id: deal.owner_id ?? "", notes: deal.notes ?? "",
  });
  const [err, setErr] = useState<Record<string, string>>({});
  const [kind, setKind] = useState<"call" | "email" | "note">("call");
  const [note, setNote] = useState("");
  const [remind, setRemind] = useState({ at: "", text: "" });
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["lead", id] }); void qc.invalidateQueries({ queryKey: ["deals"] }); };

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("deals").update({
        title: f.title.trim(), company_id: f.company_id, contact_id: f.contact_id || null, stage: f.stage, species: f.species || null,
        volume_m3: Number(f.volume_m3) || 0, value: Number(f.value), probability: probabilityFor(f.stage, Number(f.probability)),
        expected_close: f.expected_close || null, owner_id: f.owner_id || null, notes: f.notes.trim() || null,
      }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Lead saved"); refresh(); },
    onError: () => toast.error("Couldn't save the lead."),
  });
  const remove = useMutation({
    mutationFn: async () => { const { error } = await supabase.from("deals").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { toast.success("Lead deleted"); void qc.invalidateQueries({ queryKey: ["deals"] }); void navigate({ to: "/m/$module", params: { module: "pipeline" } }); },
    onError: () => toast.error("Couldn't delete — remove its quotes first."),
  });
  const log = useMutation({
    mutationFn: async (a: { kind: string; notes: string; due_at?: string }) => {
      const { error } = await supabase.from("activities").insert({ deal_id: id, company_id: deal.company_id, kind: a.kind, notes: a.notes, due_at: a.due_at ?? null, done: false, user_id: me?.id ?? null });
      if (error) throw error;
    },
    onSuccess: (_d, a) => { toast.success(a.kind === "reminder" ? "Reminder set" : "Activity logged"); setNote(""); setRemind({ at: "", text: "" }); refresh(); },
    onError: () => toast.error("Couldn't save the activity."),
  });
  const toggle = useMutation({
    mutationFn: async (a: { id: string; done: boolean }) => { const { error } = await supabase.from("activities").update({ done: a.done }).eq("id", a.id); if (error) throw error; },
    onSuccess: refresh,
  });
  const quote = useMutation({
    mutationFn: () => createQuoteFromDeal({ id, company_id: f.company_id, species: f.species || null, volume_m3: Number(f.volume_m3), value: Number(f.value) }),
    onSuccess: (qid) => { void qc.invalidateQueries({ queryKey: ["quotes"] }); void navigate({ to: "/m/quotes/$id", params: { id: qid } }); },
    onError: () => toast.error("Couldn't create the quote."),
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const x: Record<string, string> = {};
    if (!f.title.trim()) x["title"] = "Title is required";
    if (!(Number(f.value) >= 0)) x["value"] = "Enter EUR 0 or more";
    const p = Number(f.probability); if (!Number.isInteger(p) || p < 0 || p > 100) x["probability"] = "0 to 100";
    if (!(Number(f.volume_m3) >= 0)) x["volume_m3"] = "Enter 0 or more";
    setErr(x);
    if (!Object.keys(x).length) save.mutate();
  }
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const sel = (k: keyof typeof f, opts: [string, string][], placeholder: string, idv: string) => (
    <Select value={f[k]} onValueChange={set(k)} disabled={!editable}>
      <SelectTrigger id={idv}><SelectValue placeholder={placeholder} /></SelectTrigger>
      <SelectContent>{opts.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
    </Select>
  );

  return (
    <div className="space-y-6">
      <Link to="/m/$module" params={{ module: "pipeline" }} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Pipeline</Link>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold uppercase tracking-widest text-oak-deep">{STAGE_LABEL[deal.stage as Stage]} · {deal.source}</p>
          <h1 className="truncate text-3xl font-semibold">{deal.companies?.name}</h1>
          <p className="text-muted-foreground">{deal.title} · {m3(Number(deal.volume_m3))} · {money(Number(deal.value))}</p>
        </div>
        {canQuote ? <Button className="rounded-full" onClick={() => quote.mutate()} disabled={quote.isPending}><FilePlus2 />Create quote</Button> : null}
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title="Lead details">
          <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
            <div className="sm:col-span-2"><Field label="Title" id="l-title" error={err["title"]}><Input id="l-title" value={f.title} maxLength={140} disabled={!editable} onChange={(e) => set("title")(e.target.value)} /></Field></div>
            <Field label="Customer" id="l-co">{sel("company_id", companies.map((c) => [c.id, c.name]), "Choose", "l-co")}</Field>
            <Field label="Contact" id="l-ct">{sel("contact_id", contacts.filter((c) => c.company_id === f.company_id).map((c) => [c.id, c.full_name]), "No contact", "l-ct")}</Field>
            <Field label="Stage" id="l-stage">{sel("stage", STAGES.map((s) => [s, STAGE_LABEL[s]]), "", "l-stage")}</Field>
            <Field label="Owner" id="l-owner">{sel("owner_id", people.map((p) => [p.id, p.full_name]), "Unassigned", "l-owner")}</Field>
            <Field label="Species" id="l-sp">{sel("species", SPECIES_LIST(products).map((s) => [s, s]), "Choose", "l-sp")}</Field>
            <Field label="Volume (m³)" id="l-vol" error={err["volume_m3"]}><Input id="l-vol" type="number" min={0} step="0.1" value={f.volume_m3} disabled={!editable} onChange={(e) => set("volume_m3")(e.target.value)} /></Field>
            <Field label="Value (EUR)" id="l-val" error={err["value"]}><Input id="l-val" type="number" min={0} value={f.value} disabled={!editable} onChange={(e) => set("value")(e.target.value)} /></Field>
            <Field label="Probability (%)" id="l-prob" error={err["probability"]}><Input id="l-prob" type="number" min={0} max={100} value={f.probability} disabled={!editable} onChange={(e) => set("probability")(e.target.value)} /></Field>
            <Field label="Expected close" id="l-close"><Input id="l-close" type="date" value={f.expected_close} disabled={!editable} onChange={(e) => set("expected_close")(e.target.value)} /></Field>
            <div className="sm:col-span-2"><Field label="Notes" id="l-notes"><Textarea id="l-notes" rows={3} maxLength={2000} value={f.notes} disabled={!editable} onChange={(e) => set("notes")(e.target.value)} /></Field></div>
            {editable ? (
              <div className="flex justify-between gap-2 sm:col-span-2">
                <Button type="button" variant="ghost" className="text-destructive" onClick={() => { if (confirm("Delete this lead?")) remove.mutate(); }}><Trash2 />Delete</Button>
                <Button type="submit" disabled={save.isPending}><Save />{save.isPending ? "Saving…" : "Save lead"}</Button>
              </div>
            ) : null}
          </form>
          {quotes.length ? (
            <div className="mt-6 border-t pt-4">
              <h3 className="mb-2 text-sm font-bold">Quotes</h3>
              <ul className="space-y-2">{quotes.map((q) => (
                <li key={q.id}><Link to="/m/quotes/$id" params={{ id: q.id }} className="flex items-center justify-between rounded-2xl border p-3 hover:bg-accent/40"><span className="font-medium">{q.number}</span><span className="flex items-center gap-2">{money(Number(q.total), q.currency)}<StatusBadge status={q.status} /></span></Link></li>
              ))}</ul>
            </div>
          ) : null}
        </Panel>

        <div className="space-y-6">
          <Panel title="Log activity">
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Activity type">
              {KINDS.map(({ k, label, icon: I }) => <Button key={k} type="button" size="sm" role="radio" aria-checked={kind === k} variant={kind === k ? "default" : "outline"} className="rounded-full" onClick={() => setKind(k)}><I />{label}</Button>)}
            </div>
            <form className="mt-3 space-y-2" onSubmit={(e) => { e.preventDefault(); if (note.trim()) log.mutate({ kind, notes: note.trim().slice(0, 2000) }); else toast.error("Write a short note first."); }}>
              <Textarea aria-label="Activity notes" rows={3} maxLength={2000} placeholder={kind === "call" ? "Who you spoke to and what was agreed…" : kind === "email" ? "Subject and summary…" : "Note…"} value={note} onChange={(e) => setNote(e.target.value)} />
              <Button type="submit" size="sm" disabled={log.isPending}>Save</Button>
            </form>
            <form className="mt-5 space-y-2 border-t pt-4" onSubmit={(e) => { e.preventDefault(); if (!remind.at || !remind.text.trim()) { toast.error("Pick a date and write what to do."); return; } log.mutate({ kind: "reminder", notes: remind.text.trim().slice(0, 500), due_at: new Date(remind.at).toISOString() }); }}>
              <p className="flex items-center gap-2 text-sm font-semibold"><Bell className="h-4 w-4" />Set reminder</p>
              <div className="grid gap-2 sm:grid-cols-[auto_minmax(0,1fr)]">
                <Input type="datetime-local" aria-label="Reminder date and time" value={remind.at} onChange={(e) => setRemind({ ...remind, at: e.target.value })} />
                <Input aria-label="Reminder text" placeholder="Follow up on moisture spec" maxLength={500} value={remind.text} onChange={(e) => setRemind({ ...remind, text: e.target.value })} />
              </div>
              <Button type="submit" size="sm" variant="outline">Add reminder</Button>
            </form>
          </Panel>
          <Panel title="Timeline">
            {activities.length === 0 ? <p className="text-sm text-muted-foreground">No activity yet.</p> : null}
            <ol className="relative space-y-4 border-l pl-5">
              {activities.map((a) => (
                <li key={a.id} className="relative">
                  <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-card bg-oak" aria-hidden />
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{a.kind}{a.due_at ? ` · due ${new Date(a.due_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}` : ""}</p>
                      <p className={`text-sm ${a.done ? "line-through opacity-60" : ""}`}>{a.notes}</p>
                      <p className="text-xs text-muted-foreground">{fmtDate(a.created_at)}</p>
                    </div>
                    {a.kind === "reminder" ? <Button size="sm" variant={a.done ? "secondary" : "outline"} className="shrink-0 rounded-full" onClick={() => toggle.mutate({ id: a.id, done: !a.done })} aria-pressed={a.done}><Check />{a.done ? "Done" : "Mark done"}</Button> : null}
                  </div>
                </li>
              ))}
            </ol>
          </Panel>
        </div>
      </div>
    </div>
  );
}
