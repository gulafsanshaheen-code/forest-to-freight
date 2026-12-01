export const STAGES = ["lead", "qualified", "quote", "negotiation", "won", "lost"] as const;
export type Stage = (typeof STAGES)[number];
export const STAGE_LABEL: Record<Stage, string> = {
  lead: "Lead", qualified: "Qualified", quote: "Quote sent", negotiation: "Negotiation", won: "Won", lost: "Lost",
};

/** Won deals are certain, lost deals are zero; other stages keep the probability the user set. */
export function probabilityFor(stage: Stage, current: number) {
  if (stage === "won") return 100;
  if (stage === "lost") return 0;
  return current === 100 || current === 0 ? 50 : current;
}

type Card = { id: string; stage: Stage; position: number };

/** Moves a card to `stage` at `index`, renumbering positions in the affected columns. Returns every card whose stage or position changed. */
export function moveCard<T extends Card>(cards: T[], id: string, stage: Stage, index: number): T[] {
  const card = cards.find((c) => c.id === id);
  if (!card) return [];
  const target = cards.filter((c) => c.stage === stage && c.id !== id).sort((a, b) => a.position - b.position);
  target.splice(Math.max(0, Math.min(index, target.length)), 0, { ...card, stage });
  const changed: T[] = [];
  target.forEach((c, i) => {
    const orig = cards.find((o) => o.id === c.id)!;
    if (orig.stage !== stage || orig.position !== i) changed.push({ ...c, stage, position: i });
  });
  if (card.stage !== stage) {
    cards
      .filter((c) => c.stage === card.stage && c.id !== id)
      .sort((a, b) => a.position - b.position)
      .forEach((c, i) => { if (c.position !== i) changed.push({ ...c, position: i }); });
  }
  return changed;
}
