import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/hooks/use-count-up";
import { DrawnWordmark } from "./wordmark";

const SESSION_KEY = "tt_intro_seen";
const INTRO_MS = 3200;
const HOLD_MS = 250;
const FADE_MS = 650;

type Phase = "checking" | "playing" | "leaving" | "done";

export function IntroLoader() {
  const [phase, setPhase] = useState<Phase>("checking");
  const [progress, setProgress] = useState(0);
  const skipButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(SESSION_KEY) === "1";
    } catch {
      // The intro also works when browser storage is unavailable.
    }

    if (seen || prefersReducedMotion()) {
      setPhase("done");
      return;
    }
    setPhase("playing");
  }, []);

  useEffect(() => {
    if (phase !== "playing") return;

    skipButton.current?.focus({ preventScroll: true });
    const start = performance.now();
    let frame = 0;
    let hold: ReturnType<typeof setTimeout> | undefined;

    function tick(now: number) {
      const elapsed = Math.min(1, (now - start) / INTRO_MS);
      setProgress(Math.floor(100 * elapsed));
      if (elapsed < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        hold = setTimeout(() => setPhase("leaving"), HOLD_MS);
      }
    }

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setPhase("leaving");
      if (event.key === "Tab") {
        event.preventDefault();
        skipButton.current?.focus();
      }
    }

    frame = requestAnimationFrame(tick);
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(hold);
      window.removeEventListener("keydown", onKey);
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== "leaving") return;
    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // Continue into the app even if storage is blocked.
    }
    const timer = setTimeout(() => setPhase("done"), FADE_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  if (phase === "done") return null;
  if (phase === "checking") {
    return <div aria-hidden className="fixed inset-0 z-[100] bg-background" />;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Loading intro"
      className="fixed inset-0 z-[100] flex flex-col justify-between overflow-hidden bg-burgundy-deep p-6 text-cream sm:p-12"
      style={{
        opacity: phase === "leaving" ? 0 : 1,
        transition: `opacity ${FADE_MS}ms ease`,
      }}
    >
      <button
        ref={skipButton}
        type="button"
        onClick={() => setPhase("leaving")}
        className="self-end rounded-full border border-cream/40 px-5 py-2 text-sm hover:bg-cream/10 focus-visible:outline-2"
      >
        Skip intro
      </button>

      <DrawnWordmark className="mx-auto w-[min(80vw,720px)]" />

      <div>
        <div className="mb-4 flex items-end justify-between">
          <span className="text-sm tracking-widest">Loading</span>
          <span
            aria-hidden="true"
            className="font-display text-6xl leading-none tabular-nums sm:text-8xl"
          >
            {progress}<span className="text-oak">%</span>
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="Intro progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          className="h-px bg-cream/25"
        >
          <div
            className="h-full origin-left bg-oak"
            style={{ transform: `scaleX(${progress / 100})` }}
          />
        </div>
      </div>
    </div>
  );
}
