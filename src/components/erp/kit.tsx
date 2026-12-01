import { useMemo, useState, type ReactNode } from "react";
import { Download, Printer, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toCsv } from "@/lib/calc";
import { useCountUp } from "@/hooks/use-count-up";

export function downloadCsv(filename: string, rows: Record<string, unknown>[], columns?: string[]) {
  const blob = new Blob([toCsv(rows, columns)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}

export function CsvButton({ filename, rows, columns }: { filename: string; rows: Record<string, unknown>[]; columns?: string[] }) {
  return <Button variant="outline" size="sm" className="rounded-full" onClick={() => downloadCsv(filename, rows, columns)} disabled={rows.length === 0}><Download />Export CSV</Button>;
}
export function PrintButton({ label = "Print / save PDF" }: { label?: string }) {
  return <Button variant="outline" className="no-print rounded-full" onClick={() => window.print()}><Printer />{label}</Button>;
}

export type Col<T> = { key: string; label: string; render?: (row: T) => ReactNode; csv?: (row: T) => unknown; className?: string };

/** List with search, CSV export and optional row click. `csv` per column decides the exported value. */
export function DataTable<T extends { id: string }>({ rows, cols, filename, onRow, toolbar, empty = "Nothing here yet.", searchable = true }: {
  rows: T[]; cols: Col<T>[]; filename: string; onRow?: ((row: T) => void) | undefined; toolbar?: ReactNode; empty?: ReactNode; searchable?: boolean;
}) {
  const [q, setQ] = useState("");
  const value = (r: T, c: Col<T>) => (c.csv ? c.csv(r) : (r as Record<string, unknown>)[c.key]);
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return rows;
    return rows.filter((r) => cols.some((c) => String(value(r, c) ?? "").toLowerCase().includes(s)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, q]);
  const csvRows = shown.map((r) => Object.fromEntries(cols.map((c) => [c.label, value(r, c)])));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {searchable ? (
          <div className="relative min-w-0 flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input aria-label="Search this list" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} className="rounded-full pl-9" />
          </div>
        ) : null}
        {toolbar}
        <div className="ml-auto"><CsvButton filename={filename} rows={csvRows} columns={cols.map((c) => c.label)} /></div>
      </div>
      <div className="overflow-x-auto rounded-3xl border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
            <tr>{cols.map((c) => <th key={c.key} scope="col" className={`px-4 py-3 font-semibold ${c.className ?? ""}`}>{c.label}</th>)}</tr>
          </thead>
          <tbody>
            {shown.length === 0 ? <tr><td colSpan={cols.length} className="px-4 py-10 text-center text-muted-foreground">{empty}</td></tr> : null}
            {shown.map((r) => (
              <tr key={r.id} className={`border-t transition-colors ${onRow ? "cursor-pointer hover:bg-accent/40 focus-within:bg-accent/40" : ""}`} onClick={onRow ? () => onRow(r) : undefined}
                tabIndex={onRow ? 0 : undefined} onKeyDown={onRow ? (e) => { if (e.key === "Enter") onRow(r); } : undefined}>
                {cols.map((c) => <td key={c.key} className={`px-4 py-3 ${c.className ?? ""}`}>{c.render ? c.render(r) : String(value(r, c) ?? "—")}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const TONE: Record<string, string> = {
  good: "bg-[color-mix(in_oklab,var(--oak)_22%,transparent)] text-foreground",
  warn: "bg-[color-mix(in_oklab,var(--oak)_45%,transparent)] text-foreground",
  bad: "bg-destructive/15 text-destructive",
  muted: "bg-muted text-muted-foreground",
};
const STATUS_TONE: Record<string, keyof typeof TONE> = {
  draft: "muted", sent: "warn", accepted: "good", confirmed: "good", shipped: "warn", received: "good", picking: "warn", dispatched: "good", delivered: "good",
  paid: "good", overdue: "bad", unpaid: "warn", missing: "bad", pending: "warn", complete: "good", pass: "good", fail: "bad", in_stock: "good", reserved: "warn",
  quarantine: "bad", in_transit: "warn", booked: "muted", at_sea: "warn", customs: "warn", matched: "good", mismatch: "bad", "in review": "warn", expired: "bad", expiring: "warn", valid: "good",
  part_paid: "warn", ready_to_ship: "good",
};
export function StatusBadge({ status, label }: { status: string; label?: string | undefined }) {
  const tone = TONE[STATUS_TONE[status] ?? "muted"];
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${tone}`}>{label ?? status.replace(/_/g, " ")}</span>;
}

export function Kpi({ label, value, format, note, icon: Icon }: { label: string; value: number; format: (n: number) => string; note?: string; icon?: React.ComponentType<{ className?: string }> }) {
  const v = useCountUp(value);
  return (
    <div className="rounded-3xl border bg-card p-5 shadow-[var(--shadow-soft)]">
      <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
        <span>{label}</span>
        {Icon ? <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-primary"><Icon className="h-4 w-4" /></span> : null}
      </div>
      <p className="mt-3 font-display text-3xl font-semibold tabular-nums">{format(v)}</p>
      {note ? <p className="mt-1 text-xs text-muted-foreground">{note}</p> : null}
    </div>
  );
}

export function Panel({ title, action, children, className = "" }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-3xl border bg-card p-5 ${className}`} aria-label={title}>
      <div className="mb-4 flex items-center justify-between gap-2"><h2 className="font-sans text-base font-bold">{title}</h2>{action}</div>
      {children}
    </section>
  );
}

/** Horizontal bar that fills on mount (disabled by reduced motion). */
export function Bar({ value, max, label, tone = "oak" }: { value: number; max: number; label?: string; tone?: "oak" | "primary" }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div className="h-2.5 overflow-hidden rounded-full bg-muted" role="img" aria-label={label ?? `${Math.round(pct)}%`}>
      <div className={`animate-fill-bar h-full rounded-full ${tone === "oak" ? "bg-oak" : "bg-primary"}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export const Disclaimer = () => (
  <p className="rounded-2xl border border-oak/50 bg-accent/30 p-4 text-sm" role="note">
    This system stores evidence. It does not make the business compliant or file anything with authorities. Confirm requirements with your customs broker.
  </p>
);
