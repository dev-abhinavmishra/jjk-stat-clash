import React, { lazy, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Film, Play, Sparkles } from 'lucide-react';
import { CUTSCENES } from '../cutscenes/registry';
import { isWebGLAvailable, prefersReducedMotion } from '../cutscenes/utils';
import { CutsceneLoaderGate } from '../cutscenes/CutsceneLoaderGate';
import { primeCutsceneAudio } from '../cutscenes/core/audio';
import { CutsceneAudioControl } from '../components/CutsceneAudioControl';
import type { CutsceneDefinition, CutscenePickerOption, CutsceneProps } from '../cutscenes/types';

// Cache lazy components at module scope: a lazy() created while the subtree is
// suspended would be recreated on every retry and could suspend forever.
const lazyCutsceneCache = new Map<
  string,
  React.LazyExoticComponent<React.ComponentType<CutsceneProps>>
>();

function getLazyCutscene(
  definition: CutsceneDefinition
): React.LazyExoticComponent<React.ComponentType<CutsceneProps>> | null {
  if (!definition.load) return null;
  let Component = lazyCutsceneCache.get(definition.id);
  if (!Component) {
    Component = lazy(definition.load);
    lazyCutsceneCache.set(definition.id, Component);
  }
  return Component;
}

function CutsceneHost({
  definition,
  props,
  onClose,
}: {
  definition: CutsceneDefinition;
  props: Partial<Omit<CutsceneProps, 'onClose'>>;
  onClose: () => void;
}) {
  const Component = getLazyCutscene(definition);
  if (!Component) return null;
  return <Component {...props} onClose={onClose} />;
}

export default function CutscenesPage() {
  const navigate = useNavigate();
  const [webgl, setWebgl] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [selected, setSelected] = useState<Record<string, string>>(() =>
    Object.fromEntries(CUTSCENES.map((c) => [c.id, c.options?.[0]?.id ?? 'default']))
  );
  const [active, setActive] = useState<{ id: string; optionId: string; nonce: number } | null>(
    null
  );

  useEffect(() => {
    setWebgl(isWebGLAvailable());
    setReducedMotion(prefersReducedMotion());
  }, []);

  const activeDefinition = active ? CUTSCENES.find((c) => c.id === active.id) : undefined;
  const activeOption: CutscenePickerOption | undefined = activeDefinition?.options?.find(
    (o) => o.id === active?.optionId
  );

  const pick = (id: string, optionId: string) => {
    if (webgl === false) return;
    // The click is a user gesture: unlock audio here so beat cues can play later.
    primeCutsceneAudio();
    setActive({ id, optionId, nonce: Date.now() });
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans relative overflow-hidden">
      <title>Cutscene Archive | JJK Stat Clash</title>
      <meta
        name="description"
        content="Preview every 3D anime cutscene of JJK Stat Clash: Black Flash, clash face-off, phase transitions, domain expansion, winner reveal and site intro."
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
            Six cel-shaded 3D anime cutscenes. Real GLB sorcerers (Yuji, Todo, Hanami) with 51
            shared motion clips perform in stages built with Three.js, joined by wobbling ink
            outlines, inverted impact frames, manga speed lines, smear arcs and film-style camera
            work. Models are bundled locally under /cutscene-assets.
          </p>
          {(webgl === false || reducedMotion) && (
            <div className="mt-5 inline-flex flex-wrap items-center gap-x-4 gap-y-1 bg-zinc-900/70 border border-zinc-800 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-400">
              {webgl === false && (
                <span className="text-red-400">
                  WebGL is not available · 3D cutscenes cannot start · in-game falls back to the
                  classic transitions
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
          <CutsceneAudioControl />
        </header>

        <section className="grid grid-cols-1 gap-5">
          {CUTSCENES.map((cutscene) => {
            const ready = cutscene.status === 'ready' && !!cutscene.load;
            const options = cutscene.options ?? [];
            const currentOptionId = selected[cutscene.id] ?? options[0]?.id ?? 'default';
            const currentOption = options.find((o) => o.id === currentOptionId) ?? options[0];
            return (
              <article
                key={cutscene.id}
                className={`relative overflow-hidden rounded-2xl border p-6 md:p-7 backdrop-blur-sm transition-colors ${
                  ready
                    ? 'bg-zinc-950/80 border-red-900/50 hover:border-red-500/60 shadow-[0_0_50px_rgba(220,38,38,0.08)]'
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
                      <div className="mt-6 flex flex-col xl:flex-row xl:items-center gap-4">
                        {options.length > 0 && (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[9px] uppercase tracking-[0.24em] text-zinc-500 mr-1">
                              {cutscene.pickerLabel ?? 'Variant'}
                            </span>
                            {options.map((option) => {
                              const isSelected = option.id === currentOptionId;
                              return (
                                <button
                                  key={option.id}
                                  onClick={() =>
                                    setSelected((prev) => ({ ...prev, [cutscene.id]: option.id }))
                                  }
                                  aria-pressed={isSelected}
                                  className={`min-w-9 h-9 px-3 rounded-lg font-mono font-bold text-[10px] uppercase tracking-[0.12em] border transition-all ${
                                    isSelected
                                      ? 'bg-red-600 border-red-400 text-white shadow-[0_0_18px_rgba(220,38,38,0.45)] scale-105'
                                      : 'bg-zinc-900/70 border-zinc-700 text-zinc-400 hover:border-red-500/60 hover:text-white'
                                  }`}
                                >
                                  {option.label}
                                </button>
                              );
                            })}
                          </div>
                        )}
                        <button
                          onClick={() => pick(cutscene.id, currentOption?.id ?? 'default')}
                          disabled={webgl === false}
                          title={
                            webgl === false
                              ? 'WebGL is not available on this device'
                              : `Play ${cutscene.title}${currentOption ? ` — ${currentOption.label}` : ''}`
                          }
                          className="xl:ml-auto inline-flex items-center justify-center gap-3 px-8 py-4 rounded-xl bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white font-display font-black text-sm uppercase tracking-[0.24em] transition-all shadow-[0_0_30px_rgba(220,38,38,0.35)] hover:scale-[1.02] active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:from-red-600 disabled:hover:to-red-700 shrink-0"
                        >
                          <Play size={16} fill="currentColor" /> Play Cutscene
                        </button>
                      </div>
                    )}
                  </div>

                  {ready && <Film className="hidden md:block text-red-500/40 shrink-0" size={34} />}
                </div>
              </article>
            );
          })}
        </section>

        <footer className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-[9px] uppercase tracking-[0.24em] text-zinc-600">
          <span className="inline-flex items-center gap-2">
            <Sparkles size={11} className="text-yellow-500/70" /> Six 3D cutscenes · lazy loaded
          </span>
          <span>Skip in-game with Click · Space · Esc</span>
          <span>Frame guard drops effects below ~40fps · capped pixel ratio</span>
        </footer>
      </div>

      {active && activeDefinition && (
        <CutsceneLoaderGate
          key={`${active.id}-${active.optionId}-${active.nonce}`}
          onFallback={() => setActive(null)}
          label={`Loading ${activeDefinition.title}`}
        >
          <CutsceneHost
            definition={activeDefinition}
            props={activeOption?.props ?? {}}
            onClose={() => setActive(null)}
          />
        </CutsceneLoaderGate>
      )}
    </div>
  );
}
