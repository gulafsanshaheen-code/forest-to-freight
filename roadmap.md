# Roadmap
- [x] Germany transition: Chile suppliers, Hamburg hub, EUR/USD, neutral drop-shipment copy and data
- [x] Verified B2B buyer profiles, mandatory TOTP, container configurator and binding requests
- [x] Integration queues and correspondence outbox with safe demo adapters
- [x] Invoice schedules, dunning, DATEV exports, bank drafts and letters of credit
- [x] Customs/EUDR archive, external sharing, contracts, insurance, credit controls and claims
- [x] Navigation, dashboard, audit and calculation/role tests; admin dashboard, all new module pages and saved correspondence verified
- [x] Step 1: design system, intro loader, login with demo users, layout shell, roles, schema + seed
- [x] Step 2: contacts, pipeline (drag), shipments (map, book, edit, move status)
- [x] Step 3 Sales: pipeline filters + lead detail, quote builder + PDF, accept → order + allocation, customer portal
- [x] Step 3 Supply: POs from shortfall, shipment detail (map, timeline, docs, costs), landed cost, goods in, stock, dispatch prints
- [x] Step 3 Compliance, accounts (invoices, VAT, bank rec, aged debtors, bills), profit, role dashboards, reports CSV, audit
- [x] Step 3 Public site /site (home, products, detail, sourcing, about, contact + quote form → lead), privacy + cookie pages

Verification: 30 calculation/role tests passed. Admin dashboard and 16 module pages loaded; linked correspondence saved and read back without runtime errors. Buyer registration/access gate and pending-evidence badges checked. Full buyer TOTP-to-order and external partner flows have not been manually exercised. ERP, banking, mail and accounting exports remain explicitly demo-only; trust evidence is pending.
