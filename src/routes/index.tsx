import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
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
  { Art: ForestEdge, title: "Source", text: "Track mills across Latvia, Sweden, Finland and Lithuania, with grades, prices and purchase orders." },
  { Art: CargoShip, title: "Ship", text: "Follow every vessel and container from Riga or Sundsvall to Tilbury, Hull and beyond." },
  { Art: Crane, title: "Land", text: "Book in at the yard, put lots in bays and know your cubic metres to the decimal." },
  { Art: ShippingContainer, title: "Sell & export", text: "Quote, convert to orders and dispatch to UK merchants, Ireland and Europe." },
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
        <section className="relative min-h-[92vh]">
          <div className="absolute inset-y-0 -left-[30%] w-[135%] rounded-r-[60vh] bg-oak" aria-hidden />
          <div className="absolute inset-y-0 -left-[30%] w-[130%] rounded-r-[60vh] bg-burgundy" aria-hidden />
          <div className="relative mx-auto grid min-h-[92vh] max-w-7xl items-center gap-10 px-6 pb-16 pt-28 md:grid-cols-2">
            <div className="text-cream animate-page-in">
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-oak">Import · Export · Yard</p>
              <h1 className="mt-4 font-display text-5xl font-semibold leading-[1.02] md:text-7xl">
                From forest edge <br />to <span className="italic text-oak">UK yard.</span>
              </h1>
              <p className="mt-6 max-w-md text-lg text-cream/80">{APP.tagline} Pipeline, shipments, stock and accounts in one calm place.</p>
              <Button asChild size="lg" className="mt-8 rounded-full bg-cream text-burgundy hover:bg-cream/90">
                <Link to="/auth">Try the demo <ArrowRight /></Link>
              </Button>
            </div>
            <div className="relative">
              <CargoShip className="w-full" />
              <TimberPile className="absolute -bottom-6 left-0 w-40 md:w-52" />
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-6 py-24">
          <Reveal>
            <h2 className="max-w-2xl font-display text-4xl font-semibold md:text-5xl">One ledger for every plank and every port.</h2>
          </Reveal>
          <div className="mt-14 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            {steps.map(({ Art, title, text }, i) => (
              <Reveal key={title} delay={i * 120}>
                <article className="h-full rounded-[2rem] bg-burgundy p-6 text-cream">
                  <Art className="h-36 w-full" />
                  <h3 className="mt-4 text-2xl font-semibold">{title}</h3>
                  <p className="mt-2 text-sm text-cream/75">{text}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="px-6 pb-24">
          <Reveal>
            <div className="mx-auto flex max-w-5xl flex-col items-center gap-6 rounded-[3rem] bg-oak px-8 py-16 text-center text-burgundy-deep">
              <h2 className="font-display text-4xl font-semibold">Six roles, one demo.</h2>
              <p className="max-w-lg">Sign in as admin, sales, logistics, yard, accounts or management and see the app through their eyes.</p>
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
