import {
  LayoutDashboard, KanbanSquare, Building2, Users, FileText, ShoppingCart, ClipboardList,
  Ship, Warehouse, Trees, Receipt, Banknote, BarChart3, ShieldCheck, FileCheck2, FileStack, TrendingUp, History, type LucideIcon,
} from "lucide-react";
import type { AppRole } from "./app";
import { OPERATIONS } from './operations';

export type DbTable =
  | "deals" | "companies" | "contacts" | "quotes" | "sales_orders" | "purchase_orders"
  | "shipments" | "inventory_lots" | "products" | "invoices" | "payments" | "supplier_bills";

export type TableName =
  | "deals" | "companies" | "contacts" | "quotes" | "sales_orders" | "purchase_orders"
  | "shipments" | "inventory_lots" | "products" | "invoices" | "payments"
  | "compliance" | "due_diligence" | "shipment_costs" | "supplier_bills" | "bank_lines";

export type ModuleDef = {
  key: string;
  title: string;
  icon: LucideIcon;
  group: string;
  roles: AppRole[];
  table?: DbTable;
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
  { key: "purchasing", title: "Purchase orders", icon: ClipboardList, group: "Supply", roles: ["admin", "logistics", "accounts", "management"], table: "purchase_orders", blurb: "USD purchasing from Chilean producers.", art: "forest" },
  { key: "shipments", title: "Shipments", icon: Ship, group: "Supply", roles: ["admin", "logistics", "yard", "management", "sales"], table: "shipments", blurb: "Vessels, containers and routes on the map.", art: "ship" },
  { key: "stock", title: "Container availability", icon: Warehouse, group: "Supply", roles: ["admin", "yard", "logistics", "sales", "management"], table: "inventory_lots", blurb: "Container programmes, transit lots and direct delivery.", art: "pile" },
  { key: "products", title: "Products", icon: Trees, group: "Supply", roles: ALL, table: "products", blurb: "Species, grades, sizes and prices.", art: "pile" },
  { key: "compliance", title: "Compliance centre", icon: FileCheck2, group: "Compliance", roles: ["admin", "logistics", "yard", "management"], blurb: "Certificates, checklists and due diligence evidence.", art: "forest" },
  { key: "invoices", title: "Invoices", icon: Receipt, group: "Finance", roles: ["admin", "accounts", "management"], table: "invoices", blurb: "Issue, chase and reconcile invoices.", art: "container" },
  { key: "payments", title: "Bank & payments", icon: Banknote, group: "Finance", roles: ["admin", "accounts", "management"], table: "payments", blurb: "Import bank lines and match them to invoices.", art: "container" },
  { key: "bills", title: "Supplier bills", icon: FileStack, group: "Finance", roles: ["admin", "accounts", "management"], table: "supplier_bills", blurb: "Mill invoices matched to purchase orders.", art: "container" },
  { key: "profit", title: "Profit per shipment", icon: TrendingUp, group: "Insight", roles: ["admin", "management", "accounts"], blurb: "Revenue less purchase and landed cost.", art: "ship" },
  { key: "reports", title: "Reports", icon: BarChart3, group: "Insight", roles: ["admin", "management", "accounts"], blurb: "Every list, exportable to CSV.", art: "crane" },
  { key: "audit", title: "Audit trail", icon: History, group: "Insight", roles: ["admin", "management"], blurb: "Who changed what, and when.", art: "crane" },
  { key: 'buyers', title: 'B2B buyers & requests', icon: ShieldCheck, group: 'Sales', roles: ['admin','sales','management'], blurb: 'Manual VAT verification and binding container requests.', art: 'container' },
  ...OPERATIONS.map((o): ModuleDef => ({key:o.key,title:o.title,icon:o.key==='messages'?FileText:o.key==='integrations'||o.key==='sync'?ClipboardList:o.key==='eudr'||o.key==='customs'?FileCheck2:o.key==='contracts'?FileStack:Banknote,group:o.key==='messages'?'CRM':o.key==='customs'?'Supply':o.key==='eudr'?'Compliance':o.key==='integrations'||o.key==='sync'?'Integrations':'Finance',roles:ALL,blurb:o.note??o.title,art:'container'})),
  {key:'b2b',title:'Buyer portal',icon:ShoppingCart,group:'Sales',roles:['verified_customer'],blurb:'Verified B2B container programmes.',art:'container'},
  {key:'partner',title:'Partner documents',icon:FileCheck2,group:'Supply',roles:['freight_forwarder','customs_broker'],blurb:'Shared container milestones and documents.',art:'container'},
];

export const DASHBOARD = { key: "dashboard", title: "Dashboard", icon: LayoutDashboard };
export const USERS_MODULE = { key: "users", title: "Users & roles", icon: ShieldCheck };

export const GROUPS = ["CRM", "Sales", "Supply", "Compliance", "Finance", "Integrations", "Insight"] as const;

export function visibleModules(roles: AppRole[]) {
  return MODULES.filter((m) => m.roles.some((r) => roles.includes(r)));
}

/** Mirrors the database write policies so the UI hides actions a role can't perform. */
export const WRITE_ROLES: Partial<Record<TableName, AppRole[]>> = {
  companies: ["admin", "sales", "management"],
  contacts: ["admin", "sales", "management"],
  deals: ["admin", "sales", "management"],
  shipments: ["admin", "logistics"],
  quotes: ["admin", "sales", "management"],
  sales_orders: ["admin", "sales", "accounts"],
  purchase_orders: ["admin", "logistics", "accounts", "management"],
  inventory_lots: ["admin", "yard", "logistics"],
  products: ["admin", "management", "yard"],
  invoices: ["admin", "accounts"],
  payments: ["admin", "accounts"],
  compliance: ["admin", "logistics"],
  due_diligence: ["admin", "logistics", "yard"],
  shipment_costs: ["admin", "logistics", "accounts"],
  supplier_bills: ["admin", "accounts"],
  bank_lines: ["admin", "accounts"],
};

export function canWrite(roles: AppRole[], table: TableName) {
  return (WRITE_ROLES[table] ?? []).some((r) => roles.includes(r));
}
