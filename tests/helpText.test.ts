import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { pairings, statsList, bindingVows } from '../src/data/characters';
import { APP_VERSION } from '../src/utils/gameSettings';

const read = (relative: string) => fs.readFileSync(path.resolve(process.cwd(), relative), 'utf8');

const helpFiles = [
  'src/components/HelpPage.tsx',
  'src/components/HowToPlayTutorial.tsx',
  'src/components/SystemProtocol.tsx',
  'src/components/TutorialOverlay.tsx',
];

describe('Help and rule text matches the code', () => {
  it('uses the real 12-slot draft count and data counts from the code', () => {
    expect(statsList.filter((s) => s !== 'bindingVow')).toHaveLength(12);
    expect(pairings.filter((p) => !p.isSecret)).toHaveLength(16);
    expect(pairings.filter((p) => p.isSecret)).toHaveLength(7);
    expect(bindingVows).toHaveLength(8);
    expect(APP_VERSION).toBe('1.6.0');
    expect(read('src/components/HelpPage.tsx')).toContain('Version 1.6.0');
  });

  it('removes stale / wrong rule claims from all help surfaces', () => {
    const stale = [
      /\b11\s+(?:stat\s+)?slots?\b/i,
      /\b11 stat categories\b/i,
      /\b11 Slot Protocol\b/i,
      /8 combat categories/i,
      /win more categories/i,
      /wins the most stat categories/i,
      /Best of 3/i,
      /Win 5\+/i,
      /First to 2/i,
      /Soul Binding/i,
      /Maximum Cursed Output/i,
      /determines initiative/i,
      /Determines attack initiative/i,
      /\(IQ \+ CE\) \/ 2/i,
      /immunity to "?Sure-Hit"?/i,
      /cannot be targeted by domain simple barrier/i,
      /Both players select 2 bans/i,
      /all players must confirm ready before/i,
      /Both Standard and Cursed Lottery use the same draft rules/i,
    ];

    for (const file of [...helpFiles, 'README.md']) {
      const source = read(file);
      for (const pattern of stale) {
        expect(source, `${file} matched ${pattern}`).not.toMatch(pattern);
      }
    }
  });

  it('states the real win condition, Domain Refinement formula and current examples', () => {
    const help = read('src/components/HelpPage.tsx');
    const howTo = read('src/components/HowToPlayTutorial.tsx');
    const protocol = read('src/components/SystemProtocol.tsx');
    const readme = read('README.md');

    expect(help).toContain('12 Slot Protocol');
    expect(help).toContain('highest total score wins the clash');
    const helpFlat = help.replace(/\s+/g, ' ');
    expect(helpFlat).toContain('10% of your drafted');
    expect(helpFlat).toContain('5% of your drafted');
    expect(helpFlat).toContain('rounded down');
    expect(help).toContain('Life Gamble');
    expect(help).toContain('doubles Strength, Speed and Body');
    expect(helpFlat).toContain(
      'Durability:</span> Defense and staying power. Scored in its own row; Life Gamble sets it to 1'
    );
    expect(helpFlat).not.toMatch(
      /Durability:<\/span>\s*Defense and staying power\. Scored in its own row; physical stat with higher Black Flash odds/
    );
    expect(helpFlat).toContain('"The Honored One" requires Gojo Satoru + Limitless + Six Eyes');
    expect(help).not.toContain('Soul Binding');

    expect(howTo).toContain('highest total score');
    expect(howTo).toContain('12 required slots');
    expect(howTo).toContain('Vow Pact');
    expect(howTo).toContain('top 30% of the legal pool');
    expect(howTo).toContain('Gojo + Limitless + Six Eyes');
    expect(howTo).toContain('Revealing One');

    const protocolFlat = protocol.replace(/\s+/g, ' ');
    expect(protocolFlat).toContain('floor(10% of drafted Battle IQ + 5% of drafted Cursed Energy)');
    expect(protocolFlat).toContain('auto-picks or auto-rolls for the active player');
    expect(protocolFlat).toContain('server selects rolled entities');
    expect(protocolFlat).toContain('server calculates clash winners');
    expect(protocolFlat).toContain('All players select 2 bans');
    expect(protocolFlat).toContain('or 15 seconds after the draft completes');
    expect(howTo.replace(/\s+/g, ' ')).toContain('starts new rolls only on empty required slots');

    expect(readme).toContain('12 required stat slots');
    expect(readme).toContain('16 public pairings + 7 secret pairings');
    expect(readme).toContain('2× Strength/Speed/Body');
    expect(readme).toContain('Calamity');
    expect(readme).not.toContain('Auto-fill');
    expect(readme).toContain('Timer auto-pick');
  });

  it('keeps the clash screen directives and online client aligned with server rules', () => {
    const comparison = read('src/components/Comparison.tsx');
    expect(comparison).toContain('TOTAL SCORE');
    expect(comparison).toContain('Highest total score across all stats wins the clash');
    expect(comparison).not.toContain('Maximum Cursed Output');
    expect(comparison).not.toContain('immunity to domain barrier techniques');
    expect(comparison).not.toContain('Special Power synergy increases domain tug-of-war');
    expect(comparison).not.toContain('Immune to Sure-Hit');

    const multiplayer = read('src/pages/MultiplayerDraft.tsx');
    expect(multiplayer).not.toContain("type: 'recordWin'");
    expect(multiplayer).not.toContain('entityId: randomEntity.id');
    expect(multiplayer).toContain('localPlayerIndex={myIndex}');
    expect(multiplayer).toContain('playerNames={gameState.players.map');
  });

  it('keeps BotDraft on one optional 120s clock and shared Gamble planning', () => {
    const bot = read('src/pages/BotDraft.tsx');
    expect(bot).not.toContain("from '../components/DraftTimer'");
    expect(bot).not.toContain('TURN_TIME_SECONDS = 30');
    expect(bot).not.toContain('10 categories');
    expect(bot).not.toContain('numRolls');
    expect(bot).toContain('planBotGambleAction');
    expect(bot).toContain('formatTurnClock(timeLeft)');
    expect(bot).toContain("formatTurnClock(timeLeft) : 'OFF'");
  });
});
