import React, { useMemo } from 'react';
import { mulberry32 } from './fx';

interface SpeedLinesProps {
  seed?: number;
  count?: number;
  color?: string;
  accent?: string;
  className?: string;
  /** Center of the burst in 0..1000 x 0..600 viewBox coordinates. */
  center?: [number, number];
  /** Inner clear radius (0..~300). */
  inner?: number;
}

/**
 * Hand-drawn manga speed-line burst as a single SVG. Pooled / cheap: one node,
 * no filters, no blur, hidden automatically in low-quality mode.
 */
export function SpeedLines({
  seed = 7,
  count = 54,
  color = '#f5f1ea',
  accent = '#ef3340',
  className = '',
  center = [500, 300],
  inner = 235,
}: SpeedLinesProps) {
  const wedges = useMemo(() => {
    const rand = mulberry32(seed);
    const out: Array<{ points: string; color: string; opacity: number }> = [];
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.11;
      const halfWidth = 0.004 + rand() * 0.017;
      const r0 = inner + rand() * 150;
      const r1 = 1050 + rand() * 260;
      const point = (r: number, a: number) =>
        `${(center[0] + Math.cos(a) * r).toFixed(1)},${(center[1] + Math.sin(a) * r).toFixed(1)}`;
      const wedge = [
        point(r0, angle - halfWidth * 0.25),
        point(r1, angle - halfWidth),
        point(r1, angle + halfWidth),
        point(r0, angle + halfWidth * 0.25),
      ].join(' ');
      out.push({
        points: wedge,
        color: rand() < 0.16 ? accent : color,
        opacity: 0.55 + rand() * 0.4,
      });
    }
    // A few short inner dashes for the sketchy manga feel.
    for (let i = 0; i < Math.round(count * 0.22); i++) {
      const angle = rand() * Math.PI * 2;
      const r0 = inner * 0.86 + rand() * 60;
      const r1 = r0 + 40 + rand() * 90;
      const w = 0.007 + rand() * 0.007;
      const point = (r: number, a: number) =>
        `${(center[0] + Math.cos(a) * r).toFixed(1)},${(center[1] + Math.sin(a) * r).toFixed(1)}`;
      out.push({
        points: [
          point(r0, angle - w * 0.2),
          point(r1, angle - w),
          point(r1, angle + w),
          point(r0, angle + w * 0.2),
        ].join(' '),
        color: rand() < 0.35 ? accent : color,
        opacity: 0.45 + rand() * 0.35,
      });
    }
    return out;
  }, [seed, count, color, accent, center, inner]);

  return (
    <svg
      className={`cs-speedlines ${className}`}
      viewBox="0 0 1000 600"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {wedges.map((w, i) => (
        <polygon key={i} points={w.points} fill={w.color} opacity={w.opacity} />
      ))}
    </svg>
  );
}
