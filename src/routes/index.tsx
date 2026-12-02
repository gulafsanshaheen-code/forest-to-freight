import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TrustSignals } from '@/components/site/trust-signals';
import { APP } from "@/config/app";
import { Reveal } from "@/components/brand/reveal";
import { CargoShip, Crane, ForestEdge, LogoMark, ShippingContainer, TimberPile } from "@/components/brand/illustrations";
import { openCookieSettings } from "@/components/cookie-banner";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: `${APP.name} — timber import & export, run in one place` },
      { name: "description", content: APP.description },
      { property: "og:title", content: `${APP.name} — timber import & export` },
      { property: "og:description", content: APP.description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const steps = [
  { Art: ForestEdge, title: "Source", text: "Source radiata pine and eucalyptus from Chilean producers with USD purchase agreements." },
  { Art: CargoShip, title: "Ship", text: "Follow containers from Coronel or San Antonio through the Port of Hamburg." },
  { Art: Crane, title: "Land", text: "Coordinate Hamburg customs clearance, documentary evidence and onward trucking." },
  { Art: ShippingContainer, title: "Deliver direct", text: "Submit verified B2B requests and deliver containers directly to German and EU businesses." },
];

function Home() {
  return (
    <div className="min-h-screen overflow-x-clip bg-background">
      <header className="absolute inset-x-0 top-0 z-20">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5" aria-label="Main">
          <Link to="/" className="flex items-center gap-2 text-cream">
            <LogoMark className="h-8 w-8 text-oak" />
            <span className="font-display text-xl font-semibold">{APP.name}</span>
          </Link>
          <div className="flex gap-2">
            <Button asChild variant="ghost" className="rounded-full text-cream hover:bg-cream/10 hover:text-cream"><Link to="/site">Public website</Link></Button>
            <Button asChild className="rounded-full bg-oak text-burgundy-deep hover:bg-oak/90">
              <Link to="/auth">Sign in</Link>
            </Button>
          </div>
        </nav>
      </header>

      <main id="main">
        <section className="trade-hero relative flex min-h-[480px] items-center text-cream md:min-h-[680px]">
          <div className="trade-hero-art" aria-hidden><CargoShip className="w-full" /></div>
          <div className="mx-auto w-full max-w-7xl px-6 pb-10 pt-24 md:px-12 md:pb-20 md:pt-32">
            <div className="max-w-3xl animate-page-in">
              <p className="mb-7 flex items-center gap-3 text-xs font-semibold uppercase tracking-widest text-oak"><span className="h-px w-10 bg-oak"/>Chile → Hamburg → Your business</p>
              <h1 className="font-display text-4xl font-semibold leading-[1.08] sm:text-6xl md:text-7xl">{APP.name}<br/><span className="italic text-oak">A direct connection.</span></h1>
              <p className="mt-7 max-w-lg text-base leading-relaxed text-cream/75 md:text-lg">Chilean timber. Hamburg expertise. Container programmes delivered directly to your business.</p>
              <div className="mt-9 flex flex-wrap gap-3"><Button asChild size="lg" className="h-12 rounded-md bg-oak text-burgundy-deep hover:bg-oak/90"><Link to="/b2b">Verified B2B access <ArrowRight/></Link></Button><Button asChild size="lg" variant="outline" className="h-12 rounded-md border-cream/25 bg-transparent text-cream hover:bg-cream/10 hover:text-cream"><Link to="/site/products">Explore the catalogue</Link></Button></div>
            </div>
            <div className="mt-8 flex flex-wrap md:mt-16 gap-x-10 gap-y-4 border-t border-cream/15 pt-6 text-xs text-cream/65"><span>01 / Chilean sourcing</span><span>02 / Hamburg import hub</span><span>03 / Direct customer delivery</span></div>
          </div>
        </section>

        <TrustSignals/>
        <section className="mx-auto max-w-7xl px-6 py-16">
          <Reveal>
            <h2 className="max-w-2xl font-display text-4xl font-semibold md:text-5xl">From Chilean producers to your customer address.</h2>
          </Reveal>
          <div className="mt-14 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            {steps.map(({ Art, title, text }, i) => (
              <Reveal key={title} delay={i * 120}>
                <article className="h-full border-t border-border py-6">
                  <div className="rounded-lg bg-burgundy px-5 py-4 text-cream"><Art className="h-28 w-full" /></div>
                  <h3 className="mt-4 text-2xl font-semibold">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="px-6 pb-24">
          <Reveal>
            <div className="mx-auto flex max-w-5xl flex-col items-center gap-6 border-y bg-secondary px-8 py-16 text-center text-burgundy-deep">
              <h2 className="font-display text-4xl font-semibold">Six roles, one demo.</h2>
              <p className="max-w-lg">Staff access covers sales, container operations, logistics, accounts and management. Buyer access is verified separately.</p>
              <Button asChild size="lg" className="rounded-full">
                <Link to="/auth">Open the demo</Link>
              </Button>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm text-muted-foreground">
          <p>© {new Date().getFullYear()} {APP.name}. Demo with dummy data.</p>
          <div className="flex gap-5">
            <Link to="/privacy" className="hover:text-foreground">Privacy policy</Link>
            <Link to="/cookies" className="hover:text-foreground">Cookie policy</Link>
            <button type="button" onClick={openCookieSettings} className="hover:text-foreground">Cookie settings</button>
          </div>
        </div>
      </footer>
    </div>
  );
}
