
CREATE OR REPLACE FUNCTION public.convert_quote_to_order(_quote_id uuid) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE q record; ln record; lot record; so_id uuid; line_id uuid; remaining numeric; take numeric; alloc numeric;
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

  FOR ln IN SELECT * FROM public.quote_lines WHERE quote_id = _quote_id ORDER BY position, created_at LOOP
    INSERT INTO public.sales_order_lines(sales_order_id, species, grade, form, volume_m3, unit_price, currency)
      VALUES (so_id, ln.species, ln.grade, ln.form, ln.volume_m3, ln.unit_price, ln.currency) RETURNING id INTO line_id;
    remaining := ln.volume_m3; alloc := 0;
    FOR lot IN
      SELECT l.id, l.volume_m3 - l.allocated_m3 AS free FROM public.inventory_lots l JOIN public.products p ON p.id = l.product_id
      WHERE lower(p.species) = lower(ln.species) AND (ln.grade = '' OR lower(p.grade) = lower(ln.grade))
        AND l.status IN ('in_stock', 'reserved') AND l.qc_status <> 'fail' AND l.volume_m3 - l.allocated_m3 > 0
      ORDER BY l.received_at, l.created_at FOR UPDATE OF l
    LOOP
      EXIT WHEN remaining <= 0;
      take := least(remaining, lot.free);
      INSERT INTO public.lot_allocations(sales_order_line_id, lot_id, volume_m3) VALUES (line_id, lot.id, take);
      UPDATE public.inventory_lots SET allocated_m3 = allocated_m3 + take,
        status = CASE WHEN allocated_m3 + take >= volume_m3 THEN 'reserved' ELSE status END WHERE id = lot.id;
      alloc := alloc + take; remaining := remaining - take;
    END LOOP;
    UPDATE public.sales_order_lines SET allocated_m3 = alloc, needs_purchasing = remaining > 0 WHERE id = line_id;
  END LOOP;

  UPDATE public.quotes SET status = 'accepted', accepted_at = coalesce(accepted_at, now()) WHERE id = _quote_id;
  IF q.deal_id IS NOT NULL THEN UPDATE public.deals SET stage = 'won', probability = 100 WHERE id = q.deal_id; END IF;
  RETURN so_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.convert_quote_to_order(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.convert_quote_to_order(uuid) TO authenticated, service_role;

CREATE POLICY "Staff read compliance files" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'compliance' AND (SELECT public.is_staff((SELECT auth.uid()))));
CREATE POLICY "Logistics upload compliance files" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'compliance' AND (SELECT public.has_any_role((SELECT auth.uid()), '{admin,logistics,yard}'::public.app_role[])));
CREATE POLICY "Logistics delete compliance files" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'compliance' AND (SELECT public.has_any_role((SELECT auth.uid()), '{admin,logistics}'::public.app_role[])));
