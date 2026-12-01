import { createFileRoute } from "@tanstack/react-router";
import { Reveal } from "@/components/brand/reveal";
import { ForestEdge } from "@/components/brand/illustrations";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/site/sourcing")({ head: () => pageHead("Sourcing", "How we choose the mills and forests we buy from."), component: Sourcing });

function Sourcing() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-16">
      <h1 className="font-display text-5xl font-semibold">Sourcing</h1>
      <div className="mt-8 rounded-[2rem] bg-burgundy p-8"><ForestEdge className="mx-auto h-56 w-full max-w-xl" aria-hidden /></div>
      {["Where our timber comes from", "How we choose suppliers", "Information we keep on each delivery"].map((h, i) => (
        <Reveal key={h} delay={i * 100}><section className="mt-10"><h2 className="text-2xl font-semibold">{h}</h2><p className="mt-2 text-muted-foreground">Placeholder text. Replace with your own description, written with your advisers. Don't state certifications or compliance here unless you hold the evidence.</p></section></Reveal>
      ))}
    </div>
  );
}
