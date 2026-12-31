import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { characters, statLabels, categoryLabels, pairings } from '../data/characters';
import {
  Search,
  Info,
  Swords,
  Target,
  Zap,
  Shield,
  Brain,
  Heart,
  FastForward,
  HelpCircle,
  X,
  ChevronRight,
  Ban,
} from 'lucide-react';

interface HelpPageProps {
  isOpen: boolean;
  onClose: () => void;
}

export function HelpPage({ isOpen, onClose }: HelpPageProps) {
  const [activeTab, setActiveTab] = useState<'rules' | 'synergies' | 'stats' | 'rarity'>('rules');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRarity, setFilterRarity] = useState('All');
  const [sortBy, setSortBy] = useState('Default');

  let filteredCharacters = characters.filter((char) => {
    const matchesSearch =
      char.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (char.loreDescription &&
        char.loreDescription.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesRarity =
      filterRarity === 'All' ||
      char.grade === filterRarity ||
      (filterRarity === 'Common' && (!char.grade || char.grade === 'Common'));
    return matchesSearch && matchesRarity;
  });

  const rarityOrder: Record<string, number> = {
    Calamity: 6,
    Mythic: 5,
    Legendary: 4,
    Epic: 3,
    Rare: 2,
    Uncommon: 1,
    Common: 0,
  };

  if (sortBy === 'Rarity') {
    filteredCharacters.sort(
      (a, b) => rarityOrder[b.grade || 'Common'] - rarityOrder[a.grade || 'Common']
    );
  } else if (sortBy === 'Alphabetical') {
    filteredCharacters.sort((a, b) => a.name.localeCompare(b.name));
  }

  const publicSynergies = pairings.filter((p) => !p.isSecret);

  const getRarityColor = (grade: string = 'Common') => {
    switch (grade) {
      case 'Calamity':
        return 'text-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.6)]';
      case 'Mythic':
        return 'text-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]';
      case 'Legendary':
        return 'text-yellow-500';
      case 'Epic':
        return 'text-purple-500';
      case 'Rare':
        return 'text-blue-500';
      default:
        return 'text-zinc-400';
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/90 backdrop-blur-md"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ scale: 0.9, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, y: 20, opacity: 0 }}
            className="relative w-full max-w-5xl h-[85vh] bg-zinc-950 border border-zinc-800 rounded-2xl overflow-hidden flex flex-col shadow-[0_0_50px_rgba(0,0,0,1)]"
          >
            {/* Header */}
            <div className="p-6 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-red-950/50 border border-red-900/50 flex items-center justify-center text-red-500">
                  <HelpCircle size={24} />
                </div>
                <div>
                  <h2 className="text-xl font-black font-display uppercase tracking-widest text-white leading-none">
                    System Archives
                  </h2>
                  <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest mt-1">
                    Central Knowledge Database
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

            {/* Navigation Tabs */}
            <div className="flex bg-zinc-950 border-b border-zinc-900 px-4 overflow-x-auto no-scrollbar shrink-0">
              {[
                { id: 'rules', label: 'Draft Protocol', icon: Swords },
                { id: 'synergies', label: 'Known Bonds', icon: Zap },
                { id: 'stats', label: 'Entity Database', icon: Info },
                { id: 'rarity', label: 'Rarity Guide', icon: Target },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-2 px-6 py-4 text-[10px] md:text-xs font-black uppercase tracking-[0.2em] transition-all relative whitespace-nowrap ${
                    activeTab === tab.id ? 'text-red-500' : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  <tab.icon size={14} />
                  {tab.label}
                  {activeTab === tab.id && (
                    <motion.div
                      layoutId="activeTab"
                      className="absolute bottom-0 left-0 right-0 h-1 bg-red-600 shadow-[0_0_10px_rgba(220,38,38,0.5)]"
                    />
                  )}
                </button>
              ))}
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto p-6 md:p-10 custom-scrollbar">
              {activeTab === 'rules' && (
                <div className="max-w-4xl mx-auto space-y-16">
                  <section>
                    <h3 className="text-2xl font-black text-white uppercase font-display mb-8 flex items-center gap-3">
                      <Zap className="text-yellow-500" /> Game Overview
                    </h3>
                    <div className="bg-zinc-900/50 rounded-xl p-6 border border-zinc-800">
                      <p className="text-zinc-400 text-xs leading-relaxed mb-4">
                        JJK Stat Clash is a competitive drafting game where you build a sorcerer by
                        filling 12 required stat slots (plus an optional Vow Pact), then battle
                        against opponents in stat-based combat. The goal is to create synergies and
                        maximize your total score to win the clash.
                      </p>
                      <div className="grid md:grid-cols-3 gap-4 mt-6">
                        <div className="bg-zinc-800/50 p-4 rounded-lg border border-zinc-700">
                          <h5 className="text-white font-bold text-xs uppercase mb-2">
                            Step 1: Ban
                          </h5>
                          <p className="text-zinc-500 text-[10px] leading-relaxed">
                            Remove 2 entities from the pool to weaken opponents (Local custom rules:
                            1–3)
                          </p>
                        </div>
                        <div className="bg-zinc-800/50 p-4 rounded-lg border border-zinc-700">
                          <h5 className="text-white font-bold text-xs uppercase mb-2">
                            Step 2: Draft
                          </h5>
                          <p className="text-zinc-500 text-[10px] leading-relaxed">
                            Fill 12 required slots with characters, techniques, and abilities (plus
                            an optional Vow Pact)
                          </p>
                        </div>
                        <div className="bg-zinc-800/50 p-4 rounded-lg border border-zinc-700">
                          <h5 className="text-white font-bold text-xs uppercase mb-2">
                            Step 3: Clash
                          </h5>
                          <p className="text-zinc-500 text-[10px] leading-relaxed">
                            Compare stats head-to-head — highest total score wins the clash
                          </p>
                        </div>
                      </div>
                    </div>
                  </section>

                  <section>
                    <h3 className="text-2xl font-black text-white uppercase font-display mb-8 flex items-center gap-3">
                      <Swords className="text-red-500" /> Draft Mechanics
                    </h3>
                    <div className="grid md:grid-cols-2 gap-6">
                      <div className="bg-zinc-900/50 rounded-xl p-6 border border-zinc-800 hover:border-red-900/40 transition-colors">
                        <div className="flex items-center gap-2 mb-4">
                          <Ban size={16} className="text-red-500" />
                          <h4 className="text-white font-display text-sm uppercase tracking-widest font-bold">
                            Banning Phase
                          </h4>
                        </div>
                        <p className="text-zinc-400 text-xs leading-relaxed">
                          The game begins by sealing power. Each player selects 2 entities from any
                          category (Characters, Techniques, Tools, Shikigami, Domains, Special
                          Powers) to remove from the global pool. Bot and Online always use 2 bans;
                          Local custom rules allow 1–3 per player. Strategic bans can dismantle
                          entire build archetypes before they begin.
                        </p>
                      </div>
                      <div className="bg-zinc-900/50 rounded-xl p-6 border border-zinc-800 hover:border-red-900/40 transition-colors">
                        <div className="flex items-center gap-2 mb-4">
                          <Target size={16} className="text-red-500" />
                          <h4 className="text-white font-display text-sm uppercase tracking-widest font-bold">
                            12 Slot Protocol
                          </h4>
                        </div>
                        <p className="text-zinc-400 text-xs leading-relaxed">
                          Build your sorcerer across 12 required slots: six Character stat slots
                          (Strength, Speed, Durability, CE, Body, IQ — each filled with a
                          Character), Cursed Technique, Tool, Special Power 1, Special Power 2,
                          Shikigami, and Domain Expansion. The optional Vow Pact slot unlocks only
                          if you draft the Binding Vow special power. Some abilities have{' '}
                          <span className="text-red-500">Prerequisites</span> (e.g., Limitless
                          requires Six Eyes).
                        </p>
                      </div>
                    </div>
                  </section>

                  <section>
                    <h3 className="text-2xl font-black text-white uppercase font-display mb-8 flex items-center gap-3">
                      <Target className="text-blue-500" /> Stat Categories Explained
                    </h3>
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="bg-zinc-900/30 rounded-xl p-4 border border-zinc-800">
                        <h5 className="text-white font-bold text-xs uppercase mb-2">
                          Physical Stats
                        </h5>
                        <ul className="text-zinc-500 text-[10px] space-y-1">
                          <li>
                            <span className="text-red-400">Strength:</span> Raw physical power.
                            Scored in its own row; physical stat with higher Black Flash odds
                          </li>
                          <li>
                            <span className="text-red-400">Speed:</span> Movement and reflexes.
                            Scored in its own row; physical stat with higher Black Flash odds
                          </li>
                          <li>
                            <span className="text-red-400">Durability:</span> Defense and staying
                            power. Scored in its own row; physical stat with higher Black Flash odds
                          </li>
                          <li>
                            <span className="text-red-400">Body:</span> Physical mastery. Its
                            Character's Body value boosts Black Flash chance; Life Gamble doubles it
                          </li>
                        </ul>
                      </div>
                      <div className="bg-zinc-900/30 rounded-xl p-4 border border-zinc-800">
                        <h5 className="text-white font-bold text-xs uppercase mb-2">
                          Cursed Stats
                        </h5>
                        <ul className="text-zinc-500 text-[10px] space-y-1">
                          <li>
                            <span className="text-purple-400">CE (Cursed Energy):</span> Scored in
                            its own row; 5% of its value is added to Domain Expansion by Domain
                            Refinement
                          </li>
                          <li>
                            <span className="text-purple-400">IQ (Battle IQ):</span> Scored in its
                            own row; 10% of its value is added to Domain Expansion by Domain
                            Refinement
                          </li>
                          <li>
                            <span className="text-purple-400">CT (Cursed Technique):</span> Scored
                            in its own row; nullified by Heavenly Restriction or Heavenly Pact
                          </li>
                          <li>
                            <span className="text-purple-400">DE (Domain Expansion):</span> Scored
                            in its own row; gains Domain Refinement and is nullified by Heavenly
                            Restriction, Simple Territory or Heavenly Pact
                          </li>
                        </ul>
                      </div>
                    </div>
                  </section>

                  <section>
                    <h3 className="text-2xl font-black text-white uppercase font-display mb-8 flex items-center gap-3">
                      <Brain className="text-purple-500" /> Advanced Mechanics
                    </h3>
                    <div className="grid gap-4">
                      <div className="group bg-zinc-900/30 rounded-2xl p-6 border border-zinc-800 hover:bg-zinc-900/50 transition-all">
                        <h4 className="text-zinc-200 font-bold uppercase tracking-widest text-sm mb-3 group-hover:text-red-500 transition-colors">
                          Domain Clashes & Refinement
                        </h4>
                        <p className="text-zinc-500 text-xs leading-relaxed">
                          Domain Refinement adds a one-time hidden bonus to your Domain Expansion
                          total: 10% of your drafted{' '}
                          <span className="text-purple-400">Battle IQ (IQ)</span> plus 5% of your
                          drafted <span className="text-purple-400">Cursed Energy (CE)</span>,
                          rounded down. The bonus applies only when Domain Expansion has a base
                          value above 0; Heavenly Restriction, Simple Territory and Heavenly Pact
                          nullify Domain Expansion first.
                        </p>
                      </div>

                      <div className="group bg-zinc-900/30 rounded-2xl p-6 border border-zinc-800 hover:bg-zinc-900/50 transition-all">
                        <h4 className="text-zinc-200 font-bold uppercase tracking-widest text-sm mb-3 group-hover:text-yellow-500 transition-colors">
                          Black Flash Trait
                        </h4>
                        <p className="text-zinc-500 text-xs leading-relaxed">
                          Each stat comparison can trigger a{' '}
                          <span className="text-yellow-400">Black Flash</span>, multiplying that
                          stat's final total by exactly{' '}
                          <span className="text-white font-bold">2.5</span> (rounded down). Physical
                          stats (Strength, Speed, Body) use a base chance of 1.5% plus Body/1000 (up
                          to +12%); other stats use 20% of that chance. The Black Flash special
                          power raises the base to 8% and guarantees at least one Black Flash per
                          clash (assigned to a physical stat if none rolls naturally).
                        </p>
                      </div>

                      <div className="group bg-zinc-900/30 rounded-2xl p-6 border border-zinc-800 hover:bg-zinc-900/50 transition-all">
                        <h4 className="text-zinc-200 font-bold uppercase tracking-widest text-sm mb-3 group-hover:text-blue-500 transition-colors">
                          Binding Vows
                        </h4>
                        <p className="text-zinc-500 text-xs leading-relaxed">
                          Binding Vows are optional high-risk, high-reward modifiers. Draft the
                          Binding Vow special power to unlock the Vow Pact slot. For example, "Life
                          Gamble" drops Durability to 1 but doubles Strength, Speed and Body. The
                          pact slot itself adds no score; it only modifies your stats.
                        </p>
                      </div>

                      <div className="group bg-zinc-900/30 rounded-2xl p-6 border border-zinc-800 hover:bg-zinc-900/50 transition-all">
                        <h4 className="text-zinc-200 font-bold uppercase tracking-widest text-sm mb-3 group-hover:text-green-500 transition-colors">
                          Synergies
                        </h4>
                        <p className="text-zinc-500 text-xs leading-relaxed">
                          Certain combinations of entities grant bonus stats. For example, "The
                          Honored One" requires Gojo Satoru + Limitless + Six Eyes and grants +22
                          Speed, +12 CE and +12 Battle IQ. Some synergies are public and listed in
                          the Known Bonds tab, while others are secret and must be discovered
                          through experimentation. Every required entity must be in your own draft.
                        </p>
                      </div>
                    </div>
                  </section>

                  <section className="bg-red-950/10 border border-red-900/20 rounded-2xl p-8 relative overflow-hidden">
                    <div className="absolute top-0 right-0 opacity-5 -mr-12 -mt-12 scale-150 rotate-12 pointer-events-none">
                      <Shield size={200} />
                    </div>
                    <div className="flex items-center gap-4 mb-6">
                      <div className="w-14 h-14 bg-zinc-950 rounded border border-zinc-800 flex items-center justify-center shrink-0">
                        <Ban className="text-red-500" size={32} />
                      </div>
                      <div>
                        <h3 className="text-xl font-black text-white uppercase font-display leading-none">
                          Heavenly Restriction
                        </h3>
                        <p className="text-red-500/70 font-mono text-[10px] uppercase tracking-widest mt-2">
                          Special Modification Protocol
                        </p>
                      </div>
                    </div>
                    <div className="grid md:grid-cols-2 gap-8 relative z-10">
                      <div>
                        <span className="text-xs font-bold text-zinc-300 uppercase tracking-widest block mb-2">
                          Zero Cursed Energy (Toji/Maki or Heavenly Restriction)
                        </span>
                        <p className="text-zinc-500 text-xs leading-relaxed">
                          Triggered by drafting Toji Fushiguro or Maki Zenin in the Body slot, or
                          the Heavenly Restriction special power. CE, CT and Domain Expansion score
                          0. Speed, Durability and Battle IQ gain +25, and Durability gains another
                          +35 if any opponent has a Domain Expansion. This makes them strong
                          counters to domain-heavy builds.
                        </p>
                      </div>
                      <div>
                        <span className="text-xs font-bold text-zinc-300 uppercase tracking-widest block mb-2">
                          Heavenly Pact & Simple Territory (Binding Vows)
                        </span>
                        <p className="text-zinc-500 text-xs leading-relaxed">
                          Heavenly Pact sets CE, CT and Domain Expansion to 0 and adds +40 to
                          Strength, Speed, Durability and Body (+15 if already Heavenly
                          Restriction). Simple Territory nullifies your Domain Expansion and adds
                          +20 Durability when an opponent has a Domain Expansion.
                        </p>
                      </div>
                    </div>
                  </section>

                  <section>
                    <h3 className="text-2xl font-black text-white uppercase font-display mb-8 flex items-center gap-3">
                      <FastForward className="text-green-500" /> Winning Strategy
                    </h3>
                    <div className="bg-zinc-900/50 rounded-xl p-6 border border-zinc-800">
                      <ul className="text-zinc-400 text-xs space-y-3">
                        <li className="flex gap-3">
                          <span className="text-red-500 font-black">1.</span>
                          <span>
                            <strong className="text-white">Ban strategically:</strong> Remove
                            characters that counter your planned build or are essential to popular
                            synergies.
                          </span>
                        </li>
                        <li className="flex gap-3">
                          <span className="text-red-500 font-black">2.</span>
                          <span>
                            <strong className="text-white">Build synergies:</strong> Focus on
                            completing known pairings for massive stat bonuses rather than picking
                            individual strong entities.
                          </span>
                        </li>
                        <li className="flex gap-3">
                          <span className="text-red-500 font-black">3.</span>
                          <span>
                            <strong className="text-white">Balance your stats:</strong> Don't
                            neglect defense. A glass cannon build can be countered by high
                            Durability opponents.
                          </span>
                        </li>
                        <li className="flex gap-3">
                          <span className="text-red-500 font-black">4.</span>
                          <span>
                            <strong className="text-white">Consider Binding Vows:</strong> If you're
                            behind in certain stats, a Binding Vow can flip the matchup in your
                            favor.
                          </span>
                        </li>
                        <li className="flex gap-3">
                          <span className="text-red-500 font-black">5.</span>
                          <span>
                            <strong className="text-white">Watch for prerequisites:</strong> Some
                            abilities require specific other abilities (e.g., Limitless needs Six
                            Eyes). Plan accordingly.
                          </span>
                        </li>
                      </ul>
                    </div>
                  </section>
                </div>
              )}

              {activeTab === 'synergies' && (
                <div className="max-w-4xl mx-auto">
                  <div className="flex items-center gap-3 mb-10">
                    <Zap className="text-yellow-500" />
                    <div>
                      <h3 className="text-2xl font-black text-white uppercase font-display leading-none">
                        Known Pairings
                      </h3>
                      <p className="text-zinc-500 font-mono text-[10px] uppercase tracking-widest mt-1">
                        Confirmed Stat-Amplification Records
                      </p>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    {publicSynergies.map((p) => (
                      <div
                        key={p.id}
                        className="bg-zinc-900/40 border border-zinc-800 p-6 rounded-2xl group hover:border-yellow-900/50 transition-all"
                      >
                        <h4 className="text-white font-bold uppercase tracking-wider mb-2 font-display group-hover:text-yellow-500 transition-colors">
                          {p.name}
                        </h4>
                        <p className="text-zinc-500 text-[10px] uppercase mb-4 font-mono tracking-tighter leading-tight">
                          {p.description}
                        </p>

                        <div className="flex flex-wrap gap-2 mb-4">
                          {p.entities.map((eid) => {
                            const entity = characters.find((c) => c.id === eid);
                            return (
                              <span
                                key={eid}
                                className="px-2 py-1 bg-black/50 border border-zinc-800 rounded text-[9px] text-zinc-400 font-mono uppercase"
                              >
                                {entity?.name || eid}
                              </span>
                            );
                          })}
                        </div>

                        <div className="pt-4 border-t border-zinc-800/50 flex gap-4">
                          {Object.entries(p.bonusStats).map(([stat, val]) => (
                            <div key={stat} className="text-[10px] font-mono">
                              <span className="text-zinc-600 uppercase">
                                {statLabels[stat] || stat}:
                              </span>
                              <span className="text-yellow-500 ml-1">+{val}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-12 bg-zinc-900/20 border border-dashed border-zinc-800 p-8 rounded-2xl text-center">
                    <HelpCircle size={32} className="text-zinc-800 mx-auto mb-4" />
                    <h4 className="text-zinc-500 font-black uppercase text-xs tracking-widest">
                      Secret Synergies Exist
                    </h4>
                    <p className="text-zinc-700 text-[10px] font-mono uppercase max-w-sm mx-auto mt-2">
                      Numerous undocumented pairings exist within the system archives. Experiment
                      with character themes and lore connections to discover hidden power spikes.
                    </p>
                  </div>
                </div>
              )}

              {activeTab === 'stats' && (
                <div className="h-full flex flex-col">
                  {/* Search Bar */}
                  <div className="relative mb-8 max-w-xl mx-auto w-full shrink-0 flex flex-col gap-4">
                    <div className="relative w-full">
                      <Search
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500"
                        size={18}
                      />
                      <input
                        type="text"
                        placeholder="Search entities, techniques, or tools..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-full py-3 pl-12 pr-6 text-sm focus:border-red-500 outline-none transition-all placeholder:text-zinc-600 font-mono"
                      />
                    </div>
                    <div className="flex gap-4 justify-center">
                      <select
                        value={filterRarity}
                        onChange={(e) => setFilterRarity(e.target.value)}
                        className="bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-2 text-xs font-mono text-zinc-400 focus:border-red-500 outline-none"
                      >
                        <option value="All">All Rarities</option>
                        <option value="Calamity">Calamity</option>
                        <option value="Mythic">Mythic</option>
                        <option value="Legendary">Legendary</option>
                        <option value="Epic">Epic</option>
                        <option value="Rare">Rare</option>
                        <option value="Uncommon">Uncommon</option>
                        <option value="Common">Common</option>
                      </select>
                      <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        className="bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-2 text-xs font-mono text-zinc-400 focus:border-red-500 outline-none"
                      >
                        <option value="Default">Default Sort</option>
                        <option value="Rarity">Sort by Rarity (Calamity to Common)</option>
                        <option value="Alphabetical">Sort Alphabetical</option>
                      </select>
                    </div>
                  </div>

                  {/* Character Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pb-20">
                    {filteredCharacters.map((char) => (
                      <div
                        key={char.id}
                        className="bg-zinc-900/30 border border-zinc-900 p-4 rounded-xl hover:bg-zinc-900/50 transition-colors group flex flex-col"
                      >
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex-1">
                            <h4 className="text-white font-bold font-display uppercase tracking-wider text-sm line-clamp-1">
                              {char.name}
                            </h4>
                            <span className="text-[9px] font-mono font-black text-zinc-600 uppercase tracking-widest">
                              {categoryLabels[char.category] || char.category}
                            </span>
                          </div>
                          <span
                            className={`text-[9px] font-mono font-black uppercase px-2 py-0.5 border border-current rounded shrink-0 whitespace-nowrap ${getRarityColor(char.grade)}`}
                          >
                            {char.grade || 'Common'}
                          </span>
                        </div>

                        {char.category === 'character' && (char as any).stats ? (
                          <div className="grid grid-cols-3 gap-1.5 mt-2">
                            {Object.entries((char as any).stats).map(([stat, val]) => (
                              <div
                                key={stat}
                                className="bg-black/40 p-1 rounded border border-zinc-800/50"
                              >
                                <div className="text-[7px] font-mono text-zinc-500 uppercase leading-none mb-0.5">
                                  {statLabels[stat] || stat}
                                </div>
                                <div className="text-[10px] font-black text-zinc-100">
                                  {val as number}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (char as any).statValue ? (
                          <div className="bg-red-950/10 p-2 rounded border border-red-900/30 text-center mt-2">
                            <div className="text-[7px] font-mono text-red-500 uppercase mb-0.5">
                              Power Contribution
                            </div>
                            <div className="text-sm font-black text-red-100">
                              +{(char as any).statValue}
                            </div>
                          </div>
                        ) : null}

                        {char.loreDescription && (
                          <p className="mt-4 text-[9px] text-zinc-500 font-serif leading-relaxed italic border-t border-zinc-800/50 pt-3">
                            "{char.loreDescription}"
                          </p>
                        )}
                      </div>
                    ))}
                  </div>

                  {filteredCharacters.length === 0 && (
                    <div className="text-center py-20 flex-1 flex flex-col items-center justify-center">
                      <div className="text-zinc-800 text-5xl font-black mb-4 uppercase font-display">
                        No Access
                      </div>
                      <p className="text-zinc-600 font-mono text-[10px] uppercase tracking-[0.3em]">
                        Search term not found in archives.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'rarity' && (
                <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto pb-20">
                  {[
                    {
                      grade: 'Calamity',
                      color: 'bg-indigo-600 text-indigo-400',
                      desc: 'The top tier: Satoru Gojo, Ryomen Sukuna, Modulo Yuji, Dabura, and their peak techniques and domains. Non-zero stat values range from 95 to 120.',
                    },
                    {
                      grade: 'Mythic',
                      color: 'bg-red-600 text-red-500',
                      desc: "Elite characters such as Toji Fushiguro, plus high-end techniques, tools and powers like Rika, Ten Shadows, Sukuna's Fingers, Heavenly Restriction and Six Eyes. Non-zero stat values range from 96 to 120.",
                    },
                    {
                      grade: 'Legendary',
                      color: 'bg-yellow-600 text-yellow-500',
                      desc: 'Strong sorcerers and high-utility techniques, tools and powers. Non-zero stat values range from 48 to 120.',
                    },
                    {
                      grade: 'Epic',
                      color: 'bg-purple-600 text-purple-500',
                      desc: 'Mid-to-high-tier sorcerers, techniques and abilities. Non-zero stat values range from 48 to 120.',
                    },
                    {
                      grade: 'Rare',
                      color: 'bg-blue-600 text-blue-500',
                      desc: 'Standard sorcerers, techniques and reliable tools. Non-zero stat values range from 60 to 102.',
                    },
                    {
                      grade: 'Uncommon',
                      color: 'bg-zinc-400 text-zinc-400',
                      desc: 'Basic sorcery and tools. Non-zero stat values range from 48 to 102.',
                    },
                    {
                      grade: 'Common',
                      color: 'bg-zinc-600 text-zinc-600',
                      desc: 'Auxiliary managers and simple tools. Non-zero stat values range from 36 to 90.',
                    },
                  ].map((r) => (
                    <div
                      key={r.grade}
                      className="bg-zinc-900/50 p-6 rounded-2xl border border-zinc-800 relative overflow-hidden group"
                    >
                      <div
                        className={`absolute top-0 right-0 w-24 h-24 ${r.color.split(' ')[0]} blur-[80px] opacity-10 group-hover:opacity-30 transition-opacity`}
                      />
                      <span
                        className={`text-[10px] font-mono font-black uppercase tracking-[0.3em] px-3 py-1 border border-current rounded mb-4 inline-block ${r.color.split(' ')[1]}`}
                      >
                        Grade: {r.grade}
                      </span>
                      <p className="text-zinc-400 text-xs leading-relaxed">{r.desc}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-zinc-900 bg-zinc-950 text-center shrink-0">
              <p className="text-[10px] font-mono text-zinc-700 uppercase tracking-widest">
                Version 1.6.0 Archive Access Granted
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
