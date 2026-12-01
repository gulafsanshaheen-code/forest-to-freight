import { useEffect, useState } from "react";
import { TimberPile } from "./illustrations";
import { prefersReducedMotion } from "@/hooks/use-count-up";

const KEY = "tt_intro_seen";
const LOAD_MS = 1800;
const EXIT_STAGGER_MS = 90;
const HOLD_MS = 250;
const EXIT_MS = 1070;

// Resting outline of the wave panels (viewBox 0 0 3000 1000).
const WAVE =
  "M3000,1000c0,0-2998.81,0-3000,0c-1.2,0,501-36,501-503C501,41.27-0.79,0,0,0c0.53,0,3000,0,3000,0V1000z";

// Bottom to top, matching the stacking of the reference loader.
const LAYERS = [
  { fill: "#FFFFFF" },
  { fill: "#FFA125" },
  { fill: "#3B1A14" },
] as const;

const TEXT = "#EDE8E6";
const ACCENT = "#FFA125";

type Phase = "check" | "loading" | "exit" | "done";

export function IntroLoader() {
  const [phase, setPhase] = useState<Phase>("check");
  const [pct, setPct] = useState(0);

  useEffect(() => {
    let seen = false;
    try { seen = sessionStorage.getItem(KEY) === "1"; } catch { /* ignore */ }
    if (seen || prefersReducedMotion()) {
      try { sessionStorage.setItem(KEY, "1"); } catch { /* ignore */ }
      setPhase("done");
      return;
    }
    setPhase("loading");
  }, []);

  // Count 0 to 100 on an ease-in-out curve. Stay short of 100 until the page has loaded.
  useEffect(() => {
    if (phase !== "loading") return;
    let raf = 0;
    let hold: ReturnType<typeof setTimeout> | undefined;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / LOAD_MS);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const cap = document.readyState === "complete" ? 100 : 92;
      const value = Math.min(cap, Math.round(100 * eased));
      setPct(value);
      if (value >= 100) {
        hold = setTimeout(() => setPhase("exit"), HOLD_MS);
      } else {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      if (hold) clearTimeout(hold);
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== "exit") return;
    try { sessionStorage.setItem(KEY, "1"); } catch { /* ignore */ }
    const t = setTimeout(() => setPhase("done"), EXIT_MS + EXIT_STAGGER_MS * LAYERS.length);
    return () => clearTimeout(t);
  }, [phase]);

  if (phase === "done") return null;
  if (phase === "check") return <div className="fixed inset-0 z-[100] bg-[#3B1A14]" aria-hidden />;

  const exiting = phase === "exit";
  return (
    <div
      className="fixed inset-0 z-[100] overflow-hidden"
      style={{ color: TEXT }}
      role="status"
      aria-live="polite"
      aria-label="Loading"
    >
      {LAYERS.map((layer, i) => (
        <div
          key={layer.fill}
          className={`absolute left-0 top-0 h-dvh w-[300dvh] ${exiting ? "animate-loader-exit" : ""}`}
          style={{
            transform: exiting ? undefined : "translateX(-50.1dvh)",
            ["--loader-delay" as string]: `${i * EXIT_STAGGER_MS}ms`,
          }}
        >
          <svg viewBox="0 0 3000 1000" preserveAspectRatio="none" className="h-full w-full" aria-hidden>
            <path d={WAVE} fill={layer.fill} />
          </svg>
        </div>
      ))}

      <div className="absolute inset-0 flex items-center justify-center px-6">
        <TimberPile className="w-52" />
      </div>

      <div className="absolute bottom-6 left-6 right-6 flex items-end justify-between gap-6">
        <div className="h-px w-full max-w-md overflow-hidden rounded-full bg-[#EDE8E6]/20 md:w-64">
          <div className="h-full origin-left bg-[#FFA125]" style={{ transform: `scaleX(${pct / 100})` }} />
        </div>
        <div
          className="font-display leading-none tabular-nums"
          style={{ color: ACCENT, fontSize: "clamp(3rem, 5vw, 6rem)" }}
        >
          {pct}%
        </div>
      </div>
    </div>
  );
}
