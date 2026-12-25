import type { CSSProperties } from "react";

interface StampProps {
  children: string;
  /** A second line in Malayalam, as on most stamps in Kerala. */
  malayalam?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * A rubber stamp, set in whatever colour the text around it has. The worn
 * edges come from one SVG mask shared by the whole page (StampInk, below).
 */
export default function Stamp({ children, malayalam, className, style }: StampProps) {
  const width = 64 + children.length * 30;
  const height = malayalam ? 142 : 100;
  return (
    <svg className={className} style={style} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={children}>
      <g fill="currentColor" stroke="currentColor" mask="url(#worn)">
        <rect x="6" y="6" width={width - 12} height={height - 12} fill="none" strokeWidth="7" />
        <text x={width / 2} y="67" textAnchor="middle" stroke="none" fontFamily="var(--font-wide)" fontSize="46" letterSpacing="-1.6" textLength={width - 56}>
          {children}
        </text>
        {malayalam && (
          <text x={width / 2} y="114" textAnchor="middle" stroke="none" fontFamily="var(--font-malayalam)" fontWeight="600" fontSize="34">
            {malayalam}
          </text>
        )}
      </g>
    </svg>
  );
}

/** Defines the mask once. Rendered near the top of the body. */
export function StampInk() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden>
      <defs>
        <filter id="wear" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.11 0.14" numOctaves="3" seed="7" />
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 -5 0 0 3.9" />
        </filter>
        <mask id="worn" maskUnits="userSpaceOnUse" x="-50" y="-50" width="900" height="260">
          {/* White, so a browser that skips the filter shows a clean stamp instead of none. */}
          <rect x="-50" y="-50" width="900" height="260" fill="#fff" filter="url(#wear)" />
        </mask>
      </defs>
    </svg>
  );
}
