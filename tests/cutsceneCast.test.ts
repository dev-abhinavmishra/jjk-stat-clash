import { describe, expect, it } from 'vitest';
import { FACEOFF_PRESETS } from '../src/cutscenes/faceoff/FaceoffCutscene';
import { DOMAIN_PRESETS } from '../src/cutscenes/domain/DomainExpansionCutscene';
import { WINNER_PRESETS } from '../src/cutscenes/winner/WinnerRevealCutscene';
import { CUTSCENES } from '../src/cutscenes/registry';

const AVAILABLE = ['yuji', 'todo', 'hanami', 'gojo', 'sukuna'];

describe('cutscene cast', () => {
  it('uses real Gojo/Sukuna models for the Gojo vs Sukuna face-off', () => {
    expect(FACEOFF_PRESETS['gojo-sukuna'].glb).toEqual(['gojo', 'sukuna']);
  });

  it('never shows a different character model on a face-off side', () => {
    for (const [key, preset] of Object.entries(FACEOFF_PRESETS)) {
      const [a, b] = key.split('-');
      preset.glb.forEach((id, side) => {
        if (id !== null) {
          expect(AVAILABLE).toContain(id);
          expect(id).toBe(side === 0 ? a : b);
        }
      });
    }
    expect(FACEOFF_PRESETS['megumi-yuji'].glb).toEqual([null, 'yuji']);
    expect(FACEOFF_PRESETS['yuji-todo'].glb).toEqual(['yuji', 'todo']);
  });

  it('shows only the matching model or a generic silhouette for domains', () => {
    expect(DOMAIN_PRESETS.void.glb).toBe('gojo');
    expect(DOMAIN_PRESETS.shrine.glb).toBe('sukuna');
    expect(DOMAIN_PRESETS.shadow.glb).toBeNull();
    expect(DOMAIN_PRESETS.gamble.glb).toBeNull();
    for (const preset of Object.values(DOMAIN_PRESETS)) {
      if (preset.glb !== null) expect(AVAILABLE).toContain(preset.glb);
    }
  });

  it('winners use their own model or a generic silhouette, never Hanami', () => {
    const expected: Record<string, string | null> = {
      crimson: 'yuji',
      azure: 'gojo',
      gold: 'todo',
      shrine: 'sukuna',
      shadow: null,
      gamble: null,
    };
    for (const [variant, cast] of Object.entries(expected)) {
      expect(WINNER_PRESETS[variant].glb).toBe(cast);
      expect(WINNER_PRESETS[variant].glb).not.toBe('hanami');
    }
  });

  it('archive winner options name the character whose model they show', () => {
    const owner: Record<string, string> = {
      yuji: 'YUJI',
      gojo: 'GOJO',
      todo: 'TODO',
      sukuna: 'SUKUNA',
    };
    const entry = CUTSCENES.find((c) => c.id === 'winner-reveal');
    expect(entry).toBeTruthy();
    const optionIds = entry!.options.map((o) => String(o.props.variant));
    for (const variant of Object.keys(WINNER_PRESETS)) {
      expect(optionIds).toContain(variant);
    }
    for (const option of entry!.options) {
      const preset = WINNER_PRESETS[String(option.props.variant)];
      const names = (option.props.names as string[] | undefined) ?? [];
      expect(names.length).toBeGreaterThan(0);
      if (preset.glb) {
        expect(names[0]).toContain(owner[preset.glb]);
      }
    }
  });
});
