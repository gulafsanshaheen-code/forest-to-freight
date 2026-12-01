
-- ===== existing tables: new columns =====
ALTER TABLE public.deals ADD COLUMN species text, ADD COLUMN volume_m3 numeric NOT NULL DEFAULT 0, ADD COLUMN source text NOT NULL DEFAULT 'Manual', ADD COLUMN contact_id uuid REFERENCES public.contacts(id) ON DELETE SET NULL, ADD COLUMN notes text;
CREATE INDEX deals_contact_idx ON public.deals(contact_id);
CREATE INDEX deals_company_idx ON public.deals(company_id);
CREATE INDEX activities_deal_idx ON public.activities(deal_id, created_at desc);

ALTER TABLE public.products ADD COLUMN form text NOT NULL DEFAULT 'Sawn', ADD COLUMN description text;

ALTER TABLE public.quotes ADD COLUMN currency text NOT NULL DEFAULT 'GBP', ADD COLUMN incoterm text NOT NULL DEFAULT 'DAP', ADD COLUMN payment_terms_days integer NOT NULL DEFAULT 30, ADD COLUMN notes text,
  ADD COLUMN share_token uuid NOT NULL DEFAULT gen_random_uuid(), ADD COLUMN signed_name text, ADD COLUMN signed_date date, ADD COLUMN accepted_at timestamptz, ADD COLUMN sent_at timestamptz;
CREATE UNIQUE INDEX quotes_share_token_idx ON public.quotes(share_token);
CREATE INDEX quotes_deal_idx ON public.quotes(deal_id);

ALTER TABLE public.sales_orders ADD COLUMN currency text NOT NULL DEFAULT 'GBP', ADD COLUMN delivery_address text, ADD COLUMN delivery_date date;
CREATE INDEX sales_orders_quote_idx ON public.sales_orders(quote_id);

ALTER TABLE public.purchase_orders ADD COLUMN sales_order_id uuid REFERENCES public.sales_orders(id) ON DELETE SET NULL, ADD COLUMN shipment_id uuid REFERENCES public.shipments(id) ON DELETE SET NULL, ADD COLUMN expected_date date;
CREATE INDEX po_so_idx ON public.purchase_orders(sales_order_id);
CREATE INDEX po_shipment_idx ON public.purchase_orders(shipment_id);
UPDATE public.purchase_orders SET status = 'confirmed' WHERE status = 'ordered';

ALTER TABLE public.shipments ADD COLUMN container_no text, ADD COLUMN bill_of_lading text, ADD COLUMN seal_no text, ADD COLUMN allocation_basis text NOT NULL DEFAULT 'volume',
  ADD COLUMN ready_to_ship boolean NOT NULL DEFAULT false, ADD COLUMN ready_override_reason text;
UPDATE public.purchase_orders p SET shipment_id = s.id FROM public.shipments s WHERE s.purchase_order_id = p.id;

ALTER TABLE public.inventory_lots ADD COLUMN yard text NOT NULL DEFAULT 'Tilbury', ADD COLUMN pieces integer NOT NULL DEFAULT 0, ADD COLUMN moisture_pct numeric, ADD COLUMN length_mm integer, ADD COLUMN width_mm integer, ADD COLUMN thickness_mm integer,
  ADD COLUMN qc_status text NOT NULL DEFAULT 'pass', ADD COLUMN received_at date NOT NULL DEFAULT current_date, ADD COLUMN unit_cost numeric NOT NULL DEFAULT 0, ADD COLUMN weight_kg numeric NOT NULL DEFAULT 0, ADD COLUMN allocated_m3 numeric NOT NULL DEFAULT 0;
CREATE INDEX lots_product_idx ON public.inventory_lots(product_id);
CREATE INDEX lots_shipment_idx ON public.inventory_lots(shipment_id);

ALTER TABLE public.invoices ADD COLUMN currency text NOT NULL DEFAULT 'GBP', ADD COLUMN vat_rate numeric NOT NULL DEFAULT 20;
CREATE INDEX invoices_so_idx ON public.invoices(sales_order_id);
CREATE INDEX payments_invoice_idx ON public.payments(invoice_id);

-- ===== new tables =====
CREATE TABLE public.quote_lines (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), quote_id uuid NOT NULL REFERENCES public.quotes(id) ON DELETE CASCADE, species text NOT NULL, grade text NOT NULL DEFAULT '', form text NOT NULL DEFAULT 'Sawn', volume_m3 numeric NOT NULL DEFAULT 0, unit_price numeric NOT NULL DEFAULT 0, currency text NOT NULL DEFAULT 'GBP', position integer NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX quote_lines_quote_idx ON public.quote_lines(quote_id);

CREATE TABLE public.sales_order_lines (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), sales_order_id uuid NOT NULL REFERENCES public.sales_orders(id) ON DELETE CASCADE, species text NOT NULL, grade text NOT NULL DEFAULT '', form text NOT NULL DEFAULT 'Sawn', volume_m3 numeric NOT NULL DEFAULT 0, unit_price numeric NOT NULL DEFAULT 0, currency text NOT NULL DEFAULT 'GBP', allocated_m3 numeric NOT NULL DEFAULT 0, needs_purchasing boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX so_lines_so_idx ON public.sales_order_lines(sales_order_id);

CREATE TABLE public.lot_allocations (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), sales_order_line_id uuid NOT NULL REFERENCES public.sales_order_lines(id) ON DELETE CASCADE, lot_id uuid NOT NULL REFERENCES public.inventory_lots(id) ON DELETE CASCADE, volume_m3 numeric NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX alloc_line_idx ON public.lot_allocations(sales_order_line_id);
CREATE INDEX alloc_lot_idx ON public.lot_allocations(lot_id);

CREATE TABLE public.purchase_order_lines (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), purchase_order_id uuid NOT NULL REFERENCES public.purchase_orders(id) ON DELETE CASCADE, sales_order_line_id uuid REFERENCES public.sales_order_lines(id) ON DELETE SET NULL, species text NOT NULL, grade text NOT NULL DEFAULT '', form text NOT NULL DEFAULT 'Sawn', volume_m3 numeric NOT NULL DEFAULT 0, unit_price numeric NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX po_lines_po_idx ON public.purchase_order_lines(purchase_order_id);
CREATE INDEX po_lines_sol_idx ON public.purchase_order_lines(sales_order_line_id);

CREATE TABLE public.shipment_events (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), shipment_id uuid NOT NULL REFERENCES public.shipments(id) ON DELETE CASCADE, status text NOT NULL, note text, user_id uuid, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX ship_events_idx ON public.shipment_events(shipment_id, created_at);

CREATE TABLE public.shipment_costs (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), shipment_id uuid NOT NULL REFERENCES public.shipments(id) ON DELETE CASCADE, kind text NOT NULL, description text, amount numeric NOT NULL DEFAULT 0, currency text NOT NULL DEFAULT 'GBP', fx_to_gbp numeric NOT NULL DEFAULT 1, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX ship_costs_idx ON public.shipment_costs(shipment_id);

CREATE TABLE public.shipment_documents (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), shipment_id uuid NOT NULL REFERENCES public.shipments(id) ON DELETE CASCADE, name text NOT NULL, kind text NOT NULL DEFAULT 'Other', storage_path text NOT NULL, user_id uuid, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX ship_docs_idx ON public.shipment_documents(shipment_id);

CREATE TABLE public.certificates (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, kind text NOT NULL, company_id uuid REFERENCES public.companies(id) ON DELETE SET NULL, reference text, issued_at date, expires_at date, storage_path text, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX certs_company_idx ON public.certificates(company_id);

CREATE TABLE public.compliance_items (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), shipment_id uuid NOT NULL REFERENCES public.shipments(id) ON DELETE CASCADE, item text NOT NULL, required boolean NOT NULL DEFAULT true, status text NOT NULL DEFAULT 'missing', note text, storage_path text, updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE (shipment_id, item));

CREATE TABLE public.due_diligence (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), lot_id uuid NOT NULL UNIQUE REFERENCES public.inventory_lots(id) ON DELETE CASCADE, information text NOT NULL DEFAULT '', risk_assessment text NOT NULL DEFAULT '', risk_level text NOT NULL DEFAULT 'not assessed', risk_mitigation text NOT NULL DEFAULT '', status text NOT NULL DEFAULT 'draft', storage_path text, updated_at timestamptz NOT NULL DEFAULT now());

CREATE TABLE public.compliance_overrides (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), shipment_id uuid NOT NULL REFERENCES public.shipments(id) ON DELETE CASCADE, reason text NOT NULL, missing_items text[] NOT NULL DEFAULT '{}', user_id uuid, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX overrides_ship_idx ON public.compliance_overrides(shipment_id);

CREATE TABLE public.bank_lines (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), booked_at date NOT NULL, description text NOT NULL, reference text, amount numeric NOT NULL, matched_invoice_id uuid REFERENCES public.invoices(id) ON DELETE SET NULL, payment_id uuid REFERENCES public.payments(id) ON DELETE SET NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX bank_lines_inv_idx ON public.bank_lines(matched_invoice_id);
CREATE INDEX bank_lines_pay_idx ON public.bank_lines(payment_id);

CREATE TABLE public.supplier_bills (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), number text NOT NULL, supplier_id uuid NOT NULL REFERENCES public.companies(id), purchase_order_id uuid REFERENCES public.purchase_orders(id) ON DELETE SET NULL, amount numeric NOT NULL DEFAULT 0, currency text NOT NULL DEFAULT 'EUR', issued_at date NOT NULL DEFAULT current_date, due_date date, status text NOT NULL DEFAULT 'unpaid', created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX bills_supplier_idx ON public.supplier_bills(supplier_id);
CREATE INDEX bills_po_idx ON public.supplier_bills(purchase_order_id);

CREATE TABLE public.quote_requests (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, company text NOT NULL, email text NOT NULL, phone text, country text NOT NULL, species text NOT NULL, form text, grade text, volume numeric NOT NULL, volume_unit text NOT NULL DEFAULT 'm3', destination_port text, incoterm text, message text, deal_id uuid REFERENCES public.deals(id) ON DELETE SET NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX quote_requests_deal_idx ON public.quote_requests(deal_id);

CREATE TABLE public.audit_log (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), table_name text NOT NULL, record_id uuid, action text NOT NULL, changes jsonb, user_id uuid, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX audit_created_idx ON public.audit_log(created_at desc);

-- ===== grants =====
GRANT SELECT, INSERT, UPDATE, DELETE ON public.quote_lines, public.sales_order_lines, public.lot_allocations, public.purchase_order_lines, public.shipment_events, public.shipment_costs, public.shipment_documents, public.certificates, public.compliance_items, public.due_diligence, public.bank_lines, public.supplier_bills TO authenticated;
GRANT SELECT ON public.compliance_overrides, public.quote_requests, public.audit_log TO authenticated;
GRANT ALL ON public.quote_lines, public.sales_order_lines, public.lot_allocations, public.purchase_order_lines, public.shipment_events, public.shipment_costs, public.shipment_documents, public.certificates, public.compliance_items, public.due_diligence, public.bank_lines, public.supplier_bills, public.compliance_overrides, public.quote_requests, public.audit_log TO service_role;
GRANT SELECT (id, sku, species, grade, treatment, dimensions, origin, unit, form, description) ON public.products TO anon;

ALTER TABLE public.quote_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales_order_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lot_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_order_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipment_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipment_costs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipment_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.compliance_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.due_diligence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.compliance_overrides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bank_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supplier_bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quote_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

-- ===== policies: staff read, role-scoped writes =====
DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT * FROM (VALUES
    ('quote_lines', '{admin,sales,management}'),
    ('sales_order_lines', '{admin,sales,accounts,management}'),
    ('lot_allocations', '{admin,sales,accounts,yard,management}'),
    ('purchase_order_lines', '{admin,logistics,accounts,management}'),
    ('shipment_events', '{admin,logistics,yard}'),
    ('shipment_costs', '{admin,logistics,accounts}'),
    ('shipment_documents', '{admin,logistics}'),
    ('certificates', '{admin,logistics}'),
    ('compliance_items', '{admin,logistics}'),
    ('due_diligence', '{admin,logistics,yard}'),
    ('bank_lines', '{admin,accounts}'),
    ('supplier_bills', '{admin,accounts}')
  ) AS t(tbl, roles) LOOP
    EXECUTE format('CREATE POLICY "Staff read %1$s" ON public.%1$I FOR SELECT TO authenticated USING ((SELECT public.is_staff((SELECT auth.uid()))))', r.tbl);
    EXECUTE format('CREATE POLICY "Writers insert %1$s" ON public.%1$I FOR INSERT TO authenticated WITH CHECK ((SELECT public.has_any_role((SELECT auth.uid()), %2$L::public.app_role[])))', r.tbl, r.roles);
    EXECUTE format('CREATE POLICY "Writers update %1$s" ON public.%1$I FOR UPDATE TO authenticated USING ((SELECT public.has_any_role((SELECT auth.uid()), %2$L::public.app_role[]))) WITH CHECK ((SELECT public.has_any_role((SELECT auth.uid()), %2$L::public.app_role[])))', r.tbl, r.roles);
    EXECUTE format('CREATE POLICY "Writers delete %1$s" ON public.%1$I FOR DELETE TO authenticated USING ((SELECT public.has_any_role((SELECT auth.uid()), %2$L::public.app_role[])))', r.tbl, r.roles);
  END LOOP;
END $$;
CREATE POLICY "Staff read overrides" ON public.compliance_overrides FOR SELECT TO authenticated USING ((SELECT public.is_staff((SELECT auth.uid()))));
CREATE POLICY "Staff read quote requests" ON public.quote_requests FOR SELECT TO authenticated USING ((SELECT public.is_staff((SELECT auth.uid()))));
CREATE POLICY "Admin and management read audit" ON public.audit_log FOR SELECT TO authenticated USING ((SELECT public.has_any_role((SELECT auth.uid()), '{admin,management}'::public.app_role[])));
CREATE POLICY "Public read products" ON public.products FOR SELECT TO anon USING (true);

-- ===== audit trail =====
CREATE OR REPLACE FUNCTION public.audit_row() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE diff jsonb; k text;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    diff := '{}'::jsonb;
    FOR k IN SELECT jsonb_object_keys(to_jsonb(NEW)) LOOP
      IF to_jsonb(NEW)->k IS DISTINCT FROM to_jsonb(OLD)->k AND k NOT IN ('updated_at') THEN
        diff := diff || jsonb_build_object(k, jsonb_build_object('from', to_jsonb(OLD)->k, 'to', to_jsonb(NEW)->k));
      END IF;
    END LOOP;
    IF diff = '{}'::jsonb THEN RETURN NEW; END IF;
    INSERT INTO public.audit_log(table_name, record_id, action, changes, user_id) VALUES (TG_TABLE_NAME, NEW.id, 'update', diff, auth.uid());
    RETURN NEW;
  ELSIF TG_OP = 'INSERT' THEN
    INSERT INTO public.audit_log(table_name, record_id, action, changes, user_id) VALUES (TG_TABLE_NAME, NEW.id, 'create', to_jsonb(NEW), auth.uid());
    RETURN NEW;
  ELSE
    INSERT INTO public.audit_log(table_name, record_id, action, changes, user_id) VALUES (TG_TABLE_NAME, OLD.id, 'delete', to_jsonb(OLD), auth.uid());
    RETURN OLD;
  END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.audit_row() FROM public, anon, authenticated;
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['deals','companies','contacts','quotes','sales_orders','purchase_orders','shipments','inventory_lots','invoices','payments','certificates','compliance_items','due_diligence','shipment_costs','supplier_bills','bank_lines','products'] LOOP
    EXECUTE format('CREATE TRIGGER audit_%1$s AFTER INSERT OR UPDATE OR DELETE ON public.%1$I FOR EACH ROW EXECUTE FUNCTION public.audit_row()', t);
  END LOOP;
END $$;

-- ===== shipments: timeline, checklist, ready-to-ship gate =====
CREATE OR REPLACE FUNCTION public.shipment_after_change() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.shipment_events(shipment_id, status, note, user_id) VALUES (NEW.id, NEW.status, 'Shipment created', auth.uid());
    INSERT INTO public.compliance_items(shipment_id, item, required)
      SELECT NEW.id, i, i <> 'cites' FROM unnest(ARRAY['phytosanitary','treatment','legality','fsc_pefc','cites']) i ON CONFLICT DO NOTHING;
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.shipment_events(shipment_id, status, user_id) VALUES (NEW.id, NEW.status, auth.uid());
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.ready_to_ship AND NOT OLD.ready_to_ship THEN
    INSERT INTO public.shipment_events(shipment_id, status, note, user_id) VALUES (NEW.id, 'ready_to_ship', coalesce('Admin override: ' || NEW.ready_override_reason, 'Checklist complete'), auth.uid());
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.shipment_after_change() FROM public, anon, authenticated;
CREATE TRIGGER shipment_after_change AFTER INSERT OR UPDATE ON public.shipments FOR EACH ROW EXECUTE FUNCTION public.shipment_after_change();

CREATE OR REPLACE FUNCTION public.shipment_ready_gate() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE missing text[];
BEGIN
  IF NEW.ready_to_ship AND NOT coalesce(OLD.ready_to_ship, false) THEN
    SELECT coalesce(array_agg(item), '{}') INTO missing FROM public.compliance_items WHERE shipment_id = NEW.id AND required AND status = 'missing';
    IF array_length(missing, 1) > 0 THEN
      IF coalesce(btrim(NEW.ready_override_reason), '') = '' THEN
        RAISE EXCEPTION 'Required compliance items are missing: %', array_to_string(missing, ', ') USING ERRCODE = 'P0001';
      END IF;
      IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin') THEN
        RAISE EXCEPTION 'Only an admin can override missing compliance items' USING ERRCODE = 'P0001';
      END IF;
      INSERT INTO public.compliance_overrides(shipment_id, reason, missing_items, user_id) VALUES (NEW.id, btrim(NEW.ready_override_reason), missing, auth.uid());
    ELSE
      NEW.ready_override_reason := NULL;
    END IF;
  END IF;
  IF NOT NEW.ready_to_ship THEN NEW.ready_override_reason := NULL; END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.shipment_ready_gate() FROM public, anon, authenticated;
CREATE TRIGGER shipment_ready_gate BEFORE UPDATE ON public.shipments FOR EACH ROW EXECUTE FUNCTION public.shipment_ready_gate();

-- ===== quote → sales order with stock allocation =====
CREATE SEQUENCE IF NOT EXISTS public.sales_order_seq START 2100;
GRANT USAGE ON SEQUENCE public.sales_order_seq TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.convert_quote_to_order(_quote_id uuid) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE q record; ln record; lot record; so_id uuid; remaining numeric; take numeric; alloc numeric;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_any_role(auth.uid(), '{admin,sales,management}') THEN
    RAISE EXCEPTION 'Not allowed to convert quotes' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO q FROM public.quotes WHERE id = _quote_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Quote not found'; END IF;
  SELECT id INTO so_id FROM public.sales_orders WHERE quote_id = _quote_id LIMIT 1;
  IF so_id IS NOT NULL THEN RETURN so_id; END IF;

  INSERT INTO public.sales_orders(number, company_id, quote_id, status, incoterm, total, currency)
    VALUES ('SO-' || nextval('public.sales_order_seq'), q.company_id, q.id, 'confirmed', q.incoterm, q.total, q.currency) RETURNING id INTO so_id;

  FOR ln IN SELECT * FROM public.quote_lines WHERE quote_id = _quote_id ORDER BY position LOOP
    INSERT INTO public.sales_order_lines(sales_order_id, species, grade, form, volume_m3, unit_price, currency)
      VALUES (so_id, ln.species, ln.grade, ln.form, ln.volume_m3, ln.unit_price, ln.currency) RETURNING id INTO take;
    -- reuse var: store new line id
    remaining := ln.volume_m3; alloc := 0;
    FOR lot IN
      SELECT l.id, l.volume_m3 - l.allocated_m3 AS free FROM public.inventory_lots l JOIN public.products p ON p.id = l.product_id
      WHERE lower(p.species) = lower(ln.species) AND (ln.grade = '' OR lower(p.grade) = lower(ln.grade))
        AND l.status IN ('in_stock', 'reserved') AND l.qc_status <> 'fail' AND l.volume_m3 - l.allocated_m3 > 0
      ORDER BY l.received_at, l.created_at FOR UPDATE OF l
    LOOP
      EXIT WHEN remaining <= 0;
      INSERT INTO public.lot_allocations(sales_order_line_id, lot_id, volume_m3)
        SELECT sol.id, lot.id, least(remaining, lot.free) FROM public.sales_order_lines sol WHERE sol.sales_order_id = so_id ORDER BY sol.created_at DESC, sol.id LIMIT 1;
      UPDATE public.inventory_lots SET allocated_m3 = allocated_m3 + least(remaining, lot.free),
        status = CASE WHEN allocated_m3 + least(remaining, lot.free) >= volume_m3 THEN 'reserved' ELSE status END WHERE id = lot.id;
      alloc := alloc + least(remaining, lot.free);
      remaining := remaining - least(remaining, lot.free);
    END LOOP;
    UPDATE public.sales_order_lines SET allocated_m3 = alloc, needs_purchasing = remaining > 0
      WHERE id = (SELECT id FROM public.sales_order_lines WHERE sales_order_id = so_id ORDER BY created_at DESC, id LIMIT 1);
  END LOOP;

  UPDATE public.quotes SET status = 'accepted', accepted_at = coalesce(accepted_at, now()) WHERE id = _quote_id;
  IF q.deal_id IS NOT NULL THEN UPDATE public.deals SET stage = 'won', probability = 100 WHERE id = q.deal_id; END IF;
  RETURN so_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.convert_quote_to_order(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.convert_quote_to_order(uuid) TO authenticated, service_role;

-- ===== backfill demo data =====
UPDATE public.inventory_lots l SET unit_cost = round(p.list_price * 0.72, 2), weight_kg = round(l.volume_m3 * CASE WHEN p.species ILIKE '%oak%' THEN 750 WHEN p.species ILIKE '%ply%' OR p.species ILIKE '%osb%' THEN 650 ELSE 480 END),
  pieces = round(l.volume_m3 * 60), moisture_pct = 18, received_at = (l.created_at::date - (random() * 120)::int),
  yard = CASE WHEN l.yard_location LIKE 'Shed%' THEN 'Hull' ELSE 'Tilbury' END
  FROM public.products p WHERE p.id = l.product_id;
UPDATE public.inventory_lots SET qc_status = 'fail' WHERE status = 'quarantine';
UPDATE public.products SET form = CASE WHEN species ILIKE '%ply%' OR species ILIKE '%osb%' THEN 'Sheet' WHEN grade ILIKE '%C1%' OR grade ILIKE '%C2%' THEN 'Planed (PAR)' ELSE 'Sawn' END,
  description = species || ' in ' || grade || ' grade, ' || dimensions || ', ' || lower(treatment) || '. Sourced from ' || origin || '.';
UPDATE public.deals d SET species = (SELECT species FROM public.products ORDER BY sku OFFSET (abs(hashtext(d.id::text)) % 6) LIMIT 1), volume_m3 = round(d.value / 350.0, 1);
UPDATE public.shipments SET container_no = 'MSKU' || lpad((abs(hashtext(id::text)) % 9999999)::text, 7, '0'), bill_of_lading = 'BL' || upper(substr(md5(id::text), 1, 8)), seal_no = 'SL' || (abs(hashtext(reference)) % 999999);
INSERT INTO public.quote_lines(quote_id, species, grade, form, volume_m3, unit_price, currency)
  SELECT q.id, 'Spruce', 'C24', 'Planed (PAR)', round(q.total / 345.0, 1), 345, 'GBP' FROM public.quotes q;
INSERT INTO public.sales_order_lines(sales_order_id, species, grade, volume_m3, unit_price, allocated_m3)
  SELECT s.id, 'Spruce', 'C24', round(s.total / 345.0, 1), 345, round(s.total / 345.0, 1) FROM public.sales_orders s;
INSERT INTO public.purchase_order_lines(purchase_order_id, species, grade, volume_m3, unit_price)
  SELECT p.id, 'Spruce', 'C24', round(p.total / 250.0, 1), 250 FROM public.purchase_orders p;
INSERT INTO public.shipment_events(shipment_id, status, note, created_at) SELECT id, status, 'Imported from demo data', created_at FROM public.shipments;
INSERT INTO public.compliance_items(shipment_id, item, required, status)
  SELECT s.id, i, i <> 'cites', CASE WHEN s.status = 'delivered' THEN 'complete' WHEN i IN ('phytosanitary','legality') THEN 'complete' WHEN i = 'treatment' THEN 'pending' ELSE 'missing' END
  FROM public.shipments s CROSS JOIN unnest(ARRAY['phytosanitary','treatment','legality','fsc_pefc','cites']) i ON CONFLICT DO NOTHING;
INSERT INTO public.shipment_costs(shipment_id, kind, amount, currency, fx_to_gbp)
  SELECT s.id, k.kind, k.amt * s.containers, k.cur, CASE k.cur WHEN 'EUR' THEN 0.85 WHEN 'USD' THEN 0.79 ELSE 1 END
  FROM public.shipments s CROSS JOIN (VALUES ('Freight', 1450, 'USD'), ('Insurance', 120, 'GBP'), ('Port', 260, 'GBP'), ('Haulage', 380, 'GBP')) k(kind, amt, cur) WHERE s.direction = 'import';
INSERT INTO public.certificates(name, kind, company_id, reference, issued_at, expires_at)
  SELECT c.name || ' FSC chain of custody', 'FSC', c.id, 'FSC-C' || (100000 + abs(hashtext(c.id::text)) % 89999), current_date - 300, current_date + (CASE WHEN row_number() OVER () % 3 = 0 THEN 25 ELSE 300 END)
  FROM public.companies c WHERE c.kind IN ('supplier','both');
INSERT INTO public.certificates(name, kind, company_id, reference, issued_at, expires_at)
  SELECT c.name || ' PEFC certificate', 'PEFC', c.id, 'PEFC/' || (10 + abs(hashtext(c.name)) % 80) || '-31-' || (100 + abs(hashtext(c.id::text)) % 800), current_date - 500, current_date + (CASE WHEN row_number() OVER () % 2 = 0 THEN 12 ELSE -5 END)
  FROM public.companies c WHERE c.kind IN ('supplier','both') LIMIT 3;
INSERT INTO public.due_diligence(lot_id, information, risk_assessment, risk_level, risk_mitigation, status)
  SELECT l.id, 'Species, country of harvest and supplier recorded from mill paperwork.', 'Country risk reviewed against supplier evidence.', 'low', 'Supplier chain-of-custody evidence on file.', CASE WHEN l.status = 'quarantine' THEN 'in review' ELSE 'complete' END FROM public.inventory_lots l;
INSERT INTO public.bank_lines(booked_at, description, reference, amount)
  SELECT current_date - 3, 'Faster payment ' || c.name, i.number, i.amount + i.vat FROM public.invoices i JOIN public.companies c ON c.id = i.company_id WHERE i.status IN ('sent','overdue') LIMIT 1;
INSERT INTO public.supplier_bills(number, supplier_id, purchase_order_id, amount, currency, issued_at, due_date, status)
  SELECT 'BILL-' || substr(p.number, 4), p.supplier_id, p.id, CASE WHEN row_number() OVER () = 2 THEN p.total * 1.03 ELSE p.total END, p.currency, current_date - 20, current_date + 10, 'unpaid' FROM public.purchase_orders p;
