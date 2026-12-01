import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Plus, Pencil, Trash2, Users, Mail, Phone } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { companiesQuery, contactsQuery } from "@/lib/queries";
import { useSession } from "@/hooks/use-session";
import { canWrite } from "@/config/modules";
import { PageHeader } from "@/components/erp/page-header";
import { Field } from "@/components/erp/field";
import { EmptyState } from "@/components/brand/empty-state";
import { APP } from "@/config/app";

export const Route = createFileRoute("/_authenticated/m/contacts")({
  head: () => ({
    meta: [
      { title: `Contacts — ${APP.name}` },
      { name: "description", content: "People at customers, suppliers and hauliers." },
      { property: "og:title", content: `Contacts — ${APP.name}` },
      { property: "og:description", content: "People at customers, suppliers and hauliers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(contactsQuery), context.queryClient.ensureQueryData(companiesQuery)]),
  component: ContactsPage,
  errorComponent: () => <p className="text-destructive">Contacts didn't load. Please refresh.</p>,
  notFoundComponent: () => <p>Not found.</p>,
});

type Form = { id?: string; full_name: string; email: string; phone: string; position: string; company_id: string };
const blank: Form = { full_name: "", email: "", phone: "", position: "", company_id: "" };

function ContactsPage() {
  const me = useSession();
  const qc = useQueryClient();
  const { data: contacts } = useSuspenseQuery(contactsQuery);
  const { data: companies } = useSuspenseQuery(companiesQuery);
  const editable = canWrite(me?.roles ?? [], "contacts");
  const [q, setQ] = useState("");
  const [form, setForm] = useState<Form | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [toDelete, setToDelete] = useState<{ id: string; name: string } | null>(null);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return contacts;
    return contacts.filter((c) => [c.full_name, c.email, c.position, c.companies?.name].some((v) => v?.toLowerCase().includes(t)));
  }, [contacts, q]);

  const save = useMutation({
    mutationFn: async (f: Form) => {
      const row = { full_name: f.full_name.trim(), email: f.email.trim() || null, phone: f.phone.trim() || null, position: f.position.trim() || null, company_id: f.company_id };
      const res = f.id ? await supabase.from("contacts").update(row).eq("id", f.id) : await supabase.from("contacts").insert(row);
      if (res.error) throw res.error;
    },
    onSuccess: (_d, f) => {
      toast.success(f.id ? "Contact saved" : "Contact created");
      setForm(null);
      void qc.invalidateQueries({ queryKey: ["contacts"] });
    },
    onError: () => toast.error("Couldn't save. Your role may not allow editing contacts."),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("contacts").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Contact deleted"); void qc.invalidateQueries({ queryKey: ["contacts"] }); },
    onError: () => toast.error("Couldn't delete this contact."),
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    const errs: typeof errors = {};
    if (!form.full_name.trim()) errs.full_name = "Name is required";
    if (form.full_name.length > 120) errs.full_name = "Keep it under 120 characters";
    if (!form.company_id) errs.company_id = "Choose a company";
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.email = "Enter a valid email";
    setErrors(errs);
    if (Object.keys(errs).length === 0) save.mutate(form);
  }

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) => form && setForm({ ...form, [k]: e.target.value });

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Users}
        title="Contacts"
        subtitle={`${contacts.length} people across ${companies.length} companies`}
        action={editable ? <Button className="rounded-full" onClick={() => { setErrors({}); setForm(blank); }}><Plus />New contact</Button> : null}
      />
      <Input placeholder="Search by name, email, company…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-sm rounded-full" aria-label="Search contacts" />

      {filtered.length === 0 ? (
        <EmptyState art="forest" title={q ? "No one matches that search" : "No contacts yet"}>
          {q ? "Try another name or company." : "Add the first person you trade with."}
        </EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-3xl border bg-card">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="border-b bg-muted/60 text-left">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">Name</th>
                <th scope="col" className="px-4 py-3 font-semibold">Company</th>
                <th scope="col" className="px-4 py-3 font-semibold">Reach</th>
                {editable ? <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th> : null}
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id} className="border-b transition-colors last:border-0 hover:bg-muted/40">
                  <td className="px-4 py-3"><p className="font-medium">{c.full_name}</p><p className="text-xs text-muted-foreground">{c.position ?? "—"}</p></td>
                  <td className="px-4 py-3"><p>{c.companies?.name}</p><p className="text-xs text-muted-foreground">{c.companies?.country}</p></td>
                  <td className="space-y-0.5 px-4 py-3 text-xs">
                    {c.email ? <a href={`mailto:${c.email}`} className="flex items-center gap-1 hover:underline"><Mail className="h-3 w-3" />{c.email}</a> : null}
                    {c.phone ? <a href={`tel:${c.phone}`} className="flex items-center gap-1 hover:underline"><Phone className="h-3 w-3" />{c.phone}</a> : null}
                  </td>
                  {editable ? (
                    <td className="px-4 py-3 text-right">
                      <Button variant="ghost" size="icon" aria-label={`Edit ${c.full_name}`} onClick={() => { setErrors({}); setForm({ id: c.id, full_name: c.full_name, email: c.email ?? "", phone: c.phone ?? "", position: c.position ?? "", company_id: c.company_id }); }}><Pencil /></Button>
                      <Button variant="ghost" size="icon" aria-label={`Delete ${c.full_name}`} onClick={() => setToDelete({ id: c.id, name: c.full_name })}><Trash2 /></Button>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={form !== null} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="rounded-3xl">
          <DialogHeader><DialogTitle>{form?.id ? "Edit contact" : "New contact"}</DialogTitle></DialogHeader>
          {form ? (
            <form onSubmit={submit} className="space-y-4" noValidate>
              <Field label="Full name" id="c-name" error={errors.full_name}><Input id="c-name" value={form.full_name} onChange={set("full_name")} maxLength={120} /></Field>
              <Field label="Company" id="c-company" error={errors.company_id}>
                <Select value={form.company_id} onValueChange={(v) => setForm({ ...form, company_id: v })}>
                  <SelectTrigger id="c-company"><SelectValue placeholder="Choose a company" /></SelectTrigger>
                  <SelectContent>{companies.map((co) => <SelectItem key={co.id} value={co.id}>{co.name}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Email" id="c-email" error={errors.email}><Input id="c-email" type="email" value={form.email} onChange={set("email")} /></Field>
                <Field label="Phone" id="c-phone"><Input id="c-phone" value={form.phone} onChange={set("phone")} /></Field>
              </div>
              <Field label="Position" id="c-pos"><Input id="c-pos" value={form.position} onChange={set("position")} /></Field>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setForm(null)}>Cancel</Button>
                <Button type="submit" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save contact"}</Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>

      <AlertDialog open={toDelete !== null} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {toDelete?.name}?</AlertDialogTitle>
            <AlertDialogDescription>This removes the contact for everyone. It can't be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => toDelete && remove.mutate(toDelete.id)}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

