import React, { useRef } from 'react';
import { motion } from 'motion/react';

/**
 * Victory-panel decoration for the Comparison screen. Kept separate from
 * TransitionFX so the transition helpers are not downloaded on ordinary play.
 * Loaded lazily only when the finished victory panel appears.
 */
function useStableRandom(count: number = 64): number[] {
  const ref = useRef<number[]>([]);
  if (ref.current.length === 0) {
    for (let i = 0; i < count; i++) ref.current.push(Math.random());
  }
  return ref.current;
}

function HaloRays({ color = 'rgba(234,179,8,0.12)' }: { color?: string }) {
  return (
    <motion.div
      className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[160%] aspect-square pointer-events-none"
      style={{
        background: `repeating-conic-gradient(${color} 0deg 8deg, transparent 8deg 24deg)`,
        maskImage: 'radial-gradient(circle, black 0%, transparent 65%)',
        WebkitMaskImage: 'radial-gradient(circle, black 0%, transparent 65%)',
      }}
      animate={{ rotate: 360 }}
      transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
    />
  );
}

function CursedEmbers({
  count = 18,
  color = 'rgba(239,68,68,0.9)',
  maxDelay = 1.2,
}: {
  count?: number;
  color?: string;
  maxDelay?: number;
}) {
  const rnd = useStableRandom(count * 6);
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {Array.from({ length: count }).map((_, i) => {
        const size = 2 + rnd[i * 6] * 4;
        const x = rnd[i * 6 + 1] * 100;
        const dur = 1.8 + rnd[i * 6 + 2] * 2.2;
        const delay = rnd[i * 6 + 3] * maxDelay;
        const drift = (rnd[i * 6 + 4] - 0.5) * 140;
        const repeatDelay = rnd[i * 6 + 5] * 1.4;
        return (
          <motion.span
            key={i}
            className="absolute rounded-full"
            style={{
              width: size,
              height: size,
              left: `${x}%`,
              bottom: '-2%',
              background: color,
              boxShadow: `0 0 ${size * 4}px ${color}`,
            }}
            initial={{ y: 0, x: 0, opacity: 0 }}
            animate={{ y: '-105vh', x: drift, opacity: [0, 1, 0.9, 0] }}
            transition={{
              duration: dur,
              delay,
              repeat: Infinity,
              repeatDelay,
              ease: 'easeIn',
            }}
          />
        );
      })}
    </div>
  );
}

function ShockRing({
  delay = 0,
  color = 'rgba(239,68,68,0.8)',
  maxScale = 8,
}: {
  delay?: number;
  color?: string;
  maxScale?: number;
}) {
  return (
    <>
      <motion.div
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 rounded-full border-2 pointer-events-none"
        style={{
          borderColor: color,
          boxShadow: `0 0 40px ${color}, inset 0 0 40px ${color}`,
        }}
        initial={{ scale: 0, opacity: 0.9 }}
        animate={{ scale: maxScale, opacity: 0 }}
        transition={{ duration: 0.7, delay, ease: 'easeOut' }}
      />
      <motion.div
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full border pointer-events-none"
        style={{ borderColor: color }}
        initial={{ scale: 0, opacity: 0.8 }}
        animate={{ scale: maxScale * 1.4, opacity: 0 }}
        transition={{ duration: 0.55, delay: delay + 0.08, ease: 'circOut' }}
      />
    </>
  );
}

export default function VictoryAmbient() {
  return (
    <>
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <HaloRays color="rgba(234,179,8,0.10)" />
        <CursedEmbers count={14} color="rgba(234,179,8,0.7)" maxDelay={1.6} />
      </div>
      <ShockRing delay={0.55} color="rgba(234,179,8,0.55)" maxScale={4} />
    </>
  );
}
