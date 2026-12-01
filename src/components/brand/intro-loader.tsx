import { useEffect, useState } from "react";
import { prefersReducedMotion } from "@/hooks/use-count-up";

const SESSION_KEY = "tt_intro_seen";
const RUN_END = 2430;
const WIPE_START = RUN_END + 400;
const INTRO_END = WIPE_START + 1300;

function rememberIntro() {
  try {
    sessionStorage.setItem(SESSION_KEY, "1");
  } catch {
    // Continue when browser storage is unavailable.
  }
}

export function IntroLoader() {
  const [visible, setVisible] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    try {
      if (sessionStorage.getItem(SESSION_KEY) === "1") return;
    } catch {
      // The intro can still play without session storage.
    }
    setVisible(true);
  }, []);

  useEffect(() => {
    if (!visible) return;

    const start = performance.now();
    let frame = 0;

    function finish() {
      rememberIntro();
      setVisible(false);
    }

    function tick(now: number) {
      const time = now - start;
      if (time >= INTRO_END) {
        finish();
        return;
      }
      setElapsed(time);
      frame = requestAnimationFrame(tick);
    }

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") finish();
    }

    frame = requestAnimationFrame(tick);
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKey);
    };
  }, [visible]);

  if (!visible) return null;

  const first = Math.min(1, elapsed / 1100);
  const last = Math.min(1, Math.max(0, (elapsed - 1430) / 1000));
  const percent = Math.round(55 * first + 45 * last);
  const runnerExit = Math.min(1, Math.max(0, (elapsed - RUN_END) / 400));

  return (
    <section className="tt-intro" aria-label="Loading" data-wipe={elapsed >= WIPE_START}>
      <style>{`
        .tt-intro {
          position: fixed;
          inset: 0;
          z-index: 100;
          overflow: hidden;
          --runner: 50vmin;
        }
        .tt-intro .curtain {
          position: absolute;
          inset-block: 0;
          left: -51vh;
          width: calc(100% + 102vh);
          border-radius: 50vh 0 0 50vh;
        }
        .tt-intro[data-wipe="true"] .curtain {
          animation: tt-slide-away 1070ms cubic-bezier(.37,0,.63,1) both;
        }
        @keyframes tt-slide-away {
          from { transform: translateX(0); }
          to { transform: translateX(calc(100vw + 102vh)); }
        }
        .tt-intro .track {
          position: absolute;
          width: 100%;
          height: .5vw;
          top: calc(50% + var(--runner) / 2);
        }
        .tt-intro .line {
          position: absolute;
          inset: 0;
          background: #ffa125;
        }
        .tt-intro video {
          position: absolute;
          right: calc(var(--runner) * -.2);
          bottom: 100%;
          height: var(--runner);
          width: calc(var(--runner) * 1.01626);
          max-width: none;
        }
        .tt-intro .counter {
          position: absolute;
          top: 100%;
          right: -.1em;
          color: #ffa125;
          font: 800 5vw/1 Poppins, Arial, sans-serif;
          letter-spacing: -.06em;
        }
        @media (orientation: portrait) {
          .tt-intro { --runner: 55vmin; }
          .tt-intro .track { height: 1.5vw; }
          .tt-intro .counter { font-size: 10vw; }
        }
      `}</style>

      {[
        { color: "#ffffff", delay: 230 },
        { color: "#ffa125", delay: 100 },
        { color: "#3b1a14", delay: 0 },
      ].map(({ color, delay }) => (
        <div
          key={color}
          aria-hidden="true"
          className="curtain"
          style={{ background: color, animationDelay: `${delay}ms` }}
        />
      ))}

      {elapsed < WIPE_START && (
        <div
          className="track"
          style={{ transform: `translateX(${-110 + 65 * first + 45 * last}%)` }}
        >
          {elapsed < RUN_END && <div className="line" />}
          <video
            aria-hidden="true"
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            style={{ transform: `translateX(${75 * runnerExit}%)` }}
          >
            <source
              src="https://ordix.org/video/running-loader.mov"
              type={'video/mp4; codecs="hvc1"'}
            />
            <source src="https://ordix.org/video/running-loader.webm" type="video/webm" />
          </video>
          <span className="counter">{percent}%</span>
        </div>
      )}

      <button
        type="button"
        className="sr-only focus:not-sr-only focus:absolute"
        onClick={() => {
          rememberIntro();
          setVisible(false);
        }}
      >
        Skip intro
      </button>
    </section>
  );
}
