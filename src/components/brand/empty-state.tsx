import type { ReactNode } from "react";
import { CargoShip, Crane, ForestEdge, ShippingContainer, TimberPile } from "./illustrations";

const ART = { pile: TimberPile, container: ShippingContainer, ship: CargoShip, crane: Crane, forest: ForestEdge };

export function EmptyState({ art, title, children }: { art: keyof typeof ART; title: string; children?: ReactNode }) {
  const Art = ART[art];
  return (
    <div className="relative overflow-hidden rounded-[2rem] bg-burgundy p-8 text-cream md:p-12">
      <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-oak/15" aria-hidden />
      <div className="relative grid items-center gap-8 md:grid-cols-[1fr_minmax(0,320px)]">
        <div>
          <h2 className="font-display text-3xl font-semibold md:text-4xl">{title}</h2>
          <div className="mt-3 max-w-lg text-cream/80">{children}</div>
        </div>
        <Art className="mx-auto h-44 w-full max-w-xs" />
      </div>
    </div>
  );
}
