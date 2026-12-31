import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import {
  getCutsceneAudioSettings,
  hasAnyCutsceneAudioClip,
  primeCutsceneAudio,
  setCutsceneAudioSettings,
  subscribeCutsceneAudioSettings,
  type CutsceneAudioSettings,
} from '../cutscenes/core/audio';
import { prefersReducedMotion } from '../cutscenes/utils';

/**
 * Mute + volume control for cutscene sound cues. Cues are silent placeholders
 * until real clips are registered, and reduced motion always forces silence.
 */
export function CutsceneAudioControl() {
  const [settings, setSettings] = useState<CutsceneAudioSettings>(getCutsceneAudioSettings);
  const [reduced, setReduced] = useState(prefersReducedMotion);

  useEffect(
    () =>
      subscribeCutsceneAudioSettings(() => {
        setSettings(getCutsceneAudioSettings());
        setReduced(prefersReducedMotion());
      }),
    []
  );

  const muted = settings.muted || reduced;
  const clipsReady = hasAnyCutsceneAudioClip();

  return (
    <div
      className="mt-5 inline-flex flex-wrap items-center gap-x-3 gap-y-2 bg-zinc-900/70 border border-zinc-800 px-4 py-2"
      data-testid="cutscene-audio-control"
      data-muted={muted ? 'true' : 'false'}
      data-reduced-motion={reduced ? 'true' : 'false'}
    >
      <button
        type="button"
        onClick={() => {
          primeCutsceneAudio();
          setCutsceneAudioSettings({ muted: !settings.muted });
        }}
        disabled={reduced}
        aria-pressed={settings.muted}
        aria-label={settings.muted ? 'Unmute cutscene sound cues' : 'Mute cutscene sound cues'}
        className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-300 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
        <span>
          {reduced ? 'Sound cues locked' : settings.muted ? 'Sound cues muted' : 'Sound cues on'}
        </span>
      </button>
      <input
        type="range"
        min="0"
        max="1"
        step="0.05"
        value={settings.volume}
        disabled={muted}
        aria-label="Cutscene sound cue volume"
        onChange={(event) => setCutsceneAudioSettings({ volume: Number(event.target.value) })}
        className="w-24 accent-red-500 disabled:opacity-40"
      />
      <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-zinc-500">
        {reduced
          ? 'Muted by reduced motion'
          : clipsReady
            ? `Volume ${Math.round(settings.volume * 100)}%`
            : 'Silent placeholders · ready for clips'}
      </span>
    </div>
  );
}
