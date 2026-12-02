import { createFileRoute } from "@tanstack/react-router";
import { Reveal } from "@/components/brand/reveal";
import { Crane, CargoShip } from "@/components/brand/illustrations";
import { APP } from "@/config/app";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/site/about")({ head: () => pageHead("About us", `The Chile–Hamburg trade team behind ${APP.name}.`), component: About });

function About() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-16">
      <h1 className="font-display text-5xl font-semibold">About {APP.name}</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted-foreground">Placeholder: a short story of the business — when it started, who runs it, and what customers can expect.</p>
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <Reveal><div className="rounded-[2rem] bg-burgundy p-6 text-cream"><Crane className="h-40 w-full" aria-hidden /><h2 className="mt-4 text-2xl font-semibold">Our Hamburg hub</h2><p className="text-cream/75">Germany-based import coordination, broker clearance and direct B2B container delivery. Business address and team details are pending.</p></div></Reveal>
        <Reveal delay={120}><div className="rounded-[2rem] bg-burgundy p-6 text-cream"><CargoShip className="h-40 w-full" aria-hidden /><h2 className="mt-4 text-2xl font-semibold">Our routes</h2><p className="text-cream/75">Demo routes from Coronel and San Antonio, Chile, through Hamburg to German and EU customer sites.</p></div></Reveal>
      </div>
    </div>
  );
}
