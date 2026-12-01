# Forest To Freight

Build a working ERP and CRM web app for a UK timber import-export business,
called "TimberTrade" (placeholder name, keep it in one config file). It is a
demo with dummy data, but every screen must work end to end: create, edit,
move, convert, save. Ask me any clarifying questions first.


USERS AND ROLES: email login. Roles: admin, sales, logistics, yard, accounts,
management. Store roles in a separate user_roles table, not on the profile.
Row-level security on every table; sales cannot edit accounting records, and
only admin can manage users. Create 6 demo users, one per role, with a
"Sign in as" shortcut on the login page for demo purposes only.

DESIGN: Direction inspired https://ordix.org/lv/ Exact this.
copy The  brand, logo, text or artwork.

- Intro: a short animated logo reveal (the wordmark draws in), then a
  full-screen loader with a running percentage counter from 0 to 100 that
  fades into the app. Show it once per session and allow skip.
- Micro animations: count-up numbers on KPI cards, smooth page transitions,
  scroll-reveal on the public site, drag animation on kanban cards, animated
  route lines on the shipment map, progress bars filling.
- Illustrations: create original line illustrations as inline SVG in cream and
  oak on burgundy: a stacked timber pile, a shipping container, a cargo ship,
  a crane, a forest edge. Use them on the login page, empty states, loader
  and public website. Animate with subtle motion such as a ship drifting and
  planks sliding into a stack.
- Respect prefers-reduced-motion. Accessible, WCAG AA, keyboard friendly.
- Cookie banner with Deny, Settings, Accept. No non-essential cookies before
  consent.

LAYOUT: left sidebar with modules, top bar with search, notifications and
user menu, responsive, dark and light toggle.

For this step build only the design system, intro loader, login with demo
users, the layout shell, roles and the database schema with seed data. 

/

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://forest-to-freight.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/8eb2796d-94c7-4259-97e4-07cf7cb89635).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
