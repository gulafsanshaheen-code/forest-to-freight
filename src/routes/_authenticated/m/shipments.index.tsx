import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowRight, Pencil, Plus, Ship } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { shipmentsQuery } from "@/lib/queries";
import { useSession } from "@/hooks/use-session";
import { canWrite } from "@/config/modules";
import { PORTS, SHIPMENT_FLOW, STATUS_LABEL, nextShipmentStep } from "@/config/ports";
import { PageHeader } from "@/components/erp/page-header";
import { Field } from "@/components/erp/field";
import { RouteMap } from "@/components/erp/route-map";
import { EmptyState } from "@/components/brand/empty-state";
import { APP } from "@/config/app";

export const Route = createFileRoute("/_authenticated/m/shipments/")({
  head: () => ({
    meta: [
      { title: `Shipments — ${APP.name}` },
      { name: "description", content: "Vessels, containers and routes." },
      { property: "og:title", content: `Shipments — ${APP.name}` },
      { property: "og:description", content: "Vessels, containers and routes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(shipmentsQuery),
  component: ShipmentsPage,
  errorComponent: () => <p className="text-destructive">Shipments didn't load. Please refresh.</p>,
  notFoundComponent: () => <p>Not found.</p>,
});

type Form = {
  id?: string; reference: string; vessel: string; direction: "import" | "export";
  origin_port: string; destination_port: string; etd: string; eta: string;
  status: string; progress: string; containers: string;
};
const PORT_NAMES = Object.keys(PORTS);
const FILTERS = ["all", "import", "export", "delivered"] as const;

function ShipmentsPage() {
  const me = useSession();
  const qc = useQueryClient();
  const { data: shipments } = useSuspenseQuery(shipmentsQuery);
  const editable = canWrite(me?.roles ?? [], "shipments");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [selected, setSelected] = useState<string | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});

  const list = shipments.filter((s) =>
    filter === "all" ? s.status !== "delivered" : filter === "delivered" ? s.status === "delivered" : s.direction === filter && s.status !== "delivered",
  );

  const save = useMutation({
    mutationFn: async (f: Form) => {
      const o = PORTS[f.origin_port];
      const d = PORTS[f.destination_port];
      const row = {
        reference: f.reference.trim().toUpperCase(), vessel: f.vessel.trim() || null, direction: f.direction,
        origin_port: f.origin_port, destination_port: f.destination_port,
        origin_lat: o?.lat ?? null, origin_lng: o?.lng ?? null, dest_lat: d?.lat ?? null, dest_lng: d?.lng ?? null,
        etd: f.etd || null, eta: f.eta || null, status: f.status,
        progress: f.status === "delivered" ? 100 : Number(f.progress), containers: Number(f.containers),
      };
      const res = f.id ? await supabase.from("shipments").update(row).eq("id", f.id) : await supabase.from("shipments").insert(row);
      if (res.error) throw res.error;
    },
    onSuccess: (_d, f) => { toast.success(f.id ? "Shipment saved" : "Shipment booked"); setForm(null); void qc.invalidateQueries({ queryKey: ["shipments"] }); void qc.invalidateQueries({ queryKey: ["dashboard"] }); },
    onError: (e: { code?: string }) => toast.error(e.code === "23505" ? "That reference is already used." : "Couldn't save the shipment."),
  });

  const advance = useMutation({
    mutationFn: async (s: { id: string; status: string; progress: number }) => {
      const next = nextShipmentStep(s.status, s.progress);
      const { error } = await supabase.from("shipments").update(next).eq("id", s.id);
      if (error) throw error;
      return next;
    },
    onSuccess: (n) => { toast.success(`Moved to ${STATUS_LABEL[n.status]}`); void qc.invalidateQueries({ queryKey: ["shipments"] }); void qc.invalidateQueries({ queryKey: ["dashboard"] }); },
    onError: () => toast.error("Couldn't update the shipment."),
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    const errs: typeof errors = {};
    if (!/^[A-Za-z0-9-]{4,30}$/.test(form.reference.trim())) errs.reference = "4–30 letters, numbers or dashes";
    if (!form.origin_port) errs.origin_port = "Choose a port";
    if (!form.destination_port) errs.destination_port = "Choose a port";
    if (form.origin_port && form.origin_port === form.destination_port) errs.destination_port = "Must differ from origin";
    if (form.etd && form.eta && form.eta < form.etd) errs.eta = "ETA can't be before ETD";
    const p = Number(form.progress);
    if (!Number.isInteger(p) || p < 0 || p > 100) errs.progress = "0 to 100";
    const c = Number(form.containers);
    if (!Number.isInteger(c) || c < 1 || c > 500) errs.containers = "1 to 500";
    setErrors(errs);
    if (Object.keys(errs).length === 0) save.mutate(form);
  }

  const newForm = (): Form => ({ reference: `SHP-${Math.floor(1000 + Math.random() * 9000)}`, vessel: "", direction: "import", origin_port: "", destination_port: "", etd: "", eta: "", status: "booked", progress: "0", containers: "1" });

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Ship}
        title="Shipments"
        subtitle={`${shipments.filter((s) => s.status !== "delivered").length} in motion · ${shipments.reduce((a, s) => a + (s.status !== "delivered" ? s.containers : 0), 0)} containers`}
        action={editable ? <Button className="rounded-full" onClick={() => { setErrors({}); setForm(newForm()); }}><Plus />Book shipment</Button> : null}
      />

      <div role="tablist" aria-label="Filter shipments" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Button key={f} role="tab" aria-selected={filter === f} variant={filter === f ? "default" : "outline"} size="sm" className="rounded-full capitalize" onClick={() => setFilter(f)}>
            {f === "all" ? "All active" : f}
          </Button>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
        <section className="h-fit rounded-3xl bg-burgundy p-5 text-cream xl:sticky xl:top-20" aria-label="Route map">
          <RouteMap legs={list} highlight={selected} />
          <p className="mt-3 text-xs text-cream/70">Select a voyage to highlight its route.</p>
        </section>

        {list.length === 0 ? (
          <EmptyState art="ship" title="No shipments here">Try another filter{editable ? " or book a new shipment" : ""}.</EmptyState>
        ) : (
          <ul className="space-y-3">
            {list.map((s, i) => {
              const last = s.status === "delivered";
              return (
                <li key={s.id}>
                  <article
                    className={`rounded-3xl border bg-card p-4 transition-all ${selected === s.id ? "border-oak shadow-[var(--shadow-soft)]" : ""}`}
                    onMouseEnter={() => setSelected(s.id)}
                    onMouseLeave={() => setSelected(null)}
                    onFocus={() => setSelected(s.id)}
                  >
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-semibold"><Link to="/m/shipments/$id" params={{ id: s.id }} className="hover:underline">{s.vessel ?? "Vessel TBC"} · {s.origin_port} → {s.destination_port}</Link></p>
                        <p className="truncate text-xs text-muted-foreground">
                          {s.reference} · {s.direction === "export" ? "Export" : "Import"} · {s.containers} containers · ETA {s.eta ? new Date(s.eta).toLocaleDateString("en-GB") : "—"}
                        </p>
                      </div>
                      <span className={`h-fit shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${last ? "bg-success/15 text-success" : "bg-accent text-accent-foreground"}`}>{STATUS_LABEL[s.status] ?? s.status}</span>
                    </div>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={s.progress} aria-valuemin={0} aria-valuemax={100} aria-label={`${s.reference} voyage progress`}>
                      <div className="animate-fill-bar h-full rounded-full bg-oak transition-[width] duration-700" style={{ width: `${s.progress}%`, animationDelay: `${i * 80}ms` }} />
                    </div>
                    <ol className="mt-2 flex justify-between text-[11px] text-muted-foreground" aria-label="Voyage stages">
                      {SHIPMENT_FLOW.map((st) => (
                        <li key={st} className={SHIPMENT_FLOW.indexOf(st) <= SHIPMENT_FLOW.indexOf(s.status as (typeof SHIPMENT_FLOW)[number]) ? "font-semibold text-foreground" : ""}>{STATUS_LABEL[st]}</li>
                      ))}
                    </ol>
                    <div className="mt-3 flex justify-end gap-2">
                      <Button asChild variant="outline" size="sm" className="rounded-full"><Link to="/m/shipments/$id" params={{ id: s.id }}>Open detail</Link></Button>
                    </div>
                    {editable ? (
                      <div className="mt-3 flex justify-end gap-2">
                        <Button variant="ghost" size="sm" onClick={() => { setErrors({}); setForm({ id: s.id, reference: s.reference, vessel: s.vessel ?? "", direction: s.direction === "export" ? "export" : "import", origin_port: s.origin_port, destination_port: s.destination_port, etd: s.etd ?? "", eta: s.eta ?? "", status: s.status, progress: String(s.progress), containers: String(s.containers) }); }}>
                          <Pencil />Edit
                        </Button>
                        {!last ? (
                          <Button size="sm" className="rounded-full" disabled={advance.isPending} onClick={() => advance.mutate({ id: s.id, status: s.status, progress: s.progress })}>
                            Move to {STATUS_LABEL[nextShipmentStep(s.status, s.progress).status]}<ArrowRight />
                          </Button>
                        ) : null}
                      </div>
                    ) : null}
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <Dialog open={form !== null} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl">
          <DialogHeader><DialogTitle>{form?.id ? "Edit shipment" : "Book shipment"}</DialogTitle></DialogHeader>
          {form ? (
            <form onSubmit={submit} className="space-y-4" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Reference" id="s-ref" error={errors.reference}><Input id="s-ref" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} /></Field>
                <Field label="Vessel" id="s-vessel"><Input id="s-vessel" value={form.vessel} onChange={(e) => setForm({ ...form, vessel: e.target.value })} placeholder="MV …" /></Field>
                <Field label="Direction" id="s-dir">
                  <Select value={form.direction} onValueChange={(v) => setForm({ ...form, direction: v as Form["direction"] })}>
                    <SelectTrigger id="s-dir"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="import">Import</SelectItem><SelectItem value="export">Export</SelectItem></SelectContent>
                  </Select>
                </Field>
                <Field label="Containers" id="s-cont" error={errors.containers}><Input id="s-cont" type="number" min={1} value={form.containers} onChange={(e) => setForm({ ...form, containers: e.target.value })} /></Field>
                <Field label="Origin port" id="s-from" error={errors.origin_port}>
                  <Select value={form.origin_port} onValueChange={(v) => setForm({ ...form, origin_port: v })}>
                    <SelectTrigger id="s-from"><SelectValue placeholder="Choose port" /></SelectTrigger>
                    <SelectContent>{PORT_NAMES.map((p) => <SelectItem key={p} value={p}>{p}, {PORTS[p]?.country}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
                <Field label="Destination port" id="s-to" error={errors.destination_port}>
                  <Select value={form.destination_port} onValueChange={(v) => setForm({ ...form, destination_port: v })}>
                    <SelectTrigger id="s-to"><SelectValue placeholder="Choose port" /></SelectTrigger>
                    <SelectContent>{PORT_NAMES.map((p) => <SelectItem key={p} value={p}>{p}, {PORTS[p]?.country}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
                <Field label="ETD" id="s-etd"><Input id="s-etd" type="date" value={form.etd} onChange={(e) => setForm({ ...form, etd: e.target.value })} /></Field>
                <Field label="ETA" id="s-eta" error={errors.eta}><Input id="s-eta" type="date" value={form.eta} onChange={(e) => setForm({ ...form, eta: e.target.value })} /></Field>
                <Field label="Status" id="s-status">
                  <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v, progress: v === "delivered" ? "100" : form.progress })}>
                    <SelectTrigger id="s-status"><SelectValue /></SelectTrigger>
                    <SelectContent>{SHIPMENT_FLOW.map((s) => <SelectItem key={s} value={s}>{STATUS_LABEL[s]}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
                <Field label="Progress (%)" id="s-prog" error={errors.progress}><Input id="s-prog" type="number" min={0} max={100} value={form.progress} onChange={(e) => setForm({ ...form, progress: e.target.value })} /></Field>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setForm(null)}>Cancel</Button>
                <Button type="submit" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save shipment"}</Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
