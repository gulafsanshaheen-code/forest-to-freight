import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TimberPile } from "@/components/brand/illustrations";
import { publicProductQuery } from "@/components/site/public-products";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/site/products/$id")({
  loader: async ({ context, params }) => {
    const p = await context.queryClient.ensureQueryData(publicProductQuery(params.id));
    if (!p) throw notFound();
    return { title: `${p.species} ${p.grade}`, desc: p.description ?? "" };
  },
  head: ({ loaderData }) => loaderData ? pageHead(loaderData.title, loaderData.desc || "Timber product detail.") : pageHead("Product", "Timber product detail.", { noindex: true }),
  component: ProductDetail,
  errorComponent: () => <p className="p-10 text-destructive">This product didn't load. Please refresh.</p>,
  notFoundComponent: () => <div className="p-10"><p>That product isn't in our catalogue.</p><Link to="/site/products" className="underline">All products</Link></div>,
});

function ProductDetail() {
  const { id } = Route.useParams();
  const { data: p } = useSuspenseQuery(publicProductQuery(id));
  if (!p) return null;
  const specs: [string, string][] = [["Grade", p.grade], ["Form", p.form], ["Dimensions", p.dimensions], ["Treatment", p.treatment], ["Origin", p.origin], ["Sold by", p.unit], ["Code", p.sku]];
  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <Link to="/site/products" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />All products</Link>
      <div className="mt-6 grid gap-10 md:grid-cols-2">
        <div className="rounded-[2rem] bg-burgundy p-8"><TimberPile className="w-full" aria-hidden /></div>
        <div>
          <h1 className="font-display text-5xl font-semibold">{p.species}</h1>
          <p className="mt-3 text-lg text-muted-foreground">{p.description}</p>
          <dl className="mt-8 divide-y rounded-3xl border bg-card">{specs.map(([k, v]) => <div key={k} className="flex justify-between gap-4 px-5 py-3 text-sm"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl>
          <Button asChild size="lg" className="mt-8 rounded-full"><Link to="/site/contact" search={{ species: p.species }}>Request a quote for {p.species}</Link></Button>
        </div>
      </div>
    </div>
  );
}
