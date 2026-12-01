import {
  LayoutDashboard, KanbanSquare, Building2, Users, FileText, ShoppingCart, ClipboardList,
  Ship, Warehouse, Trees, Receipt, Banknote, BarChart3, ShieldCheck, type LucideIcon,
} from "lucide-react";
import type { AppRole } from "./app";

export type TableName =
  | "deals" | "companies" | "contacts" | "quotes" | "sales_orders" | "purchase_orders"
  | "shipments" | "inventory_lots" | "products" | "invoices" | "payments";

export type ModuleDef = {
  key: string;
  title: string;
  icon: LucideIcon;
  group: string;
  roles: AppRole[];
  table?: TableName;
  blurb: string;
  art: "pile" | "container" | "ship" | "crane" | "forest";
};

const ALL: AppRole[] = ["admin", "sales", "logistics", "yard", "accounts", "management"];

export const MODULES: ModuleDef[] = [
  { key: "pipeline", title: "Pipeline", icon: KanbanSquare, group: "CRM", roles: ["admin", "sales", "management"], table: "deals", blurb: "Drag deals from lead to won.", art: "forest" },
  { key: "companies", title: "Companies", icon: Building2, group: "CRM", roles: ["admin", "sales", "management", "accounts", "logistics"], table: "companies", blurb: "Customers, suppliers and hauliers.", art: "crane" },
  { key: "contacts", title: "Contacts", icon: Users, group: "CRM", roles: ["admin", "sales", "management"], table: "contacts", blurb: "The people behind every account.", art: "forest" },
  { key: "quotes", title: "Quotes", icon: FileText, group: "Sales", roles: ["admin", "sales", "management", "accounts"], table: "quotes", blurb: "Price, send and convert quotes to orders.", art: "pile" },
  { key: "orders", title: "Sales orders", icon: ShoppingCart, group: "Sales", roles: ["admin", "sales", "management", "accounts", "yard", "logistics"], table: "sales_orders", blurb: "Confirmed orders, picking and dispatch.", art: "container" },
  { key: "purchasing", title: "Purchase orders", icon: ClipboardList, group: "Supply", roles: ["admin", "logistics", "accounts", "management"], table: "purchase_orders", blurb: "Buying from Baltic and Nordic mills.", art: "forest" },
  { key: "shipments", title: "Shipments", icon: Ship, group: "Supply", roles: ["admin", "logistics", "yard", "management", "sales"], table: "shipments", blurb: "Vessels, containers and routes on the map.", art: "ship" },
  { key: "stock", title: "Yard stock", icon: Warehouse, group: "Supply", roles: ["admin", "yard", "logistics", "sales", "management"], table: "inventory_lots", blurb: "Lots by bay, volume and status.", art: "pile" },
  { key: "products", title: "Products", icon: Trees, group: "Supply", roles: ALL, table: "products", blurb: "Species, grades, sizes and prices.", art: "pile" },
  { key: "invoices", title: "Invoices", icon: Receipt, group: "Finance", roles: ["admin", "accounts", "management"], table: "invoices", blurb: "Issue, chase and reconcile invoices.", art: "container" },
  { key: "payments", title: "Payments", icon: Banknote, group: "Finance", roles: ["admin", "accounts", "management"], table: "payments", blurb: "Money in, matched to invoices.", art: "container" },
  { key: "reports", title: "Reports", icon: BarChart3, group: "Insight", roles: ["admin", "management", "accounts"], blurb: "Margins, volumes and trends.", art: "crane" },
];

export const DASHBOARD = { key: "dashboard", title: "Dashboard", icon: LayoutDashboard };
export const USERS_MODULE = { key: "users", title: "Users & roles", icon: ShieldCheck };

export const GROUPS = ["CRM", "Sales", "Supply", "Finance", "Insight"] as const;

export function visibleModules(roles: AppRole[]) {
  return MODULES.filter((m) => m.roles.some((r) => roles.includes(r)));
}

/** Mirrors the database write policies so the UI hides actions a role can't perform. */
export const WRITE_ROLES: Partial<Record<TableName, AppRole[]>> = {
  companies: ["admin", "sales", "management"],
  contacts: ["admin", "sales", "management"],
  deals: ["admin", "sales", "management"],
  shipments: ["admin", "logistics"],
};

export function canWrite(roles: AppRole[], table: TableName) {
  return (WRITE_ROLES[table] ?? []).some((r) => roles.includes(r));
}
