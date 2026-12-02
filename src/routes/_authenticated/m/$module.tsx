import { createFileRoute, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { MODULES } from "@/config/modules";
import { EmptyState } from "@/components/brand/empty-state";
import { APP } from "@/config/app";
import { operation } from '@/config/operations';
import { OperationsPage, opsQuery } from '@/components/erp/operations-page';
import { Link } from '@tanstack/react-router';

const countQuery = (table: (typeof MODULES)[number]["table"]) =>
  queryOptions({
    queryKey: ["count", table ?? "none"],
    queryFn: async () => {
      if (!table) return null;
      const { count } = await supabase.from(table).select("id", { count: "exact", head: true });
      return count ?? 0;
    },
  });

export const Route = createFileRoute("/_authenticated/m/$module")({
  validateSearch: (s:Record<string,unknown>):{company?:string;supplier?:string;container?:string;order?:string}=>{const result:{company?:string;supplier?:string;container?:string;order?:string}={};for(const k of ["company","supplier","container","order"] as const){if(typeof s[k]==="string")result[k]=s[k];}return result;},
  loader: async ({ params, context }) => {
    const mod = MODULES.find((m) => m.key === params.module);
    if (!mod) throw notFound();
    if(operation(params.module)) await context.queryClient.ensureQueryData(opsQuery(params.module));
    else await context.queryClient.ensureQueryData(countQuery(mod.table));
    return { title: mod.title };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.title ?? "Module"} — ${APP.name}` },
      { name: "description", content: `${loaderData?.title ?? "Module"} in ${APP.name}.` },
      { property: "og:title", content: `${loaderData?.title ?? "Module"} — ${APP.name}` },
      { property: "og:description", content: `${loaderData?.title ?? "Module"} in ${APP.name}.` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ModulePage,
  errorComponent: () => <p className="text-destructive">This module didn't load. Please refresh.</p>,
  notFoundComponent: () => <EmptyState art="crane" title="Module not found">That module doesn't exist.</EmptyState>,
});

function ModulePage() {
  const { module } = Route.useParams();
  const links=Route.useSearch();
  if(operation(module)) return <OperationsPage key={module} module={module} initialLinks={links}/>;
  if(module==='b2b')return <Link to="/b2b" className="underline">Open verified buyer portal</Link>;
  if(module==='partner')return <Link to="/partner" className="underline">Open partner document portal</Link>;
  return <LegacyModule module={module}/>;
}
function LegacyModule({module}:{module:string}){
  const mod = MODULES.find((m) => m.key === module);
  const { data: count } = useSuspenseQuery(countQuery(mod?.table));
  if(!mod)return null;
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-secondary text-primary"><mod.icon /></span>
        <div>
          <h1 className="text-3xl font-semibold">{mod.title}</h1>
          <p className="text-sm text-muted-foreground">{mod.blurb}</p>
        </div>
      </div>
      <EmptyState art={mod.art} title="This screen is next on the build list">
        {count !== null ? <p><strong className="text-oak">{count}</strong> demo records are ready in the database for this module.</p> : null}
        <p className="mt-2">The full working screen — create, edit, move and convert — arrives in the next step.</p>
      </EmptyState>
    </div>
  );
}
