import { useState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "./field";

export type FieldSpec = { key: string; label: string; type?: "text" | "number" | "select" | "textarea"; options?: readonly string[]; required?: boolean; max?: number; wide?: boolean };
type Values = Record<string, string>;

/** Add/edit dialog driven by a field list. Validates required fields, length and numbers before `onSave`. */
export function RecordDialog({ title, fields, value, onClose, onSave, onDelete, saving }: {
  title: string; fields: FieldSpec[]; value: Values | null; onClose: () => void; onSave: (v: Values) => void; onDelete?: (() => void) | undefined; saving: boolean;
}) {
  const [v, setV] = useState<Values>(value ?? {});
  const [err, setErr] = useState<Record<string, string>>({});
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) { setLastValue(value); setV(value ?? {}); setErr({}); }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    const x: Record<string, string> = {};
    for (const f of fields) {
      const s = (v[f.key] ?? "").trim();
      if (f.required && !s) x[f.key] = `${f.label} is required`;
      else if (f.type === "number" && s && !(Number(s) >= 0)) x[f.key] = "Enter 0 or more";
      else if (s.length > (f.max ?? 200)) x[f.key] = `Up to ${f.max ?? 200} characters`;
    }
    setErr(x);
    if (!Object.keys(x).length) onSave(v);
  }
  return (
    <Dialog open={value !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl sm:max-w-2xl">
        <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
        <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
          {fields.map((f) => (
            <div key={f.key} className={f.wide ? "sm:col-span-2" : ""}>
              <Field label={f.label} id={`rec-${f.key}`} error={err[f.key]}>
                {f.type === "select" ? (
                  <Select value={v[f.key] ?? ""} onValueChange={(x) => setV({ ...v, [f.key]: x })}><SelectTrigger id={`rec-${f.key}`}><SelectValue placeholder="Choose" /></SelectTrigger><SelectContent>{(f.options ?? []).map((o) => <SelectItem key={o} value={o} className="capitalize">{o}</SelectItem>)}</SelectContent></Select>
                ) : f.type === "textarea" ? (
                  <Textarea id={`rec-${f.key}`} rows={3} maxLength={f.max ?? 2000} value={v[f.key] ?? ""} onChange={(e) => setV({ ...v, [f.key]: e.target.value })} />
                ) : (
                  <Input id={`rec-${f.key}`} type={f.type === "number" ? "number" : "text"} min={f.type === "number" ? 0 : undefined} maxLength={f.max ?? 200} value={v[f.key] ?? ""} onChange={(e) => setV({ ...v, [f.key]: e.target.value })} />
                )}
              </Field>
            </div>
          ))}
          <DialogFooter className="gap-2 sm:col-span-2 sm:justify-between">
            {onDelete ? <Button type="button" variant="ghost" className="text-destructive" onClick={onDelete}><Trash2 />Delete</Button> : <span />}
            <Button type="submit" disabled={saving}><Save />{saving ? "Saving…" : "Save"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
export const AddButton = ({ onClick, label }: { onClick: () => void; label: string }) => <Button className="rounded-full" onClick={onClick}><Plus />{label}</Button>;
