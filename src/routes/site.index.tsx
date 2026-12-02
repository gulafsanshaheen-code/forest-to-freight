import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, Leaf, Ruler, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/brand/reveal";
import { CargoShip, Crane, ForestEdge, ShippingContainer, TimberPile } from "@/components/brand/illustrations";
import { publicProductsQuery } from "@/components/site/public-products";
import { TrustSignals } from '@/components/site/trust-signals';
import { APP } from "@/config/app";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/site/")({
  head: () => pageHead("Timber import and export", `${APP.name} imports Chilean timber through Hamburg for direct delivery to German and EU business customers.`),
  loader: ({ context }) => context.queryClient.ensureQueryData(publicProductsQuery),
  component: SiteHome,
  errorComponent: () => <p className="p-10 text-destructive">This page didn't load. Please refresh.</p>,
  notFoundComponent: () => <p className="p-10">Not found.</p>,
});

const STRENGTHS = [
  { icon: Leaf, title: "Mill-direct supply", text: "Container programmes from Chilean producers, with product specifications and supplier documentation." },
  { icon: Ruler, title: "Sized to your spec", text: "Sawn, planed, treated or sheet — graded and cut to the sizes your project needs." },
  { icon: Truck, title: "Delivered on time", text: "Hamburg import coordination and container delivery directly to German and EU customers." },
];
const STEPS = [
  { Art: ForestEdge, title: "Tell us what you need", text: "Species, grade, sizes, volume and where it's going." },
  { Art: TimberPile, title: "We source and quote", text: "A clear pro-forma with Incoterm, validity and payment terms." },
  { Art: CargoShip, title: "We ship", text: "Booked on a vessel, tracked from port to port." },
  { Art: Crane, title: "You receive", text: "Customs release in Hamburg, then neutral-branded delivery directly to your address." },
];

function SiteHome() {
  const { data: products } = useSuspenseQuery(publicProductsQuery);
  const species = Array.from(new Map(products.map((p) => [p.species, p])).values());
  return (
    <>
      <section className="trade-hero relative text-cream">
        <div className="trade-hero-art" aria-hidden><CargoShip className="w-full"/></div>
        <div className="mx-auto max-w-7xl px-6 py-20 md:px-12 md:py-16">
          <div className="max-w-3xl animate-page-in">
            <p className="text-xs font-semibold uppercase tracking-widest text-oak">Chile → Hamburg → Your business</p>
            <h1 className="mt-6 font-display text-5xl font-semibold leading-[1.08] md:text-7xl">Chilean timber.<br/><span className="italic text-oak">Closer to your business.</span></h1>
            <p className="mt-7 max-w-lg text-lg leading-relaxed text-cream/75">Radiata pine, eucalyptus and panels. Mill-direct container programmes through Hamburg, delivered to German and EU businesses.</p>
            <div className="mt-9 flex flex-wrap gap-3"><Button asChild size="lg" className="h-12 rounded-md bg-oak text-burgundy-deep hover:bg-oak/90"><Link to="/site/contact">Request a quote <ArrowRight/></Link></Button><Button asChild size="lg" variant="outline" className="h-12 rounded-md border-cream/25 bg-transparent text-cream hover:bg-cream/10 hover:text-cream"><Link to="/site/products">Explore species</Link></Button></div>
          </div>
        </div>
      </section>

      <TrustSignals/>
      <section className="mx-auto max-w-7xl px-6 py-16" aria-labelledby="str-h">
        <Reveal><h2 id="str-h" className="max-w-2xl font-display text-4xl font-semibold md:text-5xl">One container. A clear trade route.</h2></Reveal>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {STRENGTHS.map(({ icon: I, title, text }, i) => (
            <Reveal key={title} delay={i * 120}><article className="h-full border-t pt-6"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-primary"><I /></span><h3 className="mt-5 text-2xl font-semibold">{title}</h3><p className="mt-2 text-muted-foreground">{text}</p></article></Reveal>
          ))}
        </div>
      </section>

      <section className="bg-muted/40 py-16" aria-labelledby="sp-h">
        <div className="mx-auto max-w-7xl px-6">
          <Reveal><div className="flex flex-wrap items-end justify-between gap-4"><h2 id="sp-h" className="font-display text-4xl font-semibold md:text-5xl">Species we supply</h2><Link to="/site/products" className="text-sm font-semibold underline">Full catalogue</Link></div></Reveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {species.slice(0, 8).map((p, i) => (
              <Reveal key={p.id} delay={(i % 4) * 90}>
                <Link to="/site/products/$id" params={{ id: p.id }} className="group block h-full rounded-lg bg-burgundy p-6 text-cream transition-transform hover:-translate-y-1 focus-visible:-translate-y-1">
                  <TimberPile className="h-24 w-full" aria-hidden />
                  <h3 className="mt-4 text-xl font-semibold">{p.species}</h3>
                  <p className="text-sm text-cream/70">{p.form} · from {p.origin}</p>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-16" aria-labelledby="how-h">
        <Reveal><h2 id="how-h" className="font-display text-4xl font-semibold md:text-5xl">How we work</h2></Reveal>
        <ol className="mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {STEPS.map(({ Art, title, text }, i) => (
            <Reveal key={title} delay={i * 120}><li className="h-full border-t pt-6"><div className="rounded-2xl bg-burgundy p-3"><Art className="h-28 w-full" aria-hidden /></div><p className="mt-4 text-sm font-semibold text-oak-deep">Step {i + 1}</p><h3 className="text-xl font-semibold">{title}</h3><p className="mt-1 text-sm text-muted-foreground">{text}</p></li></Reveal>
          ))}
        </ol>
      </section>

      <section className="border-y bg-card py-12" aria-labelledby="cert-h">
        <div className="mx-auto max-w-7xl px-6">
          <h2 id="cert-h" className="text-center text-sm font-semibold uppercase tracking-widest text-muted-foreground">Certifications</h2>
          <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[1, 2, 3, 4].map((n) => <li key={n} className="flex h-20 items-center justify-center rounded-2xl border border-dashed text-center text-xs text-muted-foreground">Placeholder {n} — add scheme logos only once certificates are held</li>)}
          </ul>
        </div>
      </section>

      <section className="px-6 py-16">
        <Reveal>
          <div className="mx-auto flex max-w-5xl flex-col items-center gap-6 border-y bg-secondary px-8 py-16 text-center text-burgundy-deep">
            <h2 className="font-display text-4xl font-semibold">Plan your next container programme</h2>
            <p className="max-w-lg">Register your business to access pricing and availability after VAT-ID verification and two-factor setup.</p>
            <Button asChild size="lg" className="rounded-full"><Link to="/b2b">Verified B2B access</Link></Button>
          </div>
        </Reveal>
      </section>
    </>
  );
}
