import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import './matchCinematic.css';
import { DomainSeal } from './DomainSeal';

interface Props {
  variant: 'seal' | 'draft' | 'lottery' | 'clash';
  glyph: string;
  title: string;
  subtitle: string;
  players?: string[];
  onPhaseSwap: () => void;
  onComplete: () => void;
}

export function MatchCinematic({
  variant,
  glyph,
  title,
  subtitle,
  players,
  onPhaseSwap,
  onComplete,
}: Props) {
  const reduced = useReducedMotion();
  const callbacks = useRef({ onPhaseSwap, onComplete });
  const swapped = useRef(false);
  useEffect(() => {
    callbacks.current = { onPhaseSwap, onComplete };
  }, [onPhaseSwap, onComplete]);

  useEffect(() => {
    const swap = () => {
      if (swapped.current) return;
      swapped.current = true;
      callbacks.current.onPhaseSwap();
    };
    const clash = variant === 'clash';
    if (clash || reduced) swap();
    const midpoint = window.setTimeout(swap, 1150);
    const end = window.setTimeout(
      () => {
        swap();
        callbacks.current.onComplete();
      },
      reduced ? 650 : clash ? 3300 : 2600
    );
    return () => {
      clearTimeout(midpoint);
      clearTimeout(end);
    };
  }, [variant, reduced]);

  const art = variant === 'seal' ? 'summon' : variant === 'clash' ? 'faceoff' : 'sorcerer';
  return (
    <div className={`match-film film-${variant}`} role="status" aria-label={title}>
      <div
        className="film-art"
        aria-hidden="true"
        style={{ backgroundImage: `url(/cinematics/${art}.webp)` }}
      />
      <div className="film-ink" aria-hidden="true" />
      {variant === 'seal' || variant === 'lottery' ? (
        <DomainSeal lottery={variant === 'lottery'} />
      ) : (
        <div aria-hidden="true" className="film-shutters">
          <i />
          <i />
          <i />
        </div>
      )}
      <div className="film-glyph" aria-hidden="true">
        {glyph}
      </div>
      <div className="film-cut" aria-hidden="true" />
      <div className="film-caption">
        <p>{subtitle}</p>
        <h2>{title}</h2>
        {players?.length ? (
          <div className="film-roster">
            {players.map((name, i) => (
              <span key={i}>{name}</span>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
