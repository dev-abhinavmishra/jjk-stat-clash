import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CUE_IDS } from '../src/cutscenes/core/synth';
import {
  CLASH_CLIP_CUES,
  CLASH_CLIP_DURATION,
  CLASH_CLIP_SHOTS,
  CLASH_CLIP_TIMELINE,
  clipShotDuration,
} from '../src/cutscenes/clips/shotList';

interface ManifestClip {
  file: string;
  seconds: number;
  beat: string;
}

const manifest = JSON.parse(
  readFileSync(new URL('../public/cutscene-clips/manifest.json', import.meta.url), 'utf8')
) as { clips: ManifestClip[] };
const clipSeconds = new Map(manifest.clips.map((c) => [c.file, c.seconds]));

/** Source-time windows that must never be shown or cut into (dark / wrong characters). */
const AVOID: Array<{ clip: string; from: number; to: number; why: string }> = [
  { clip: '02_duel_red_slash.mp4', from: 2.04, to: 2.25, why: 'dark frames' },
  { clip: '03_duel_street.mp4', from: 4.5, to: 4.6, why: 'black frame' },
  { clip: '03_duel_street.mp4', from: 5.14, to: 5.32, why: 'black frames' },
  { clip: '03_duel_street.mp4', from: 10.1, to: 10.24, why: 'hard scene cut' },
  { clip: '03_duel_street.mp4', from: 16.9, to: 17.04, why: 'hard character cut' },
  { clip: '03_duel_street.mp4', from: 20.3, to: 20.46, why: 'black frame' },
  { clip: '03_duel_street.mp4', from: 22.84, to: 23.08, why: 'black frames' },
  { clip: '04_duel_impact_flash.mp4', from: 2.7, to: 3.04, why: 'black frames' },
  { clip: '05_duel_purple.mp4', from: 15.7, to: 15.9, why: 'black frame' },
  { clip: '01_duel_clash_start.mp4', from: 8.5, to: 8.85, why: 'white flash cut' },
  { clip: '06_domain_clash_mono.mp4', from: 6.2, to: 7.2, why: 'wrong characters (girl + Megumi)' },
];

describe('clash clip shot list', () => {
  it('runs 30 to 40 seconds and uses all six source clips plus the baked warm grade', () => {
    expect(CLASH_CLIP_DURATION).toBeGreaterThanOrEqual(30);
    expect(CLASH_CLIP_DURATION).toBeLessThanOrEqual(40);
    expect(CLASH_CLIP_SHOTS.length).toBe(13);
    const used = new Set(CLASH_CLIP_SHOTS.map((s) => s.clip));
    expect(used.size).toBe(6);
    const manifestFiles = new Set(manifest.clips.map((c) => c.file));
    for (const file of used) expect(manifestFiles.has(file), file).toBe(true);
    expect(manifestFiles.has('06_domain_clash_warm.mp4')).toBe(true);
    const sources = new Set(CLASH_CLIP_SHOTS.map((s) => s.clip.replace('_warm.mp4', '_mono.mp4')));
    expect(sources.size).toBe(6);
  });

  it('covers the six duel beats in order', () => {
    const order: string[] = [];
    for (const shot of CLASH_CLIP_SHOTS) {
      if (order[order.length - 1] !== shot.beat) order.push(shot.beat);
    }
    expect(order).toEqual([
      'clash start',
      'red slash counter',
      'street fight',
      'impact flash',
      'purple domain',
      'domain clash',
    ]);
  });

  it('keeps every in/out point inside its clip and every speed in range', () => {
    for (const shot of CLASH_CLIP_SHOTS) {
      const seconds = clipSeconds.get(shot.clip);
      expect(seconds, shot.clip).toBeGreaterThan(0);
      expect(shot.in, shot.id).toBeGreaterThanOrEqual(0);
      expect(shot.out, shot.id).toBeGreaterThan(shot.in);
      expect(shot.out, shot.id).toBeLessThanOrEqual(seconds as number);
      const speed = shot.speed ?? 1;
      expect(speed, shot.id).toBeGreaterThanOrEqual(0.5);
      expect(speed, shot.id).toBeLessThanOrEqual(2);
      expect(clipShotDuration(shot), shot.id).toBeGreaterThan(0.5);
    }
  });

  it('uses valid cut styles and camera moves', () => {
    const cuts = new Set(['hard', 'white-flash', 'black']);
    CLASH_CLIP_SHOTS.forEach((shot, i) => {
      if (i > 0) expect(cuts.has(shot.cut ?? 'hard'), shot.id).toBe(true);
      expect(shot.camera, shot.id).toBeDefined();
      expect((shot.camera?.push ?? 0) >= 0, shot.id).toBe(true);
      expect((shot.overlays ?? []).length, shot.id).toBeGreaterThan(0);
    });
    // Every cut style is exercised somewhere.
    const usedCuts = new Set(CLASH_CLIP_SHOTS.slice(1).map((s) => s.cut ?? 'hard'));
    expect([...usedCuts].sort()).toEqual(['black', 'hard', 'white-flash']);
  });

  it('never shows, starts or cuts inside a dark frame, flash or wrong-character range', () => {
    for (const shot of CLASH_CLIP_SHOTS) {
      for (const bad of AVOID) {
        const sourceClip = shot.clip.replace('_warm.mp4', '_mono.mp4');
        if (bad.clip !== shot.clip && bad.clip !== sourceClip) continue;
        const overlaps = shot.in < bad.to && shot.out > bad.from;
        expect(overlaps, `${shot.id} overlaps ${bad.why} at ${bad.from}-${bad.to}s`).toBe(false);
      }
    }
  });

  it('only fires cues from the existing cue table, in time order', () => {
    expect(CLASH_CLIP_CUES.length).toBeGreaterThanOrEqual(20);
    let last = -1;
    for (const ev of [...CLASH_CLIP_CUES].sort((a, b) => a.t - b.t)) {
      expect(CUE_IDS).toContain(ev.cue);
      expect(ev.t).toBeGreaterThanOrEqual(0);
      expect(ev.t).toBeLessThanOrEqual(CLASH_CLIP_DURATION);
      expect(ev.t).toBeGreaterThanOrEqual(last);
      last = ev.t;
    }
    // Each shot starts on its own beat cue.
    for (const shot of CLASH_CLIP_TIMELINE) {
      expect(CLASH_CLIP_SHOTS[shot.index].cue, shot.id).toBeDefined();
    }
  });

  it('keeps clip 06 to its graded best 5-6 seconds and gives the rest of the domain clash to clip 05', () => {
    const domain06 = CLASH_CLIP_SHOTS.filter((s) => s.clip.startsWith('06_domain_clash_'));
    const total06 = domain06.reduce((sum, s) => sum + clipShotDuration(s), 0);
    expect(total06).toBeGreaterThanOrEqual(5);
    expect(total06).toBeLessThanOrEqual(6.001);
    expect(
      domain06.every((s) => s.grade === 'warm' && s.clip === '06_domain_clash_warm.mp4'),
      'every clip 06 shot plays the pre-graded warm file'
    ).toBe(true);
    const clash = CLASH_CLIP_SHOTS.filter((s) => s.beat === 'domain clash');
    expect(clash.some((s) => s.clip === '05_duel_purple.mp4')).toBe(true);
    const opening = clash[0];
    expect(opening.clip).toBe('06_domain_clash_warm.mp4');
    expect(opening.cut).toBe('black');
    expect(opening.cutHold ?? 0).toBeGreaterThanOrEqual(0.08);
    expect(opening.titles?.[0]?.at ?? 1).toBeLessThan(0.15);
  });

  it('keeps every blurPatch inside the frame and the shot source window', () => {
    for (const shot of CLASH_CLIP_SHOTS) {
      for (const p of shot.blurPatch ?? []) {
        // Patches may overhang the frame edge so the feathered ellipse covers edge signs.
        expect(p.x, shot.id).toBeGreaterThanOrEqual(-0.25);
        expect(p.y, shot.id).toBeGreaterThanOrEqual(-0.25);
        expect(p.w, shot.id).toBeGreaterThan(0);
        expect(p.h, shot.id).toBeGreaterThan(0);
        expect(p.w, shot.id).toBeLessThanOrEqual(1);
        expect(p.h, shot.id).toBeLessThanOrEqual(1);
        expect(p.x + p.w, shot.id).toBeLessThanOrEqual(1.25);
        expect(p.y + p.h, shot.id).toBeLessThanOrEqual(1.25);
        if (p.from !== undefined) {
          expect(p.from, shot.id).toBeGreaterThanOrEqual(shot.in);
          expect(p.from, shot.id).toBeLessThan(shot.out);
        }
        if (p.to !== undefined) {
          expect(p.to, shot.id).toBeGreaterThan(shot.in);
          expect(p.to, shot.id).toBeLessThanOrEqual(shot.out);
        }
        if (p.from !== undefined && p.to !== undefined) {
          expect(p.to, shot.id).toBeGreaterThan(p.from);
        }
      }
    }
    const patched = CLASH_CLIP_SHOTS.filter((s) => (s.blurPatch ?? []).length > 0).map((s) => s.id);
    expect(patched).toEqual(['clash-start-open', 'street-1']);
  });

  it('uses no player-side zoom because clip 04 bars are cropped at source', () => {
    for (const shot of CLASH_CLIP_SHOTS) {
      expect('zoom' in shot, shot.id).toBe(false);
    }
    expect(CLASH_CLIP_SHOTS.find((s) => s.id === 'impact-flash')).toBeDefined();
  });

  it('has contiguous timeline segments with no gaps', () => {
    let cursor = 0;
    CLASH_CLIP_TIMELINE.forEach((shot, i) => {
      expect(shot.index).toBe(i);
      expect(shot.start).toBeCloseTo(cursor, 6);
      expect(shot.end).toBeCloseTo(cursor + shot.duration, 6);
      cursor = shot.end;
    });
    expect(CLASH_CLIP_DURATION).toBeCloseTo(cursor, 6);
  });
});
