<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Brand name, tagline and demo settings live only in `src/config/app.ts`; never hard-code the name elsewhere. Why: name is a placeholder.
- Sidebar modules and their role visibility live in `src/config/modules.ts`. Why: one source for nav, search and tests.
- Roles live in `public.user_roles`; RLS uses `is_staff`, `has_role`, `has_any_role`. Writes per table are role-scoped (invoices/payments: admin+accounts only). Why: sales must not edit accounting.
- Demo accounts are created on demand by `prepareDemoUser` (public server fn limited to the six fixed emails in `DEMO_USERS`). Why: no hand-edited auth rows and no global auto-confirm.
- Illustrations are inline SVG in `src/components/brand/illustrations.tsx`, stroked with `--cream`/`--oak` for burgundy backgrounds. Why: original art, animatable.
- No non-essential cookies: consent defaults set `consentAskEverywhere = true`; sidebar state uses localStorage, not a cookie.
- All motion must be disabled by the `prefers-reduced-motion` block in `src/styles.css`; use the `animate-*` utilities defined there.
- Business rules (VAT, FX, volume, landed cost, ageing, bank matching, cert expiry) live in `src/lib/calc.ts`, tested in `src/test/calc.test.ts`. Why: one tested source for money maths.
- Quote → order conversion and lot allocation run in DB functions `convert_quote_to_order` / `allocate_lot` (security definer, role-checked). Why: sales can reserve stock without write access to lots.
- "Ready to ship" is enforced by the `shipment_ready_gate` trigger (required items not missing, or admin override with reason logged to `compliance_overrides`). Why: the gate must hold outside the UI.
- Never claim legal compliance or certification in copy; compliance screens show the evidence-only disclaimer (`Disclaimer` in `src/components/erp/kit.tsx`).
- Public catalogue and lead requests use public server functions with no-price projections; quote-token access additionally requires verified buyer ownership and AAL2. Why: share links must not bypass the closed B2B pricing boundary.
- Every audited table has the `audit_row` trigger writing to `audit_log`; add it to new business tables. Why: the audit trail screen must stay complete.
- Lists use `DataTable` (search + CSV export); printable documents wrap content in `.print-area` and use `PrintButton`. Why: CSV for every list, browser Save-as-PDF.
- Operational areas use distinct audited tables with relational customer/supplier/container/order keys and validated detail fields in `operations.ts`; shared editors call role-scoped server functions. Why: retain linked workflows without duplicating form plumbing.
- External roles never satisfy `is_staff`; buyer pricing requires verified account and JWT AAL2, partners see explicit document shares only. Why: external access must not inherit internal ERP visibility.
- Bank transfers, ERP adapters, email delivery and accounting exchange files are demo-only until separate credential-backed implementations are authorised. Why: a recorded draft must never imply external execution.
