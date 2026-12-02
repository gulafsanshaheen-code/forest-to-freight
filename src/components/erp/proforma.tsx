import { APP } from "@/config/app";
import { SELLER } from "@/config/trade";
import { LogoMark } from "@/components/brand/illustrations";
import { convert, fmtDate, m3, money } from "@/lib/calc";

export type ProformaData = {
  number: string; created_at: string; valid_until: string | null; currency: string; incoterm: string; payment_terms_days: number; notes: string | null;
  customer: { name: string; country: string | null };
  lines: { species: string; grade: string; form: string; volume_m3: number; unit_price: number; currency: string }[];
  signed_name?: string | null; signed_date?: string | null;
};

/** Clean A4 pro-forma layout. Wrap in .print-area to print just this. */
export function Proforma({ q }: { q: ProformaData }) {
  const rows = q.lines.map((l) => ({ ...l, amount: convert(l.volume_m3 * l.unit_price, l.currency, q.currency) }));
  const total = rows.reduce((s, r) => s + r.amount, 0);
  const vol = rows.reduce((s, r) => s + Number(r.volume_m3), 0);
  return (
    <article className="mx-auto max-w-3xl rounded-2xl border bg-card p-8 text-[13px] text-foreground shadow-sm" aria-label={`Pro-forma ${q.number}`}>
      <header className="flex items-start justify-between gap-6 border-b border-border pb-5">
        <div className="flex items-center gap-3"><LogoMark className="h-10 w-10 text-primary" /><div><p className="font-display text-xl font-semibold">{APP.name}</p><p className="max-w-xs text-xs text-muted-foreground">{SELLER.address}</p></div></div>
        <div className="text-right"><p className="text-xl font-bold tracking-wide">PRO-FORMA INVOICE</p><p className="font-mono">{q.number}</p><p className="text-xs text-muted-foreground">Issued {fmtDate(q.created_at)} · Valid until {fmtDate(q.valid_until)}</p></div>
      </header>
      <section className="grid grid-cols-2 gap-6 py-5">
        <div><p className="text-xs font-semibold uppercase text-muted-foreground">Customer</p><p className="font-semibold">{q.customer.name}</p><p>{q.customer.country}</p></div>
        <div className="text-right"><p className="text-xs font-semibold uppercase text-muted-foreground">Terms</p><p>Incoterm: <strong>{q.incoterm}</strong></p><p>Payment: {q.payment_terms_days} days net</p><p>Currency: {q.currency}</p></div>
      </section>
      <table className="w-full border-collapse">
        <thead><tr className="border-y border-border text-left text-xs uppercase text-muted-foreground"><th className="py-2">Species</th><th>Grade</th><th>Form</th><th className="text-right">Volume</th><th className="text-right">Price / m³</th><th className="text-right">Amount</th></tr></thead>
        <tbody>{rows.map((r, i) => (
          <tr key={i} className="border-b border-border"><td className="py-2">{r.species}</td><td>{r.grade || "—"}</td><td>{r.form}</td><td className="text-right tabular-nums">{m3(Number(r.volume_m3))}</td><td className="text-right tabular-nums">{money(Number(r.unit_price), r.currency, 2)}</td><td className="text-right tabular-nums">{money(r.amount, q.currency, 2)}</td></tr>
        ))}</tbody>
        <tfoot><tr><td colSpan={3} className="pt-3 text-muted-foreground">Total volume {m3(vol)}</td><td colSpan={2} className="pt-3 text-right font-semibold">Total ({q.currency}, excl. VAT)</td><td className="pt-3 text-right text-base font-bold tabular-nums">{money(total, q.currency, 2)}</td></tr></tfoot>
      </table>
      <p className="mt-2 text-xs text-muted-foreground">German domestic demo VAT: 19% on invoicing. Intra-EU VAT treatment requires accounts review of buyer VAT evidence. Payment schedule: 40% deposit / 60% final.</p>
      {q.notes ? <p className="mt-4 whitespace-pre-line">{q.notes}</p> : null}
      <footer className="mt-8 grid grid-cols-2 gap-6 border-t border-border pt-4 text-xs text-muted-foreground">
        <div><p className="font-semibold text-foreground">Bank details</p><p>{SELLER.bank}</p><p>VAT reg: {SELLER.vat}</p></div>
        <div className="text-right">{q.signed_name ? <><p className="font-semibold text-foreground">Accepted by</p><p className="font-display text-lg italic text-foreground">{q.signed_name}</p><p>{fmtDate(q.signed_date)}</p></> : <p>Accepted by (name, date): ______________________</p>}</div>
      </footer>
    </article>
  );
}
