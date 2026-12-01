// Original line illustrations: cream and oak strokes, drawn to sit on burgundy.
import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { title?: string };
const base = { fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const cream = "var(--cream)";
const oak = "var(--oak)";

function Svg({ title, children, ...props }: P & { children: React.ReactNode }) {
  return (
    <svg role={title ? "img" : undefined} aria-hidden={title ? undefined : true} {...props}>
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  );
}

export function TimberPile(props: P) {
  const rows = [0, 1, 2, 3];
  return (
    <Svg viewBox="0 0 240 160" {...base} {...props}>
      <path d="M10 148 H230" stroke={cream} strokeWidth="2" />
      {rows.map((r) => (
        <g key={r} className="plank" style={{ animationDelay: `${0.15 + (3 - r) * 0.18}s` }}>
          <rect x={30 + r * 6} y={118 - r * 24} width={180 - r * 12} height="20" rx="3" stroke={cream} strokeWidth="2" />
          {Array.from({ length: 6 - r }).map((_, i) => (
            <circle key={i} cx={42 + r * 6 + i * 30} cy={128 - r * 24} r="5" stroke={oak} strokeWidth="1.6" />
          ))}
        </g>
      ))}
      <path d="M44 148 v-6 M196 148 v-6" stroke={oak} strokeWidth="2" />
    </Svg>
  );
}

export function ShippingContainer(props: P) {
  return (
    <Svg viewBox="0 0 240 140" {...base} {...props}>
      <rect x="20" y="30" width="200" height="90" rx="4" stroke={cream} strokeWidth="2" />
      {Array.from({ length: 11 }).map((_, i) => (
        <path key={i} d={`M${38 + i * 16} 40 V110`} stroke={cream} strokeWidth="1.4" opacity="0.8" />
      ))}
      <path d="M20 30 l8 -8 h200 l-8 8 M220 30 l8 -8 v90 l-8 8" stroke={oak} strokeWidth="2" />
      <path d="M190 55 v40 M200 55 v40" stroke={oak} strokeWidth="2.4" />
      <path d="M10 128 H234" stroke={cream} strokeWidth="2" />
    </Svg>
  );
}

export function CargoShip({ animate = true, ...props }: P & { animate?: boolean }) {
  return (
    <Svg viewBox="0 0 320 180" {...base} {...props}>
      <g className={animate ? "animate-drift" : undefined}>
        <path d="M30 110 H290 L268 146 H58 Z" stroke={cream} strokeWidth="2.2" />
        <path d="M60 128 H260" stroke={oak} strokeWidth="1.6" />
        <rect x="222" y="66" width="40" height="44" rx="2" stroke={cream} strokeWidth="2" />
        <path d="M230 78 h8 M246 78 h8 M230 90 h8 M246 90 h8" stroke={oak} strokeWidth="2" />
        <path d="M242 66 V48 h10 v18" stroke={cream} strokeWidth="2" />
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <rect x={56 + i * 32} y="88" width="30" height="22" stroke={i % 2 ? oak : cream} strokeWidth="1.8" />
            {i < 4 ? <rect x={72 + i * 32} y="66" width="30" height="22" stroke={i % 2 ? cream : oak} strokeWidth="1.8" /> : null}
          </g>
        ))}
      </g>
      <g className={animate ? "animate-wave" : undefined}>
        <path d="M0 156 q20 -8 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" stroke={cream} strokeWidth="1.8" opacity="0.7" />
        <path d="M-20 168 q20 -8 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" stroke={oak} strokeWidth="1.4" opacity="0.6" />
      </g>
    </Svg>
  );
}

export function Crane(props: P) {
  return (
    <Svg viewBox="0 0 220 220" {...base} {...props}>
      <path d="M40 210 V40 M70 210 V40 M40 40 H200 M40 60 H200" stroke={cream} strokeWidth="2.2" />
      {Array.from({ length: 8 }).map((_, i) => (
        <path key={i} d={`M40 ${200 - i * 20} L70 ${180 - i * 20}`} stroke={oak} strokeWidth="1.4" />
      ))}
      {Array.from({ length: 7 }).map((_, i) => (
        <path key={`t${i}`} d={`M${70 + i * 20} 40 L${90 + i * 20} 60`} stroke={oak} strokeWidth="1.4" />
      ))}
      <path d="M20 210 H90" stroke={cream} strokeWidth="2.4" />
      <g className="animate-hook">
        <path d="M170 60 V130" stroke={cream} strokeWidth="1.6" />
        <path d="M164 130 h12 v6 q0 10 -8 10" stroke={oak} strokeWidth="2" />
        <rect x="138" y="148" width="64" height="18" rx="2" stroke={cream} strokeWidth="1.8" />
      </g>
    </Svg>
  );
}

export function ForestEdge(props: P) {
  const trees = [
    { x: 20, h: 90 }, { x: 60, h: 120 }, { x: 100, h: 80 }, { x: 140, h: 130 },
    { x: 185, h: 100 }, { x: 225, h: 140 }, { x: 270, h: 95 }, { x: 305, h: 115 },
  ];
  return (
    <Svg viewBox="0 0 340 170" {...base} {...props}>
      {trees.map((t, i) => (
        <g key={i} className="animate-sway" style={{ animationDelay: `${i * 0.4}s` }}>
          <path d={`M${t.x} 160 V${160 - t.h * 0.2}`} stroke={oak} strokeWidth="2" />
          <path
            d={`M${t.x} ${160 - t.h} L${t.x - 16} ${160 - t.h * 0.55} H${t.x - 6} L${t.x - 20} ${160 - t.h * 0.2} H${t.x + 20} L${t.x + 6} ${160 - t.h * 0.55} H${t.x + 16} Z`}
            stroke={i % 3 === 0 ? oak : cream}
            strokeWidth="1.8"
          />
        </g>
      ))}
      <path d="M0 160 H340" stroke={cream} strokeWidth="2" />
    </Svg>
  );
}

/** Logo mark: three stacked plank ends inside a ring. */
export function LogoMark(props: P) {
  return (
    <Svg viewBox="0 0 40 40" {...base} {...props}>
      <circle cx="20" cy="20" r="18" stroke="currentColor" strokeWidth="2.4" />
      <rect x="10" y="22" width="20" height="6" rx="1.5" stroke="currentColor" strokeWidth="2" />
      <rect x="13" y="14" width="14" height="6" rx="1.5" stroke="currentColor" strokeWidth="2" />
      <path d="M20 8 v4" stroke="currentColor" strokeWidth="2" />
    </Svg>
  );
}
