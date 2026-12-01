import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { AlertTriangle, FileCheck2, FileUp, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader } from "@/components/erp/page-header";
import { Field } from "@/components/erp/field";
import { DataTable, Disclaimer, Panel, StatusBadge } from "@/components/erp/kit";
import { companiesQuery } from "@/lib/queries";
import { certState, fmtDate } from "@/lib/calc";
import { COMPLIANCE_ITEMS } from "@/config/trade";
import { canWrite } from "@/config/modules";
import { useSession } from "@/hooks/use-session";
import { openEvidence, uploadEvidence } from "@/lib/storage";
import { pageHead } from "@/lib/head";

const complianceQuery = queryOptions({
  queryKey: ["compliance"],
  queryFn: async () => {
    const [certs, items, dd, ov] = await Promise.all([
      supabase.from("certificates").select("*, companies(name)").order("expires_at"),
      supabase.from("compliance_items").select("shipment_id, item, required, status, shipments(reference, status, ready_to_ship, eta)"),
      supabase.from("due_diligence").select("*, inventory_lots(lot_code, products(species, origin))").order("updated_at", { ascending: false }),
      supabase.from("compliance_overrides").select("*, shipments(reference)").order("created_at", { ascending: false }),
    ]);
    if (certs.error) throw certs.error;
    return { certs: certs.data, items: items.data ?? [], dd: dd.data ?? [], overrides: ov.data ?? [] };
  },
});

export const Route = createFileRoute("/_authenticated/m/compliance")({
  head: () => pageHead("Compliance centre", "Certificate register, shipment checklists and due diligence evidence."),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(complianceQuery), context.queryClient.ensureQueryData(companiesQuery)]),
  component: CompliancePage,
  errorComponent: () => <p className="text-destructive">Compliance didn't load. Please refresh.</p>,
  notFoundComponent: () => <p>Not found.</p>,
});

type Cert = { id?: string; name: string; kind: string; company_id: string; reference: string; issued_at: string; expires_at: string; storage_path: string | null };
const NONE = "__none";

function CompliancePage() {
  const me = useSession();
  const roles = me?.roles ?? [];
  const qc = useQueryClient();
  const { certs, items, dd, overrides } = useSuspenseQuery(complianceQuery).data;
  const { data: companies } = useSuspenseQuery(companiesQuery);
  const canEdit = canWrite(roles, "compliance");
  const canDd = canWrite(roles, "due_diligence");
  const [cert, setCert] = useState<Cert | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [ddEdit, setDdEdit] = useState<(typeof dd)[number] | null>(null);
  const refresh = () => void qc.invalidateQueries({ queryKey: ["compliance"] });
  const alerts = certs.filter((c) => certState(c.expires_at) !== "valid");

  const saveCert = useMutation({
    mutationFn: async (c: Cert) => {
      if (!c.name.trim()) throw new Error("Name is required.");
      if (c.issued_at && c.expires_at && c.expires_at < c.issued_at) throw new Error("Expiry must be after the issue date.");
      let path = c.storage_path;
      if (file) path = await uploadEvidence("certificates", file);
      const row = { name: c.name.trim().slice(0, 200), kind: c.kind, company_id: c.company_id === NONE ? null : c.company_id, reference: c.reference.trim() || null, issued_at: c.issued_at || null, expires_at: c.expires_at || null, storage_path: path };
      const r = c.id ? await supabase.from("certificates").update(row).eq("id", c.id) : await supabase.from("certificates").insert(row);
      if (r.error) throw r.error;
    },
    onSuccess: () => { toast.success("Certificate saved"); setCert(null); setFile(null); refresh(); }, onError: (e: Error) => toast.error(e.message.length < 90 ? e.message : "Couldn't save."),
  });
  const delCert = useMutation({ mutationFn: async (id: string) => { const { error } = await supabase.from("certificates").delete().eq("id", id); if (error) throw error; }, onSuccess: () => { setCert(null); refresh(); } });
  const saveDd = useMutation({
    mutationFn: async (d: (typeof dd)[number] & { file?: File | null }) => {
      let path = d.storage_path;
      if (d.file) path = await uploadEvidence(`due-diligence/${d.lot_id}`, d.file);
      const { error } = await supabase.from("due_diligence").update({ information: d.information.slice(0, 4000), risk_assessment: d.risk_assessment.slice(0, 4000), risk_level: d.risk_level, risk_mitigation: d.risk_mitigation.slice(0, 4000), status: d.status, storage_path: path, updated_at: new Date().toISOString() }).eq("id", d.id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Due diligence saved"); setDdEdit(null); refresh(); }, onError: (e: Error) => toast.error(e.message.length < 90 ? e.message : "Couldn't save."),
  });
  const [ddFile, setDdFile] = useState<File | null>(null);

  const byShipment = Object.values(items.reduce<Record<string, { id: string; ref: string; status: string; ready: boolean; eta: string | null; missing: string[]; pending: number; complete: number }>>((acc, i) => {
    const a = (acc[i.shipment_id] ??= { id: i.shipment_id, ref: i.shipments?.reference ?? "", status: i.shipments?.status ?? "", ready: !!i.shipments?.ready_to_ship, eta: i.shipments?.eta ?? null, missing: [], pending: 0, complete: 0 });
    if (i.required && i.status === "missing") a.missing.push(COMPLIANCE_ITEMS[i.item] ?? i.item);
    if (i.status === "pending") a.pending++;
    if (i.status === "complete") a.complete++;
    return acc;
  }, {}));

  return (
    <div className="space-y-6">
      <PageHeader icon={FileCheck2} title="Compliance centre" subtitle="Evidence for certificates, shipments and lots." />
      <Disclaimer />
      {alerts.length ? (
        <div className="flex items-start gap-3 rounded-3xl border border-destructive/40 bg-destructive/10 p-4" role="alert">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
          <div className="text-sm"><strong>Certificate alerts</strong><ul>{alerts.map((c) => <li key={c.id}>{c.name} — {certState(c.expires_at) === "expired" ? "expired" : "expires"} {fmtDate(c.expires_at)}</li>)}</ul></div>
        </div>
      ) : null}
      <Tabs defaultValue="certs">
        <TabsList className="flex-wrap"><TabsTrigger value="certs">Certificates</TabsTrigger><TabsTrigger value="checklists">Shipment checklists</TabsTrigger><TabsTrigger value="dd">Due diligence</TabsTrigger><TabsTrigger value="overrides">Override log</TabsTrigger></TabsList>
        <TabsContent value="certs">
          <DataTable filename="certificates" rows={certs} onRow={canEdit ? (c) => setCert({ id: c.id, name: c.name, kind: c.kind, company_id: c.company_id ?? NONE, reference: c.reference ?? "", issued_at: c.issued_at ?? "", expires_at: c.expires_at ?? "", storage_path: c.storage_path }) : undefined}
            toolbar={canEdit ? <Button size="sm" className="rounded-full" onClick={() => setCert({ name: "", kind: "FSC", company_id: NONE, reference: "", issued_at: "", expires_at: "", storage_path: null })}><Plus />Add certificate</Button> : null}
            cols={[
              { key: "name", label: "Certificate" }, { key: "kind", label: "Type" }, { key: "holder", label: "Holder", csv: (c) => c.companies?.name ?? "Our business" },
              { key: "reference", label: "Reference" }, { key: "expires_at", label: "Expires", render: (c) => fmtDate(c.expires_at) },
              { key: "state", label: "State", csv: (c) => certState(c.expires_at), render: (c) => <StatusBadge status={certState(c.expires_at)} /> },
              { key: "file", label: "File", csv: (c) => (c.storage_path ? "yes" : "no"), render: (c) => c.storage_path ? <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); void openEvidence(c.storage_path!); }}>Open</Button> : "—" },
            ]} />
        </TabsContent>
        <TabsContent value="checklists">
          <DataTable filename="shipment-checklists" rows={byShipment} cols={[
            { key: "ref", label: "Shipment", render: (s) => <Link to="/m/shipments/$id" params={{ id: s.id }} className="font-mono underline">{s.ref}</Link> },
            { key: "eta", label: "ETA", render: (s) => fmtDate(s.eta) },
            { key: "missing", label: "Missing (required)", csv: (s) => s.missing.join("; "), render: (s) => s.missing.length ? <span className="text-destructive">{s.missing.join(", ")}</span> : "None" },
            { key: "pending", label: "Pending" }, { key: "complete", label: "Complete" },
            { key: "ready", label: "Ready to ship", csv: (s) => (s.ready ? "yes" : "no"), render: (s) => s.ready ? <StatusBadge status="ready_to_ship" label="Ready" /> : <StatusBadge status="muted" label="Not ready" /> },
          ]} />
        </TabsContent>
        <TabsContent value="dd">
          <DataTable filename="due-diligence" rows={dd} onRow={canDd ? (d) => { setDdFile(null); setDdEdit(d); } : undefined} cols={[
            { key: "lot", label: "Lot", csv: (d) => d.inventory_lots?.lot_code, render: (d) => <span className="font-mono">{d.inventory_lots?.lot_code}</span> },
            { key: "species", label: "Species / origin", csv: (d) => `${d.inventory_lots?.products?.species} · ${d.inventory_lots?.products?.origin}` },
            { key: "risk_level", label: "Risk" },
            { key: "status", label: "Status", render: (d) => <StatusBadge status={d.status} /> },
            { key: "updated_at", label: "Updated", render: (d) => fmtDate(d.updated_at) },
          ]} />
        </TabsContent>
        <TabsContent value="overrides">
          <DataTable filename="compliance-overrides" rows={overrides} empty="No overrides logged." cols={[
            { key: "created_at", label: "When", render: (o) => new Date(o.created_at).toLocaleString("en-GB") },
            { key: "shipment", label: "Shipment", csv: (o) => o.shipments?.reference },
            { key: "missing_items", label: "Missing items", csv: (o) => o.missing_items.map((m) => COMPLIANCE_ITEMS[m] ?? m).join("; ") },
            { key: "reason", label: "Reason" },
          ]} />
        </TabsContent>
      </Tabs>

      <Dialog open={cert !== null} onOpenChange={(o) => !o && setCert(null)}>
        <DialogContent className="rounded-3xl">
          <DialogHeader><DialogTitle>{cert?.id ? "Edit certificate" : "Add certificate"}</DialogTitle></DialogHeader>
          {cert ? <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); saveCert.mutate(cert); }}>
            <div className="sm:col-span-2"><Field label="Name" id="c-name"><Input id="c-name" maxLength={200} value={cert.name} onChange={(e) => setCert({ ...cert, name: e.target.value })} /></Field></div>
            <Field label="Type" id="c-kind"><Select value={cert.kind} onValueChange={(v) => setCert({ ...cert, kind: v })}><SelectTrigger id="c-kind"><SelectValue /></SelectTrigger><SelectContent>{["FSC", "PEFC", "Phytosanitary registration", "ISPM 15", "Insurance", "Other"].map((k) => <SelectItem key={k} value={k}>{k}</SelectItem>)}</SelectContent></Select></Field>
            <Field label="Holder" id="c-co"><Select value={cert.company_id} onValueChange={(v) => setCert({ ...cert, company_id: v })}><SelectTrigger id="c-co"><SelectValue /></SelectTrigger><SelectContent><SelectItem value={NONE}>Our business</SelectItem>{companies.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select></Field>
            <Field label="Reference" id="c-ref"><Input id="c-ref" maxLength={80} value={cert.reference} onChange={(e) => setCert({ ...cert, reference: e.target.value })} /></Field>
            <Field label="Issued" id="c-iss"><Input id="c-iss" type="date" value={cert.issued_at} onChange={(e) => setCert({ ...cert, issued_at: e.target.value })} /></Field>
            <Field label="Expires" id="c-exp"><Input id="c-exp" type="date" value={cert.expires_at} onChange={(e) => setCert({ ...cert, expires_at: e.target.value })} /></Field>
            <Field label="File (PDF or image)" id="c-file"><Input id="c-file" type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></Field>
            <DialogFooter className="gap-2 sm:col-span-2 sm:justify-between">
              {cert.id ? <Button type="button" variant="ghost" className="text-destructive" onClick={() => cert.id && delCert.mutate(cert.id)}><Trash2 />Delete</Button> : <span />}
              <Button type="submit" disabled={saveCert.isPending}><Save />Save</Button>
            </DialogFooter>
          </form> : null}
        </DialogContent>
      </Dialog>

      <Dialog open={ddEdit !== null} onOpenChange={(o) => !o && setDdEdit(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl sm:max-w-2xl">
          <DialogHeader><DialogTitle>Due diligence · {ddEdit?.inventory_lots?.lot_code}</DialogTitle></DialogHeader>
          {ddEdit ? <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); saveDd.mutate({ ...ddEdit, file: ddFile }); }}>
            <Field label="1. Information (species, country of harvest, supplier, quantities)" id="dd-i"><Textarea id="dd-i" rows={3} value={ddEdit.information} onChange={(e) => setDdEdit({ ...ddEdit, information: e.target.value })} /></Field>
            <Field label="2. Risk assessment" id="dd-r"><Textarea id="dd-r" rows={3} value={ddEdit.risk_assessment} onChange={(e) => setDdEdit({ ...ddEdit, risk_assessment: e.target.value })} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Risk level" id="dd-l"><Select value={ddEdit.risk_level} onValueChange={(v) => setDdEdit({ ...ddEdit, risk_level: v })}><SelectTrigger id="dd-l"><SelectValue /></SelectTrigger><SelectContent>{["not assessed", "negligible", "low", "medium", "high"].map((x) => <SelectItem key={x} value={x} className="capitalize">{x}</SelectItem>)}</SelectContent></Select></Field>
              <Field label="Status" id="dd-s"><Select value={ddEdit.status} onValueChange={(v) => setDdEdit({ ...ddEdit, status: v })}><SelectTrigger id="dd-s"><SelectValue /></SelectTrigger><SelectContent>{["draft", "in review", "complete"].map((x) => <SelectItem key={x} value={x} className="capitalize">{x}</SelectItem>)}</SelectContent></Select></Field>
            </div>
            <Field label="3. Risk mitigation" id="dd-m"><Textarea id="dd-m" rows={3} value={ddEdit.risk_mitigation} onChange={(e) => setDdEdit({ ...ddEdit, risk_mitigation: e.target.value })} /></Field>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm focus-within:ring-3 focus-within:ring-ring"><FileUp className="h-4 w-4" />{ddFile ? ddFile.name : "Attach evidence"}<input type="file" className="sr-only" onChange={(e) => setDdFile(e.target.files?.[0] ?? null)} /></label>
              {ddEdit.storage_path ? <Button type="button" variant="ghost" size="sm" onClick={() => void openEvidence(ddEdit.storage_path!)}>Open current file</Button> : null}
            </div>
            <DialogFooter><Button type="submit" disabled={saveDd.isPending}><Save />Save</Button></DialogFooter>
          </form> : null}
        </DialogContent>
      </Dialog>
      <Panel title="About this centre"><p className="text-sm text-muted-foreground">Checklist items marked required block "Ready to ship" on a shipment while they are missing. Only an admin can override, and every override is logged with a reason.</p></Panel>
    </div>
  );
}
