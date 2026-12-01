import { useEffect, useState } from "react";
import { DrawnWordmark } from "./wordmark";
import { TimberPile } from "./illustrations";
import { prefersReducedMotion } from "@/hooks/use-count-up";

const KEY = "tt_intro_seen";
type Phase = "check" | "logo" | "loading" | "exit" | "done";

export function IntroLoader() {
  const [phase, setPhase] = useState<Phase>("check");
  const [pct, setPct] = useState(0);

  useEffect(() => {
    let seen = false;
    try { seen = sessionStorage.getItem(KEY) === "1"; } catch { /* ignore */ }
    if (seen) return setPhase("done");
    if (prefersReducedMotion()) {
      try { sessionStorage.setItem(KEY, "1"); } catch { /* ignore */ }
      return setPhase("done");
    }
    setPhase("logo");
    const t = setTimeout(() => setPhase("loading"), 2300);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (phase !== "loading") return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 1800);
      setPct(Math.round(100 * (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)));
      if (t < 1) raf = requestAnimationFrame(tick);
      else setTimeout(() => setPhase("exit"), 250);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  useEffect(() => {
    if (phase !== "exit") return;
    try { sessionStorage.setItem(KEY, "1"); } catch { /* ignore */ }
    const t = setTimeout(() => setPhase("done"), 900);
    return () => clearTimeout(t);
  }, [phase]);

  useEffect(() => {
    if (phase === "done" || phase === "check") return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPhase("exit");
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase]);

  if (phase === "done") return null;
  if (phase === "check") return <div className="fixed inset-0 z-[100] bg-background" aria-hidden />;

  const exiting = phase === "exit";
  return (
    <div className="fixed inset-0 z-[100] overflow-hidden" role="status" aria-live="polite" aria-label="Loading">
      <div className="absolute inset-0 bg-burgundy-deep" style={{ transition: "opacity .35s ease .35s", opacity: exiting ? 0 : 1 }} />
      {/* Two rounded panels sweep away on exit */}
      <div
        className="absolute inset-y-0 -left-[10%] w-[125%] rounded-r-[50vh] bg-oak"
        style={exiting ? { animation: "sweep-out .85s cubic-bezier(.7,0,.2,1) .08s forwards" } : undefined}
      />
      <div
        className="absolute inset-y-0 -left-[10%] w-[122%] rounded-r-[50vh] bg-burgundy"
        style={{ transition: "opacity .4s", ...(exiting ? { animation: "sweep-out .8s cubic-bezier(.7,0,.2,1) forwards" } : {}) }}
      >
        <div className="flex h-full flex-col items-center justify-center gap-8 px-6 pl-[8%]">
          {phase === "logo" ? (
            <DrawnWordmark className="w-[min(80vw,560px)]" />
          ) : (
            <div className="flex flex-col items-center gap-6 animate-page-in">
              <TimberPile className="w-52" />
              <div className="font-display text-7xl tabular-nums text-cream md:text-8xl">
                {pct}
                <span className="text-oak">%</span>
              </div>
              <div className="h-1 w-64 overflow-hidden rounded-full bg-cream/20">
                <div className="h-full rounded-full bg-oak" style={{ width: `${pct}%` }} />
              </div>
            </div>
          )}
        </div>
      </div>
      {!exiting ? (
        <button
          type="button"
          onClick={() => setPhase("exit")}
          className="absolute bottom-6 right-6 rounded-full border border-cream/40 px-5 py-2 text-sm font-medium text-cream transition hover:bg-cream/10"
        >
          Skip intro
        </button>
      ) : null}
    </div>
  );
}
