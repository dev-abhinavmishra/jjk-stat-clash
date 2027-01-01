import React, { useSyncExternalStore } from 'react';
import { getLandingTransitionState, subscribeLandingTransition } from '../utils/landingTransition';

/**
 * App-level landing → game transition overlay (Home → /play).
 *
 * Slash mode: a red-edged black plate sweeps in from the right with cursed-energy
 * streaks, the game name and sigil stamp onto it, then the plate slashes off to
 * the left with a red trail, revealing the already painted game page.
 * Fade mode (reduced motion / low-end device): plain fast black fade.
 * Effects, timing and type only. Animates transform/opacity only.
 */
export function LandingTransition() {
  const { phase, mode, id } = useSyncExternalStore(
    subscribeLandingTransition,
    getLandingTransitionState,
    getLandingTransitionState
  );

  if (phase === 'idle') return null;

  const fade = mode === 'fade';
  const reveal = phase === 'reveal';

  return (
    <div
      key={id}
      className={`lt-root${fade ? ' lt-fade' : ' lt-slash'}${reveal ? ' is-reveal' : ''}`}
      data-lt-mode={mode}
      data-lt-phase={phase}
      aria-hidden="true"
    >
      {fade ? (
        <div className="lt-veil" />
      ) : (
        <>
          <div className="lt-sweep">
            <div className="lt-slab" />
            <div className="lt-lead" />
            <div className="lt-trail" />
          </div>

          <div className="lt-streaks">
            <span className="lt-streak red lt-s1" />
            <span className="lt-streak gold lt-s2" />
            <span className="lt-streak red lt-s3" />
            <span className="lt-streak red lt-s4" />
          </div>

          <div className="lt-mark">
            <div className="lt-kicker-row">
              <span className="lt-seal" />
              <span className="lt-kicker">
                Cursed Entry <b>//</b> Gate 01
              </span>
            </div>
            <div className="lt-title">
              <span className="lt-line lt-line-white">JJK STAT</span>
              <span className="lt-line lt-line-red">CLASH</span>
            </div>
            <div className="lt-rule">
              <span />
              <i />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
