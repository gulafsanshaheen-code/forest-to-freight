// Single source for the brand name and demo settings. Rename the app here.
export const APP = {
  name: "TimberTrade",
  tagline: "Chilean timber. Hamburg hub. Direct B2B delivery.",
  description:
    "Germany-based B2B container programmes: Chile to Hamburg, then direct to German and EU customers.",
  demoPassword: "TimberDemo!2026",
} as const;

export type AppRole = "admin" | "sales" | "logistics" | "yard" | "accounts" | "management" | "verified_customer" | "freight_forwarder" | "customs_broker";

export const DEMO_USERS: { role: AppRole; email: string; name: string; title: string }[] = [
  { role: "admin", email: "admin@timbertrade.demo", name: "Alex Morgan", title: "System Administrator" },
  { role: "sales", email: "sales@timbertrade.demo", name: "Sophie Clarke", title: "Sales Manager" },
  { role: "logistics", email: "logistics@timbertrade.demo", name: "Tom Reid", title: "Logistics Coordinator" },
  { role: "yard", email: "yard@timbertrade.demo", name: "Gareth Jones", title: "Container Operations" },
  { role: "accounts", email: "accounts@timbertrade.demo", name: "Nadia Patel", title: "Financial Controller" },
  { role: "management", email: "management@timbertrade.demo", name: "Robert Hayes", title: "Managing Director" },
];

export const ROLE_LABEL: Record<AppRole, string> = {
  admin: "Admin",
  sales: "Sales",
  logistics: "Logistics",
  yard: "Container operations",
  accounts: "Accounts",
  management: "Management",
  verified_customer: "Verified buyer",
  freight_forwarder: "Freight forwarder",
  customs_broker: "Customs broker",
};
