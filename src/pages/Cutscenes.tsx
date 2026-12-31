import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Film, Lock, Play, Sparkles } from 'lucide-react';
import { CUTSCENES } from '../cutscenes/registry';
import { isWebGLAvailable, prefersReducedMotion } from '../cutscenes/utils';
import type { CutsceneDefinition } from '../cutscenes/types';

function CutsceneHost({
  definition,
  hits,
  onClose,
}: {
  definition: CutsceneDefinition;
  hits?: number;
  onClose: () => void;
}) {
  const Component = useMemo(() => {
    if (!definition.load) return null;
    return lazy(definition.load);
  }, [definition]);

  if (!Component) return null;
  return (
    <Suspense
      fallback={
        <div className="fixed inset-0 z-[20000] bg-black flex flex-col items-center justify-center gap-4">
          <div className="w-10 h-10 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
          <p className="font-mono text-[10px] uppercase tracking-[0.4em] text-zinc-500">
            Loading {definition.title}...
          </p>
        </div>
      }
    >
      <Component hits={hits} onClose={onClose} />
    </Suspense>
  );
}

export default function CutscenesPage() {
  const navigate = useNavigate();
  const [hits, setHits] = useState(3);
  const [active, setActive] = useState<{ id: string; hits: number; nonce: number } | null>(null);
  const [webgl, setWebgl] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setWebgl(isWebGLAvailable());
    setReducedMotion(prefersReducedMotion());
  }, []);

  const activeDefinition = active ? CUTSCENES.find((c) => c.id === active.id) : undefined;

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans relative overflow-hidden">
      <title>Cutscene Archive | JJK Stat Clash</title>
      <meta
        name="description"
        content="Preview the code-made 3D anime cutscenes of JJK Stat Clash, starting with the Black Flash cutscene."
      />

      {/* Atmosphere */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(220,38,38,0.14),transparent_45%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_75%,rgba(234,179,8,0.07),transparent_45%)]" />
        <div className="absolute inset-0 bg-pattern opacity-40" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 md:px-8 py-14 md:py-20">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.3em] text-zinc-500 hover:text-white transition-colors mb-10"
        >
          <ArrowLeft size={14} /> Return to Hub
        </button>

        <header className="mb-10 md:mb-14">
          <div className="flex items-center gap-3 mb-4">
            <span className="h-px w-10 bg-red-600" />
            <span className="font-mono text-[10px] uppercase tracking-[0.42em] text-red-500 font-bold">
              演出資料 // CUTSCENE ARCHIVE
            </span>
          </div>
          <h1 className="font-display font-black uppercase tracking-[-0.04em] leading-[0.9] text-4xl md:text-6xl text-white">
            Anime{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-b from-red-500 to-red-800">
              Cutscenes
            </span>
          </h1>
          <p className="mt-5 max-w-2xl text-sm md:text-[15px] leading-relaxed text-zinc-400">
            Code-made, cel-shaded 3D anime cutscenes. Characters are built from geometry inside
            Three.js, with ink outlines, manga impact frames, speed lines and film-style camera
            work. No external models or asset downloads.
          </p>
          {(webgl === false || reducedMotion) && (
            <div className="mt-5 inline-flex flex-wrap items-center gap-x-4 gap-y-1 bg-zinc-900/70 border border-zinc-800 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-400">
              {webgl === false && (
                <span className="text-red-400">
                  WebGL is not available · 3D cutscenes cannot start
                </span>
              )}
              {reducedMotion && (
                <span>
                  Reduced motion is on · in-game triggers stay skipped; preview only plays when you
                  press Play
                </span>
              )}
            </div>
          )}
        </header>

        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {CUTSCENES.map((cutscene) => {
            const ready = cutscene.status === 'ready' && !!cutscene.load;
            return (
              <article
                key={cutscene.id}
                className={`relative overflow-hidden rounded-2xl border p-6 md:p-7 backdrop-blur-sm transition-colors ${
                  ready
                    ? 'lg:col-span-2 bg-zinc-950/80 border-red-900/50 hover:border-red-500/60 shadow-[0_0_50px_rgba(220,38,38,0.08)]'
                    : 'bg-zinc-950/50 border-zinc-800/80'
                }`}
              >
                {ready && (
                  <div className="pointer-events-none absolute -top-24 -right-16 w-72 h-72 bg-red-600/10 blur-[80px] rounded-full" />
                )}
                <div className="relative z-10 flex flex-col md:flex-row md:items-start gap-5">
                  <div
                    className={`shrink-0 w-20 h-20 md:w-24 md:h-24 rounded-xl border flex flex-col items-center justify-center ${
                      ready
                        ? 'bg-red-950/30 border-red-700/50 shadow-[0_0_28px_rgba(220,38,38,0.18)]'
                        : 'bg-zinc-900/60 border-zinc-800'
                    }`}
                  >
                    <span
                      className={`font-display font-black leading-none ${
                        ready
                          ? 'text-2xl md:text-3xl text-red-400'
                          : 'text-xl md:text-2xl text-zinc-600'
                      }`}
                    >
                      {cutscene.kanji}
                    </span>
                    <span className="mt-1.5 font-mono text-[7px] uppercase tracking-[0.22em] text-zinc-500">
                      {ready ? '3D CUTSCENE' : 'PLANNED'}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <h2 className="font-display font-black uppercase tracking-wide text-xl md:text-2xl text-white">
                        {cutscene.title}
                      </h2>
                      <span
                        className={`font-mono text-[8px] font-bold uppercase tracking-[0.2em] px-2 py-1 rounded-sm border ${
                          ready
                            ? 'text-emerald-300 border-emerald-700/50 bg-emerald-950/40'
                            : 'text-zinc-500 border-zinc-700/60 bg-zinc-900/60'
                        }`}
                      >
                        {ready ? 'READY' : 'TODO'}
                      </span>
                    </div>
                    <div className="font-mono text-[9px] uppercase tracking-[0.24em] text-yellow-500/80 mb-3">
                      {cutscene.tagline}
                    </div>
                    <p className="text-sm leading-relaxed text-zinc-400">{cutscene.description}</p>
                    {cutscene.duration && (
                      <p className="mt-3 font-mono text-[9px] uppercase tracking-[0.2em] text-zinc-600">
                        {cutscene.duration}
                      </p>
                    )}

                    {ready && (
                      <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[9px] uppercase tracking-[0.24em] text-zinc-500 mr-1">
                            Black Flashes
                          </span>
                          {[1, 2, 3, 4, 5].map((n) => (
                            <button
                              key={n}
                              onClick={() => setHits(n)}
                              aria-pressed={hits === n}
                              className={`w-9 h-9 rounded-lg font-display font-black text-sm border transition-all ${
                                hits === n
                                  ? 'bg-red-600 border-red-400 text-white shadow-[0_0_18px_rgba(220,38,38,0.45)] scale-105'
                                  : 'bg-zinc-900/70 border-zinc-700 text-zinc-400 hover:border-red-500/60 hover:text-white'
                              }`}
                            >
                              {n}
                            </button>
                          ))}
                        </div>
                        <button
                          onClick={() => {
                            if (webgl === false) return;
                            setActive({ id: cutscene.id, hits, nonce: Date.now() });
                          }}
                          disabled={webgl === false}
                          title={
                            webgl === false
                              ? 'WebGL is not available on this device'
                              : 'Play the Black Flash cutscene'
                          }
                          className="sm:ml-auto inline-flex items-center justify-center gap-3 px-8 py-4 rounded-xl bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white font-display font-black text-sm uppercase tracking-[0.24em] transition-all shadow-[0_0_30px_rgba(220,38,38,0.35)] hover:scale-[1.02] active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:from-red-600 disabled:hover:to-red-700"
                        >
                          <Play size={16} fill="currentColor" /> Play Cutscene
                        </button>
                      </div>
                    )}
                  </div>

                  {ready ? (
                    <Film className="hidden md:block text-red-500/40 shrink-0" size={34} />
                  ) : (
                    <Lock className="hidden md:block text-zinc-700 shrink-0" size={26} />
                  )}
                </div>
              </article>
            );
          })}
        </section>

        <footer className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-[9px] uppercase tracking-[0.24em] text-zinc-600">
          <span className="inline-flex items-center gap-2">
            <Sparkles size={11} className="text-yellow-500/70" /> Registry ready for new modules
          </span>
          <span>Skip in-game with Click · Space · Esc</span>
          <span>Runs at capped pixel ratio and stops rendering when idle</span>
        </footer>
      </div>

      {active && activeDefinition && (
        <CutsceneHost
          key={`${active.id}-${active.hits}-${active.nonce}`}
          definition={activeDefinition}
          hits={active.hits}
          onClose={() => setActive(null)}
        />
      )}
    </div>
  );
}
