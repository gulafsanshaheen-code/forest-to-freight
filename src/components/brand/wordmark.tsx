import { APP } from "@/config/app";

/** The wordmark drawn as outlined text that strokes in, then fills. */
export function DrawnWordmark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 600 120" className={className} role="img" aria-label={APP.name}>
      <text
        x="50%"
        y="80"
        textAnchor="middle"
        fontFamily="Fraunces, Georgia, serif"
        fontSize="92"
        fontWeight="600"
        letterSpacing="-2"
        fill="var(--cream)"
        fillOpacity="0"
        stroke="var(--cream)"
        strokeWidth="1.4"
        style={{
          strokeDasharray: 900,
          strokeDashoffset: 900,
          animation: "draw 1.8s cubic-bezier(.6,.1,.2,1) forwards, fill-in .6s ease 1.5s forwards",
        }}
      >
        {APP.name}
      </text>
      <path
        d="M150 104 H450"
        stroke="var(--oak)"
        strokeWidth="3"
        strokeLinecap="round"
        pathLength={1}
        className="draw-path"
        style={{ animationDelay: "1.2s" }}
      />
    </svg>
  );
}
