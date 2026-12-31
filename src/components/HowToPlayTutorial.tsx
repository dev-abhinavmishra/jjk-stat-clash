import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Swords,
  Ban,
  Target,
  Zap,
  CheckCircle,
  Book,
  Users,
  Cpu,
  Globe,
  Dices,
  Shield,
  Brain,
  Trophy,
  ChevronRight,
} from 'lucide-react';

interface HowToPlayTutorialProps {
  isOpen: boolean;
  onClose: () => void;
}

const TABS = [
  { id: 'overview', label: 'Overview', icon: Book },
  { id: 'phases', label: 'Game Phases', icon: Swords },
  { id: 'drafting', label: 'Draft System', icon: Target },
  { id: 'synergies', label: 'Synergies', icon: Zap },
  { id: 'gamble', label: 'Gambling Mode', icon: Dices },
  { id: 'modes', label: 'Game Modes', icon: Users },
  { id: 'tips', label: 'Tips & Strategy', icon: Trophy },
] as const;

type TabId = (typeof TABS)[number]['id'];

export const HowToPlayTutorial: React.FC<HowToPlayTutorialProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<TabId>('overview');

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/90 backdrop-blur-md"
          />

          <motion.div
            initial={{ scale: 0.9, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, y: 20, opacity: 0 }}
            className="relative w-full max-w-4xl h-[90vh] bg-zinc-950 border border-zinc-800 rounded-2xl overflow-hidden flex flex-col shadow-[0_0_50px_rgba(0,0,0,1)]"
          >
            {/* Header */}
            <div className="p-6 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-red-950/50 border border-red-900/50 flex items-center justify-center text-red-500">
                  <Swords size={24} />
                </div>
                <div>
                  <h2 className="text-xl font-black font-display uppercase tracking-widest text-white leading-none">
                    How to Play
                  </h2>
                  <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest mt-1">
                    Complete Sorcerer's Guide
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="w-10 h-10 rounded-full hover:bg-zinc-800 flex items-center justify-center text-zinc-400 hover:text-white transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex bg-zinc-950 border-b border-zinc-900 px-4 overflow-x-auto no-scrollbar shrink-0">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-5 py-4 text-[10px] md:text-xs font-black uppercase tracking-[0.2em] transition-all relative whitespace-nowrap ${
                    activeTab === tab.id ? 'text-red-500' : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  <tab.icon size={14} />
                  {tab.label}
                  {activeTab === tab.id && (
                    <motion.div
                      layoutId="htpTab"
                      className="absolute bottom-0 left-0 right-0 h-1 bg-red-600 shadow-[0_0_10px_rgba(220,38,38,0.5)]"
                    />
                  )}
                </button>
              ))}
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 md:p-8 custom-scrollbar">
              {activeTab === 'overview' && (
                <div className="max-w-3xl mx-auto space-y-8">
                  <div className="bg-gradient-to-br from-red-950/30 to-zinc-900/50 rounded-2xl p-8 border border-red-900/20 text-center">
                    <Swords className="mx-auto text-red-500 mb-4" size={48} />
                    <h3 className="text-3xl font-black font-display text-white uppercase tracking-tight mb-4">
                      What is JJK Stat Clash?
                    </h3>
                    <p className="text-zinc-400 text-sm leading-relaxed max-w-2xl mx-auto">
                      A competitive drafting game set in the Jujutsu Kaisen universe. You build a
                      sorcerer by filling 12 required stat slots (plus an optional Vow Pact), then
                      clash against opponents in head-to-head stat comparisons.
                    </p>
                  </div>

                  <div className="grid md:grid-cols-3 gap-4">
                    <div className="bg-zinc-900/40 border border-zinc-800 rounded-xl p-6 text-center hover:border-red-900/30 transition-all">
                      <div className="w-12 h-12 bg-red-950/30 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Ban className="text-red-500" size={24} />
                      </div>
                      <h4 className="text-white font-display font-bold uppercase text-sm mb-2">
                        1. Ban
                      </h4>
                      <p className="text-zinc-500 text-xs leading-relaxed">
                        Remove 2 entities by default to weaken opponents and protect your strategy
                        (Local custom rules allow 1–3)
                      </p>
                    </div>
                    <div className="bg-zinc-900/40 border border-zinc-800 rounded-xl p-6 text-center hover:border-red-900/30 transition-all">
                      <div className="w-12 h-12 bg-red-950/30 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Target className="text-red-500" size={24} />
                      </div>
                      <h4 className="text-white font-display font-bold uppercase text-sm mb-2">
                        2. Draft
                      </h4>
                      <p className="text-zinc-500 text-xs leading-relaxed">
                        Fill 12 required slots with characters, cursed techniques, tools, domains,
                        and more (plus an optional Vow Pact)
                      </p>
                    </div>
                    <div className="bg-zinc-900/40 border border-zinc-800 rounded-xl p-6 text-center hover:border-red-900/30 transition-all">
                      <div className="w-12 h-12 bg-red-950/30 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Swords className="text-red-500" size={24} />
                      </div>
                      <h4 className="text-white font-display font-bold uppercase text-sm mb-2">
                        3. Clash
                      </h4>
                      <p className="text-zinc-500 text-xs leading-relaxed">
                        Compare stats head-to-head — the highest total score claims victory
                      </p>
                    </div>
                  </div>

                  <div className="bg-zinc-900/30 border border-zinc-800 rounded-xl p-6">
                    <h4 className="text-white font-bold uppercase text-sm mb-3 flex items-center gap-2">
                      <CheckCircle className="text-green-500" size={16} />
                      Goal
                    </h4>
                    <p className="text-zinc-400 text-xs leading-relaxed">
                      Out-draft your opponent by building a balanced sorcerer with strong synergies.
                      During the Clash, every scored stat adds its value to your total score; the
                      player with the highest total score wins the clash. Tied totals are a draw.
                      Series wins are tracked across rematches; there is no fixed round limit.
                    </p>
                  </div>
                </div>
              )}

              {activeTab === 'phases' && (
                <div className="max-w-3xl mx-auto space-y-8">
                  <section>
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 rounded-lg bg-red-950/50 border border-red-900/50 flex items-center justify-center">
                        <Ban className="text-red-500" size={20} />
                      </div>
                      <div>
                        <h3 className="text-xl font-black font-display text-white uppercase">
                          Ban Phase
                        </h3>
                        <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">
                          Phase 01
                        </p>
                      </div>
                    </div>
                    <div className="bg-zinc-900/40 rounded-xl p-6 border border-zinc-800 space-y-4">
                      <p className="text-zinc-400 text-sm leading-relaxed">
                        Each player selects <strong className="text-white">2 entities</strong> by
                        default to remove from the global pool. Local custom rules allow 1–3 bans
                        per player; Bot and Online always use 2. This is your chance to weaken your
                        opponent by banning powerful characters or key synergy components.
                      </p>
                      <ul className="space-y-3">
                        <li className="flex items-start gap-3 text-zinc-400 text-xs">
                          <ChevronRight className="text-red-500 shrink-0 mt-0.5" size={14} />
                          <span>
                            Bans apply globally — neither player can draft a banned entity
                          </span>
                        </li>
                        <li className="flex items-start gap-3 text-zinc-400 text-xs">
                          <ChevronRight className="text-red-500 shrink-0 mt-0.5" size={14} />
                          <span>
                            Strategically target high-tier characters (Gojo, Sukuna) or key synergy
                            pieces
                          </span>
                        </li>
                        <li className="flex items-start gap-3 text-zinc-400 text-xs">
                          <ChevronRight className="text-red-500 shrink-0 mt-0.5" size={14} />
                          <span>In Custom Rules, ban count can be adjusted to 1–3 per player</span>
                        </li>
                      </ul>
                    </div>
                  </section>

                  <section>
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 rounded-lg bg-red-950/50 border border-red-900/50 flex items-center justify-center">
                        <Target className="text-red-500" size={20} />
                      </div>
                      <div>
                        <h3 className="text-xl font-black font-display text-white uppercase">
                          Draft Phase
                        </h3>
                        <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">
                          Phase 02
                        </p>
                      </div>
                    </div>
                    <div className="bg-zinc-900/40 rounded-xl p-6 border border-zinc-800 space-y-4">
                      <p className="text-zinc-400 text-sm leading-relaxed">
                        Fill <strong className="text-white">12 required slots</strong> with
                        characters, techniques, tools, and abilities, plus an optional Vow Pact.
                        Your choices set 12 scored stats.
                      </p>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-zinc-800/50 p-3 rounded-lg">
                          <span className="text-red-400 text-xs font-bold uppercase block mb-1">
                            Physical Stats
                          </span>
                          <span className="text-zinc-500 text-[10px]">
                            Strength, Speed, Durability, Body
                          </span>
                        </div>
                        <div className="bg-zinc-800/50 p-3 rounded-lg">
                          <span className="text-purple-400 text-xs font-bold uppercase block mb-1">
                            Cursed &amp; Other Stats
                          </span>
                          <span className="text-zinc-500 text-[10px]">
                            CE, Battle IQ, CT, Domain Expansion, Tool, Special Power 1, Special
                            Power 2, Shikigami
                          </span>
                        </div>
                      </div>
                      <ul className="space-y-2 text-zinc-400 text-xs">
                        <li className="flex items-start gap-2">
                          <ChevronRight className="text-red-500 shrink-0 mt-0.5" size={12} />
                          <span>
                            Bot and Online normal drafts alternate turns and lock each pick; Local
                            normal mode lets all players fill any empty slot, and Gamble rolls
                            replace the slot's current result
                          </span>
                        </li>
                        <li className="flex items-start gap-2">
                          <ChevronRight className="text-red-500 shrink-0 mt-0.5" size={12} />
                          <span>
                            Some abilities have{' '}
                            <strong className="text-red-400">Prerequisites</strong> (e.g., Limitless
                            requires Six Eyes)
                          </span>
                        </li>
                        <li className="flex items-start gap-2">
                          <ChevronRight className="text-red-500 shrink-0 mt-0.5" size={12} />
                          <span>
                            Binding Vows provide high-risk, high-reward stat modifications
                          </span>
                        </li>
                      </ul>
                    </div>
                  </section>

                  <section>
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 rounded-lg bg-red-950/50 border border-red-900/50 flex items-center justify-center">
                        <Swords className="text-red-500" size={20} />
                      </div>
                      <div>
                        <h3 className="text-xl font-black font-display text-white uppercase">
                          Clash Phase
                        </h3>
                        <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">
                          Phase 03
                        </p>
                      </div>
                    </div>
                    <div className="bg-zinc-900/40 rounded-xl p-6 border border-zinc-800 space-y-4">
                      <p className="text-zinc-400 text-sm leading-relaxed">
                        Compare your stats head-to-head with your opponent. Each stat row has a
                        category winner, but the clash winner is the player with the highest total
                        score across all 12 scored stats. Tied totals are a draw.
                      </p>
                      <div className="grid md:grid-cols-2 gap-4">
                        <div className="bg-zinc-800/40 p-4 rounded-lg border border-zinc-700">
                          <h5 className="text-white text-xs font-bold uppercase mb-2">
                            Total Score
                          </h5>
                          <p className="text-zinc-400 text-[11px]">
                            Every scored stat adds its total value to your score. The highest total
                            score wins the clash; a tie is a draw. Series wins accumulate across
                            rematches; there is no fixed round limit.
                          </p>
                        </div>
                        <div className="bg-zinc-800/40 p-4 rounded-lg border border-zinc-700">
                          <h5 className="text-white text-xs font-bold uppercase mb-2">
                            Domain Refinement
                          </h5>
                          <p className="text-zinc-400 text-[11px]">
                            Domain Expansion gains a one-time hidden bonus of floor(10% of Battle IQ
                            + 5% of Cursed Energy). Skipped if Domain Expansion is nullified or has
                            0 base value.
                          </p>
                        </div>
                      </div>
                    </div>
                  </section>
                </div>
              )}

              {activeTab === 'drafting' && (
                <div className="max-w-3xl mx-auto space-y-8">
                  <div className="bg-zinc-900/40 rounded-xl p-6 border border-zinc-800">
                    <h3 className="text-lg font-black font-display text-white uppercase mb-4">
                      12 Slot Breakdown (+ Optional Vow Pact)
                    </h3>
                    <p className="text-zinc-400 text-sm mb-6">
                      Your draft sheet has 12 required slots, plus an optional Vow Pact slot. Each
                      slot fills from its matching entity category and contributes to the clash
                      score.
                    </p>
                    <div className="grid md:grid-cols-2 gap-3">
                      {[
                        {
                          label: 'Strength',
                          desc: 'Draft a Character; uses its Strength stat. Physical stat with higher Black Flash odds.',
                          color: 'text-red-400',
                        },
                        {
                          label: 'Speed',
                          desc: 'Draft a Character; uses its Speed stat. Physical stat with higher Black Flash odds.',
                          color: 'text-red-400',
                        },
                        {
                          label: 'Durability',
                          desc: 'Draft a Character; uses its Durability stat. Life Gamble sets it to 1.',
                          color: 'text-red-400',
                        },
                        {
                          label: 'Body',
                          desc: 'Draft a Character; uses its Body stat, which also scales Black Flash chance.',
                          color: 'text-red-400',
                        },
                        {
                          label: 'Cursed Energy',
                          desc: 'Draft a Character; uses its CE stat. 5% of it helps Domain Refinement.',
                          color: 'text-purple-400',
                        },
                        {
                          label: 'Battle IQ',
                          desc: 'Draft a Character; uses its IQ stat. 10% of it helps Domain Refinement.',
                          color: 'text-purple-400',
                        },
                        {
                          label: 'Cursed Technique',
                          desc: 'Draft a Cursed Technique entity; uses its stat value.',
                          color: 'text-purple-400',
                        },
                        {
                          label: 'Tool',
                          desc: "Draft a Tool entity; uses its stat value. Sukuna's Fingers need a vessel.",
                          color: 'text-blue-400',
                        },
                        {
                          label: 'Special Power 1',
                          desc: 'Draft a Special Power entity; uses its stat value. Binding Vow unlocks the Vow Pact slot.',
                          color: 'text-yellow-400',
                        },
                        {
                          label: 'Special Power 2',
                          desc: 'A second Special Power slot with its own stat value.',
                          color: 'text-yellow-400',
                        },
                        {
                          label: 'Shikigami',
                          desc: 'Draft a Shikigami entity; uses its stat value.',
                          color: 'text-green-400',
                        },
                        {
                          label: 'Domain Expansion',
                          desc: 'Draft a Domain Expansion entity; uses its stat value plus the Domain Refinement bonus.',
                          color: 'text-yellow-400',
                        },
                        {
                          label: 'Vow Pact (Optional)',
                          desc: 'Unlocked by the Binding Vow special power. Modifies stats; adds no score of its own.',
                          color: 'text-yellow-400',
                        },
                      ].map((slot) => (
                        <div
                          key={slot.label}
                          className="bg-zinc-900/30 border border-zinc-800 rounded-lg p-3"
                        >
                          <span className={`text-xs font-bold uppercase block mb-1 ${slot.color}`}>
                            {slot.label}
                          </span>
                          <span className="text-zinc-500 text-[10px] leading-relaxed">
                            {slot.desc}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-zinc-900/30 border border-zinc-800 rounded-xl p-6">
                    <h4 className="text-white font-bold uppercase text-sm mb-3 flex items-center gap-2">
                      <Shield className="text-red-500" size={16} />
                      Prerequisites
                    </h4>
                    <p className="text-zinc-400 text-xs leading-relaxed mb-3">
                      Some abilities require specific other entities to function. For example:
                    </p>
                    <ul className="space-y-2 text-zinc-400 text-xs">
                      <li className="flex items-start gap-2">
                        <ChevronRight className="text-yellow-500 shrink-0 mt-0.5" size={12} />
                        <span>
                          <strong className="text-white">Limitless</strong> requires{' '}
                          <strong className="text-white">Six Eyes</strong> — without it, Limitless
                          provides no benefit
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <ChevronRight className="text-yellow-500 shrink-0 mt-0.5" size={12} />
                        <span>
                          <strong className="text-white">Sukuna's Fingers</strong> require a vessel
                          (Yuji, Modulo Yuji, Sukuna, Megumi, or a character whose lore mentions
                          curses)
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <ChevronRight className="text-yellow-500 shrink-0 mt-0.5" size={12} />
                        <span>
                          If a prerequisite is not met, the entity cannot be selected and is removed
                          from the draft
                        </span>
                      </li>
                    </ul>
                  </div>
                </div>
              )}

              {activeTab === 'synergies' && (
                <div className="max-w-3xl mx-auto space-y-8">
                  <div className="bg-gradient-to-br from-yellow-950/20 to-zinc-900/40 rounded-2xl p-8 border border-yellow-900/20">
                    <Zap className="text-yellow-500 mb-4" size={36} />
                    <h3 className="text-2xl font-black font-display text-white uppercase mb-3">
                      How Synergies Work
                    </h3>
                    <p className="text-zinc-400 text-sm leading-relaxed">
                      Synergies are special combinations of entities that grant massive bonus stats
                      when paired together. Building around synergies is the most effective path to
                      victory.
                    </p>
                  </div>

                  <div className="bg-zinc-900/40 rounded-xl p-6 border border-zinc-800">
                    <h4 className="text-white font-bold uppercase text-sm mb-4">Key Rules</h4>
                    <div className="space-y-4">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-full bg-yellow-950/30 border border-yellow-900/30 flex items-center justify-center shrink-0">
                          <span className="text-yellow-500 font-bold text-sm">1</span>
                        </div>
                        <div>
                          <p className="text-zinc-300 text-sm font-bold">
                            Pair Entities from the Same Lore Lineage
                          </p>
                          <p className="text-zinc-500 text-xs mt-1">
                            Gojo + Limitless + Six Eyes, Megumi + Ten Shadows + Mahoraga, Yuji +
                            Black Flash + Sukuna's Fingers — combinations connected by lore grant
                            synergy bonuses.
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-full bg-yellow-950/30 border border-yellow-900/30 flex items-center justify-center shrink-0">
                          <span className="text-yellow-500 font-bold text-sm">2</span>
                        </div>
                        <div>
                          <p className="text-zinc-300 text-sm font-bold">
                            All Required Entities Must Be in Your Draft
                          </p>
                          <p className="text-zinc-500 text-xs mt-1">
                            Having only part of a pairing provides no bonus. Every listed entity
                            must be in your draft to activate the synergy.
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-full bg-yellow-950/30 border border-yellow-900/30 flex items-center justify-center shrink-0">
                          <span className="text-yellow-500 font-bold text-sm">3</span>
                        </div>
                        <div>
                          <p className="text-zinc-300 text-sm font-bold">Bonuses Stack</p>
                          <p className="text-zinc-500 text-xs mt-1">
                            Multiple pairings can activate at once, and each adds its listed
                            bonuses.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-zinc-900/30 border border-zinc-800 rounded-xl p-6">
                    <h4 className="text-white font-bold uppercase text-sm mb-3 flex items-center gap-2">
                      <Brain className="text-purple-400" size={16} />
                      Secret Synergies
                    </h4>
                    <p className="text-zinc-400 text-xs leading-relaxed">
                      Not all pairings are documented. Experiment with thematic combinations to
                      discover hidden synergies. A character paired with their signature technique,
                      tool, or domain may hide an extra stat bonus.
                    </p>
                  </div>
                </div>
              )}

              {activeTab === 'gamble' && (
                <div className="max-w-3xl mx-auto space-y-8">
                  <div className="bg-gradient-to-br from-green-950/20 to-zinc-900/40 rounded-2xl p-8 border border-green-900/20">
                    <Dices className="text-green-500 mb-4" size={36} />
                    <h3 className="text-2xl font-black font-display text-white uppercase mb-3">
                      Gambling Mode
                    </h3>
                    <p className="text-zinc-400 text-sm leading-relaxed">
                      An alternative drafting mode where you use limited rolls to generate random
                      stats instead of picking entities directly. High risk, high reward — for those
                      who trust their luck.
                    </p>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="bg-zinc-900/40 rounded-xl p-6 border border-zinc-800">
                      <h4 className="text-white font-bold uppercase text-sm mb-3">How It Works</h4>
                      <ul className="space-y-3">
                        <li className="flex items-start gap-2 text-zinc-400 text-xs">
                          <ChevronRight className="text-green-500 shrink-0 mt-0.5" size={12} />
                          <span>
                            Configure total rolls, lucky rolls, and rolls per stat before starting
                          </span>
                        </li>
                        <li className="flex items-start gap-2 text-zinc-400 text-xs">
                          <ChevronRight className="text-green-500 shrink-0 mt-0.5" size={12} />
                          <span>
                            A roll replaces the slot's current result (higher or lower). You can
                            roll again while rolls and the category limit remain; once remaining
                            rolls equal your empty required slots, filled slots lock against
                            re-rolls
                          </span>
                        </li>
                        <li className="flex items-start gap-2 text-zinc-400 text-xs">
                          <ChevronRight className="text-green-500 shrink-0 mt-0.5" size={12} />
                          <span>
                            Lucky rolls draw only from the top 30% of the legal pool ranked by stat
                            value + grade bonus (cost: 1 lucky roll + 1 global roll)
                          </span>
                        </li>
                      </ul>
                    </div>
                    <div className="bg-zinc-900/40 rounded-xl p-6 border border-zinc-800">
                      <h4 className="text-white font-bold uppercase text-sm mb-3">Strategy Tips</h4>
                      <ul className="space-y-3">
                        <li className="flex items-start gap-2 text-zinc-400 text-xs">
                          <ChevronRight className="text-green-500 shrink-0 mt-0.5" size={12} />
                          <span>Save lucky rolls for your most important stats</span>
                        </li>
                        <li className="flex items-start gap-2 text-zinc-400 text-xs">
                          <ChevronRight className="text-green-500 shrink-0 mt-0.5" size={12} />
                          <span>
                            Distribute rolls across the 12 required stat slots — don't over-invest
                            in one (Vow soul rolls are free)
                          </span>
                        </li>
                        <li className="flex items-start gap-2 text-zinc-400 text-xs">
                          <ChevronRight className="text-green-500 shrink-0 mt-0.5" size={12} />
                          <span>
                            Gambling mode skips entity selection — synergy planning is different
                          </span>
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'modes' && (
                <div className="max-w-3xl mx-auto space-y-8">
                  <div className="bg-zinc-900/40 rounded-xl p-6 border border-zinc-800">
                    <h3 className="text-lg font-black font-display text-white uppercase mb-6">
                      Choose Your Mode
                    </h3>
                    <div className="grid gap-4">
                      <div className="bg-zinc-900/30 border border-zinc-800 rounded-xl p-5 hover:border-blue-500/30 transition-all">
                        <div className="flex items-center gap-3 mb-2">
                          <Users className="text-blue-500" size={20} />
                          <h4 className="text-white font-display font-bold uppercase text-sm">
                            Local Multiplayer (Hot Seat)
                          </h4>
                        </div>
                        <p className="text-zinc-500 text-xs leading-relaxed">
                          2–8 players share one device. Normal mode lets players fill slots in any
                          order; Gamble mode uses turn order. Includes an optional draft timer, 1–3
                          bans per player, and custom rules.
                        </p>
                      </div>
                      <div className="bg-zinc-900/30 border border-zinc-800 rounded-xl p-5 hover:border-red-500/30 transition-all">
                        <div className="flex items-center gap-3 mb-2">
                          <Cpu className="text-red-500" size={20} />
                          <h4 className="text-white font-display font-bold uppercase text-sm">
                            Bot (Single Player)
                          </h4>
                        </div>
                        <p className="text-zinc-500 text-xs leading-relaxed">
                          Play against AI opponents in 3 difficulty levels: Easy (randomized picks),
                          Medium (prioritizes high stats and grades), and Hard (hate drafting and
                          complex synergy completion). In Cursed Lottery the bot pays the normal
                          roll costs and limits, and starts new rolls only on empty required slots.
                        </p>
                      </div>
                      <div className="bg-zinc-900/30 border border-zinc-800 rounded-xl p-5 hover:border-purple-500/30 transition-all">
                        <div className="flex items-center gap-3 mb-2">
                          <Globe className="text-purple-500" size={20} />
                          <h4 className="text-white font-display font-bold uppercase text-sm">
                            Online Multiplayer
                          </h4>
                        </div>
                        <p className="text-zinc-500 text-xs leading-relaxed">
                          Real-time matches over the internet. Share a room code with friends.
                          Includes a 30-second server turn timer, live ban sync, server-rolled
                          Gambling results, and server-calculated clash winners.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'tips' && (
                <div className="max-w-3xl mx-auto space-y-8">
                  <div className="bg-gradient-to-br from-red-950/20 to-zinc-900/40 rounded-2xl p-8 border border-red-900/20">
                    <Trophy className="text-yellow-500 mb-4" size={36} />
                    <h3 className="text-2xl font-black font-display text-white uppercase mb-3">
                      Pro Strategies
                    </h3>
                    <p className="text-zinc-400 text-sm">
                      Master these techniques to dominate your opponents.
                    </p>
                  </div>

                  <div className="space-y-4">
                    {[
                      {
                        title: 'Ban Key Synergy Pieces',
                        desc: "Identify the most popular synergy combos and ban one component. Six Eyes is strong on its own, but Gojo's +20% CE/CT/DE bonus needs both Gojo and Six Eyes. Shikigami such as Mahoraga require Ten Shadows to be drafted.",
                        icon: Ban,
                      },
                      {
                        title: 'Build Around Your Character Picks',
                        desc: 'Each of your six Character stat slots uses the matching stat of the Character you draft there — you can mix different characters across Strength, Speed, Durability, CE, Body and Battle IQ.',
                        icon: Target,
                      },
                      {
                        title: 'Balance Physical & Cursed Stats',
                        desc: 'A glass cannon with high Strength but low Durability loses to an all-rounder. Spread your picks across both physical and cursed categories.',
                        icon: Shield,
                      },
                      {
                        title: 'Watch for Prerequisites',
                        desc: 'Always check if your key abilities have prerequisites. Limitless requires Six Eyes — it cannot be drafted or stays invalid without it. Plan your picks in order.',
                        icon: Brain,
                      },
                      {
                        title: 'Use Binding Vows Wisely',
                        desc: "Binding Vows are game-changers. Life Gamble sets Durability to 1 and doubles Strength, Speed and Body. Revealing One's Hand costs 10 Battle IQ and adds 20% to CE, CT and both Special Powers.",
                        icon: Zap,
                      },
                      {
                        title: 'Exploit Secret Synergies',
                        desc: 'Experiment with lore-accurate combinations. Many undocumented synergies exist — discover them for an edge over opponents who only use public pairings.',
                        icon: Book,
                      },
                    ].map((tip) => (
                      <div
                        key={tip.title}
                        className="bg-zinc-900/40 border border-zinc-800 rounded-xl p-5 hover:border-red-900/30 transition-all group"
                      >
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 rounded-lg bg-red-950/20 border border-red-900/20 flex items-center justify-center shrink-0 group-hover:bg-red-950/40 transition-colors">
                            <tip.icon className="text-red-500" size={18} />
                          </div>
                          <div>
                            <h4 className="text-white font-bold uppercase text-sm mb-1">
                              {tip.title}
                            </h4>
                            <p className="text-zinc-500 text-xs leading-relaxed">{tip.desc}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="bg-zinc-900/20 border border-zinc-800 rounded-xl p-6 text-center">
                    <p className="text-zinc-500 text-xs italic">
                      "The strongest sorcerer isn't the one with the highest stats — it's the one
                      who builds the smartest."
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-zinc-900 bg-zinc-950 text-center shrink-0">
              <p className="text-[10px] font-mono text-zinc-700 uppercase tracking-widest">
                Good Luck, Sorcerer
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
