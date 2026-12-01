import type { QuoteRequest } from "./public-schemas";
import { cuftToM3 } from "./calc";

async function admin() { return (await import("@/integrations/supabase/client.server")).supabaseAdmin; }

/** Stores a website request, creates (or reuses) the company and contact, adds a "Website" lead and notifies sales. */
export async function saveQuoteRequest(r: QuoteRequest) {
  if (r.website) return { ok: true as const }; // bot filled the honeypot: pretend success, store nothing
  const db = await admin();
  const since = new Date(Date.now() - 2 * 60 * 1000).toISOString();
  const { count } = await db.from("quote_requests").select("id", { count: "exact", head: true }).eq("email", r.email.toLowerCase()).gte("created_at", since);
  if ((count ?? 0) > 0) return { ok: false as const, error: "We already have your request — we'll be in touch shortly." };

  const vol = Math.round((r.volume_unit === "cuft" ? cuftToM3(r.volume) : r.volume) * 1000) / 1000;
  let { data: co } = await db.from("companies").select("id").ilike("name", r.company).maybeSingle();
  if (!co) {
    const ins = await db.from("companies").insert({ name: r.company, kind: "customer", country: r.country, credit_limit: 0, payment_terms_days: 30 }).select("id").single();
    if (ins.error) throw ins.error;
    co = ins.data;
  }
  const { data: contact } = await db.from("contacts").insert({ company_id: co.id, full_name: r.name, email: r.email.toLowerCase(), phone: r.phone || null, position: null }).select("id").single();
  const { count: leads } = await db.from("deals").select("id", { count: "exact", head: true }).eq("stage", "lead");
  const notes = [
    `Website request: ${r.species}${r.grade ? ` ${r.grade}` : ""}, ${r.form}, ${r.volume} ${r.volume_unit === "cuft" ? "ft³" : "m³"}`,
    `Incoterm ${r.incoterm}${r.destination_port ? ` to ${r.destination_port}` : ""}`,
    r.phone ? `Phone/WhatsApp: ${r.phone}` : "", r.message ? `Message: ${r.message}` : "",
  ].filter(Boolean).join("\n");
  const deal = await db.from("deals").insert({
    title: `${r.species} ${vol} m³ — website request`, company_id: co.id, contact_id: contact?.id ?? null, stage: "lead", value: 0, probability: 10,
    position: leads ?? 0, source: "Website", species: r.species, volume_m3: vol, notes,
  }).select("id").single();
  if (deal.error) throw deal.error;
  await db.from("quote_requests").insert({ ...r, email: r.email.toLowerCase(), phone: r.phone || null, grade: r.grade || null, destination_port: r.destination_port || null, message: r.message || null, deal_id: deal.data.id, website: undefined } as never);

  const { data: staff } = await db.from("user_roles").select("user_id").in("role", ["sales", "admin"]);
  const ids = Array.from(new Set((staff ?? []).map((s) => s.user_id)));
  if (ids.length) await db.from("notifications").insert(ids.map((user_id) => ({ user_id, title: `New website lead: ${r.company}`, body: `${r.species} · ${vol} m³ · ${r.country}`, link: `/m/leads/${deal.data.id}` })));
  return { ok: true as const };
}

/** Quote for the customer portal, found by its private share token. Returns only what the customer needs to see. */
export async function loadPortalQuote(token: string) {
  const db = await admin();
  const { data: q } = await db.from("quotes").select("id, number, status, currency, incoterm, payment_terms_days, valid_until, notes, created_at, signed_name, signed_date, companies(name, country)").eq("share_token", token).maybeSingle();
  if (!q) return null;
  const { data: lines } = await db.from("quote_lines").select("species, grade, form, volume_m3, unit_price, currency").eq("quote_id", q.id).order("position");
  const { id: _id, companies, ...rest } = q;
  return { ...rest, customer: { name: companies?.name ?? "", country: companies?.country ?? null }, lines: (lines ?? []).map((l) => ({ ...l, volume_m3: Number(l.volume_m3), unit_price: Number(l.unit_price) })) };
}

export async function acceptPortalQuote(token: string, name: string, date: string) {
  const db = await admin();
  const { data: q } = await db.from("quotes").select("id, status, valid_until").eq("share_token", token).maybeSingle();
  if (!q) return { ok: false as const, error: "This link is no longer valid." };
  if (q.status === "accepted") return { ok: false as const, error: "This quote has already been accepted." };
  if (q.valid_until && q.valid_until < new Date().toISOString().slice(0, 10)) return { ok: false as const, error: "This quote has expired. Please ask us for a fresh one." };
  const u = await db.from("quotes").update({ signed_name: name, signed_date: date }).eq("id", q.id);
  if (u.error) throw u.error;
  const { error } = await db.rpc("convert_quote_to_order", { _quote_id: q.id });
  if (error) throw error;
  const { data: staff } = await db.from("user_roles").select("user_id").in("role", ["sales", "admin"]);
  const ids = Array.from(new Set((staff ?? []).map((s) => s.user_id)));
  if (ids.length) await db.from("notifications").insert(ids.map((user_id) => ({ user_id, title: "Quote accepted online", body: `Signed by ${name}. A sales order was created.`, link: `/m/quotes/${q.id}` })));
  return { ok: true as const };
}

// Columns visitors may see. Prices are deliberately excluded (no prices on the public site).
const PUBLIC_PRODUCT_COLS = "id, sku, species, grade, treatment, dimensions, origin, unit, form, description";

export async function listPublicProducts() {
  const { data, error } = await (await admin()).from("products").select(PUBLIC_PRODUCT_COLS).order("species");
  if (error) { console.error("listPublicProducts", error); throw new Error("Catalogue unavailable"); }
  return data ?? [];
}

export async function getPublicProduct(id: string) {
  const { data, error } = await (await admin()).from("products").select(PUBLIC_PRODUCT_COLS).eq("id", id).maybeSingle();
  if (error) { console.error("getPublicProduct", error); throw new Error("Product unavailable"); }
  return data;
}
