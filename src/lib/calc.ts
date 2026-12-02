// Pure business rules shared by screens and tests. No I/O here.

export const CURRENCIES = ["EUR", "USD"] as const;
export type Currency = (typeof CURRENCIES)[number];
/** EUR operating currency. Legacy exported names retained for existing modules. */
export const FX_TO_GBP: Record<Currency, number> = { EUR: 1, USD: 0.92 };
export const fxToGbp = (c: string) => FX_TO_GBP[(c as Currency)] ?? 1;
export const toGbp = (amount: number, currency: string) => amount * fxToGbp(currency);
export const convert = (amount: number, from: string, to: string) => toGbp(amount, from) / fxToGbp(to);

export const money = (n: number, currency = "EUR", digits = 0) =>
  new Intl.NumberFormat("en-DE", { style: "currency", currency, maximumFractionDigits: digits, minimumFractionDigits: digits }).format(Number.isFinite(n) ? n : 0);
export const m3 = (n: number) => `${(Number.isFinite(n) ? n : 0).toLocaleString("en-GB", { maximumFractionDigits: 2 })} m³`;

/** 1 m³ = 35.3147 cubic feet. */
export const CUFT_PER_M3 = 35.3147;
/** Volume from millimetre dimensions and a piece count. */
export function volumeFromDims(lengthMm: number, widthMm: number, thicknessMm: number, pieces: number) {
  const v = (lengthMm / 1000) * (widthMm / 1000) * (thicknessMm / 1000) * pieces;
  const vm3 = Number.isFinite(v) && v > 0 ? v : 0;
  return { m3: Math.round(vm3 * 1000) / 1000, cuft: Math.round(vm3 * CUFT_PER_M3 * 100) / 100 };
}
export const cuftToM3 = (cuft: number) => cuft / CUFT_PER_M3;

export type Line = { volume_m3: number; unit_price: number; currency: string };
/** Quote/order total in the document currency, converting each line from its own currency. */
export function linesTotal(lines: Line[], docCurrency: string) {
  return lines.reduce((s, l) => s + convert(l.volume_m3 * l.unit_price, l.currency, docCurrency), 0);
}
/** Margin vs average lot cost (EUR per m³ by species). Lines without a known cost count at zero cost. */
export function marginEstimate(lines: (Line & { species: string })[], avgCostGbp: Record<string, number>) {
  let revenue = 0, cost = 0;
  for (const l of lines) {
    revenue += toGbp(l.volume_m3 * l.unit_price, l.currency);
    cost += l.volume_m3 * (avgCostGbp[l.species.toLowerCase()] ?? 0);
  }
  const margin = revenue - cost;
  return { revenue, cost, margin, pct: revenue > 0 ? (margin / revenue) * 100 : 0 };
}

/** Demo domestic German standard VAT. Cross-border treatment requires accounts review. */
export function vatRateFor(country: string | null | undefined) {
  const c = (country ?? "").trim().toLowerCase();
  return ["germany", "deutschland", "de"].includes(c) ? 19 : 0;
}
export function invoiceAmounts(net: number, country: string | null | undefined) {
  const rate = vatRateFor(country);
  const vat = Math.round(net * rate) / 100;
  return { net: Math.round(net * 100) / 100, rate, vat, gross: Math.round((net + vat) * 100) / 100 };
}

export type Basis = "volume" | "weight" | "value";
export type LotForCost = { id: string; volume_m3: number; weight_kg: number; unit_cost: number };
/** Spreads an EUR total across lots by volume, weight or purchase value. Returns EUR per lot and per-m³ before/after. */
export function allocateLanded(lots: LotForCost[], totalGbp: number, basis: Basis) {
  const weightOf = (l: LotForCost) => (basis === "volume" ? l.volume_m3 : basis === "weight" ? l.weight_kg : l.volume_m3 * l.unit_cost);
  const sum = lots.reduce((s, l) => s + weightOf(l), 0);
  return lots.map((l) => {
    const share = sum > 0 ? (weightOf(l) / sum) * totalGbp : lots.length ? totalGbp / lots.length : 0;
    const before = l.unit_cost;
    const after = l.volume_m3 > 0 ? before + share / l.volume_m3 : before;
    return { id: l.id, allocated: share, before, after };
  });
}

export const daysBetween = (from: string | Date, to: Date = new Date()) =>
  Math.floor((Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) - new Date(from).setUTCHours(0, 0, 0, 0)) / 86400000);

export const AGE_BUCKETS = ["Current", "1–30", "31–60", "61–90", "90+"] as const;
/** Bucket by days past the due date. */
export function ageBucket(dueDate: string | null, today = new Date()): (typeof AGE_BUCKETS)[number] {
  if (!dueDate) return "Current";
  const d = daysBetween(dueDate, today);
  if (d <= 0) return "Current";
  if (d <= 30) return "1–30";
  if (d <= 60) return "31–60";
  if (d <= 90) return "61–90";
  return "90+";
}

/** Voyage progress (0–100) from ETD/ETA and today. */
export function progressByDates(etd: string | null, eta: string | null, today = new Date()) {
  if (!etd || !eta) return null;
  const a = new Date(etd).getTime(), b = new Date(eta).getTime(), t = today.getTime();
  if (b <= a) return t >= b ? 100 : 0;
  return Math.max(0, Math.min(100, Math.round(((t - a) / (b - a)) * 100)));
}

/** Profit per shipment, all in EUR. */
export function shipmentProfit(revenue: number, purchase: number, landed: number) {
  const profit = revenue - purchase - landed;
  return { profit, pct: revenue > 0 ? (profit / revenue) * 100 : 0 };
}

// ---------- CSV ----------
const esc = (v: unknown) => {
  const s = v == null ? "" : String(v);
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s; // stop spreadsheet formula injection
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
export function toCsv(rows: Record<string, unknown>[], columns?: string[]) {
  const cols = columns ?? Array.from(new Set(rows.flatMap((r) => Object.keys(r))));
  return [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
}
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== "")) rows.push(row);
  return rows;
}

export type BankLine = { amount: number; reference: string | null; description: string };
export type OpenInvoice = { id: string; number: string; balance: number };
/** Best invoice for a bank line: reference or description naming the invoice number wins; otherwise a unique exact amount. */
export function matchBankLine(line: BankLine, invoices: OpenInvoice[]) {
  const text = `${line.reference ?? ""} ${line.description}`.toUpperCase();
  const byRef = invoices.find((i) => text.includes(i.number.toUpperCase()));
  if (byRef) return { invoice: byRef, how: "reference" as const };
  const byAmount = invoices.filter((i) => Math.abs(i.balance - line.amount) < 0.01);
  if (byAmount.length === 1 && byAmount[0]) return { invoice: byAmount[0], how: "amount" as const };
  return null;
}

/** Readable, practically unique document number such as Q-26-K3F9QX. */
export function docNumber(prefix: string, now = new Date()) {
  const rnd = Math.floor(Math.random() * 36 ** 3).toString(36).padStart(3, "0");
  return `${prefix}-${String(now.getFullYear()).slice(2)}-${now.getTime().toString(36).slice(-3)}${rnd}`.toUpperCase();
}
export const isoDate = (d: Date) => d.toISOString().slice(0, 10);
export const addDays = (days: number, from = new Date()) => isoDate(new Date(from.getTime() + days * 86400000));
export const fmtDate = (d: string | null | undefined) => (d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—");

/** Certificate state: expired, expiring within 30 days, or valid. */
export function certState(expires: string | null, today = new Date()) {
  if (!expires) return "valid";
  const left = -daysBetween(expires, today);
  return left < 0 ? "expired" : left <= 30 ? "expiring" : "valid";
}

export const HC40_CAPACITY_M3 = 76.3;
export const USD_EUR_DEMO = 0.92;
export function containerCapacity(lines: { length_mm: number; width_mm: number; thickness_mm: number; packs: number; pieces_per_pack: number }[], capacity = HC40_CAPACITY_M3) {
  const volume = lines.reduce((s, l) => s + (l.length_mm*l.width_mm*l.thickness_mm*l.packs*l.pieces_per_pack)/1e9, 0);
  return { volume: Math.round(volume * 1000) / 1000, remaining: Math.max(0, Math.round((capacity - volume) * 1000) / 1000), exceeded: volume > capacity };
}
export function paymentSchedule(net: number) {
  const cents = Math.round(net * 100);
  const down = Math.round(cents * 0.4);
  return { down: down / 100, final: (cents - down) / 100 };
}
export const creditCheck = (limit: number, exposure: number, request: number) => ({ allowed: request + exposure <= limit, remaining: Math.max(0, limit - exposure - request) });
export function containerMargin(revenueEur: number, purchaseUsd: number, costs: { amount: number; currency: string }[], rate = USD_EUR_DEMO) {
  const purchaseEur = purchaseUsd * rate;
  const landedEur = costs.reduce((s, c) => s + c.amount * (c.currency === "USD" ? rate : 1), 0);
  return { purchaseEur, landedEur, ...shipmentProfit(revenueEur, purchaseEur, landedEur) };
}
