
CREATE OR REPLACE FUNCTION public.allocate_lot(_line_id uuid, _lot_id uuid, _volume numeric) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE ln record; lot record; take numeric;
BEGIN
  IF NOT public.has_any_role(auth.uid(), '{admin,sales,accounts,yard,management}') THEN
    RAISE EXCEPTION 'Not allowed to allocate stock' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO ln FROM public.sales_order_lines WHERE id = _line_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order line not found'; END IF;
  SELECT * INTO lot FROM public.inventory_lots WHERE id = _lot_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Lot not found'; END IF;
  IF lot.qc_status = 'fail' OR lot.status = 'quarantine' THEN RAISE EXCEPTION 'That lot failed quality check'; END IF;
  take := least(_volume, lot.volume_m3 - lot.allocated_m3, ln.volume_m3 - ln.allocated_m3);
  IF take IS NULL OR take <= 0 THEN RAISE EXCEPTION 'Nothing left to allocate'; END IF;
  INSERT INTO public.lot_allocations(sales_order_line_id, lot_id, volume_m3) VALUES (_line_id, _lot_id, take);
  UPDATE public.inventory_lots SET allocated_m3 = allocated_m3 + take, status = CASE WHEN allocated_m3 + take >= volume_m3 THEN 'reserved' ELSE status END WHERE id = _lot_id;
  UPDATE public.sales_order_lines SET allocated_m3 = allocated_m3 + take, needs_purchasing = (allocated_m3 + take) < volume_m3 WHERE id = _line_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.allocate_lot(uuid, uuid, numeric) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.allocate_lot(uuid, uuid, numeric) TO authenticated, service_role;
