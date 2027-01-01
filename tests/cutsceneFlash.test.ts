import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = (rel: string) =>
  readFileSync(new URL(`../src/cutscenes/${rel}`, import.meta.url), 'utf8');

describe('no full-screen white or inverted flashes', () => {
  it('Black Flash never inverts the frame or blends a full-screen white flash', () => {
    const bf = css('blackFlash/blackFlash.css');
    expect(bf).not.toMatch(/filter:\s*invert\(1\)/);
    expect(bf).not.toMatch(/bf-canvas-invert/);
    expect(bf).not.toMatch(/mix-blend-mode:\s*difference/);
    const block = bf.slice(
      bf.indexOf('.bf-impact-flash {'),
      bf.indexOf('@keyframes bf-impact-burst')
    );
    expect(block.length).toBeGreaterThan(0);
    expect(block).not.toMatch(/inset:\s*0/);
    expect(block).not.toMatch(/#fff|255,\s*255,\s*255/);
  });

  it('shared cutscene flashes are local soft blooms, not flat white or invert', () => {
    const shared = css('core/cutscene.css');
    expect(shared).not.toMatch(/mix-blend-mode:\s*difference/);
    const white = shared.slice(
      shared.indexOf('.cs-flash-white {'),
      shared.indexOf('@keyframes cs-flash-soft')
    );
    expect(white.length).toBeGreaterThan(0);
    expect(white).not.toMatch(/inset:\s*0/);
    expect(white).not.toMatch(/background:\s*#fff/);
    const flash = shared.slice(
      shared.indexOf('.cs-flash {'),
      shared.indexOf('@keyframes cs-flash-out')
    );
    expect(flash.length).toBeGreaterThan(0);
    expect(flash).not.toMatch(/inset:\s*0/);
  });

  it('phase transitions and the 3D duel fallback contain no invert or bleached flash', () => {
    const phase = css('phaseTransition/phaseTransition.css');
    expect(phase).not.toMatch(/invert-pop|ph-invert-frame/);
    expect(phase).not.toMatch(/mix-blend-mode:\s*difference/);
    const duel = css('clash-duel/styles.css');
    expect(duel).not.toMatch(/filter:\s*invert\(/);
    expect(duel).not.toMatch(/brightness\(2\.05\)/);
  });
});
