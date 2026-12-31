<div align="center">

# ⚔️ JJK Stat Clash

**Draft your ultimate Jujutsu Kaisen sorcerer and clash against friends.**

A stat-drafting battle game featuring 80+ characters, techniques, tools, and domains from the Jujutsu Kaisen universe.

![JJK Stat Clash](public/clash.gif)

[![MIT License](https://img.shields.io/badge/license-MIT-red.svg)](LICENSE)
[![Built with Vite](https://img.shields.io/badge/built%20with-Vite-646CFF.svg)](https://vitejs.dev)
[![React 19](https://img.shields.io/badge/React-19-61DAFB.svg)](https://react.dev)

</div>

---

## 🎮 How It Works

JJK Stat Clash is a local multiplayer drafting game where 2–8 players build their ideal sorcerer by filling **12 required stat slots** (plus an optional Vow Pact), then clash to see whose build is stronger.

### Game Phases

| Phase              | Description                                                                                                                                                   |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **🚫 Ban Phase**   | Each player bans 2 entities by default from the global pool (Local custom rules allow 1–3; Bot and Online use 2)                                            |
| **📋 Draft Phase** | Players fill 12 required slots: six Character stat slots (Strength, Speed, Durability, CE, Body, IQ), Cursed Technique, Tool, 2 Special Powers, Shikigami, and Domain Expansion. An optional Vow Pact unlocks with the Binding Vow special power |
| **⚡ Clash**       | Stats are compared head-to-head with synergy bonuses, Black Flash crits, Binding Vow modifiers, and Heavenly Restriction interactions; the highest total score wins (ties are draws) |

### Game Modes

- **Normal Protocol** — Free selection from the entity database
- **Gamble Mode (Cursed Lottery)** — Roll for random entities with a limited number of spins and lucky rolls

---

## ✨ Features

- **100+ entities** — Characters, Cursed Techniques, Domain Expansions, Tools, Shikigami, and Special Powers
- **Rarity system** — Common → Uncommon → Rare → Epic → Legendary → Mythic → Calamity
- **Synergy pairings** — Draft entities from the same lore lineage for stat bonuses (e.g., Gojo + Limitless + Six Eyes)
- **Secret synergies** — Hidden pairings that grant massive bonuses when discovered
- **Binding Vows** — Optional risk/reward modifiers (e.g., Life Gamble: 1 Durability, 2× Strength/Speed/Body)
- **Black Flash** — Random critical hits that multiply one stat's final total by 2.5× (physical stats have higher trigger odds)
- **Heavenly Restriction** — Zero CE/CT/DE; +25 Speed/Durability/Battle IQ and +35 Durability vs. Domain Expansion users
- **Domain Refinement** — Domain Expansion gains a one-time hidden bonus of floor(10% of IQ + 5% of CE)
- **Match history** — Series tracking with win counters across multiple rounds
- **Post-clash analysis** — Sorcerer grade evaluations, round ledger, and match highlights after every clash
- **Cinematic transitions** — Full-screen phase transitions with kanji animations
- **2–8 players** — Add or remove challengers dynamically
- **Timer auto-pick** — Optional turn timer auto-picks for the active player when time runs out

---

## 🛠️ Tech Stack

| Technology                                   | Purpose                  |
| -------------------------------------------- | ------------------------ |
| [React 19](https://react.dev)                | UI framework             |
| [TypeScript](https://www.typescriptlang.org) | Type safety              |
| [Vite](https://vitejs.dev)                   | Build tool & dev server  |
| [Tailwind CSS v4](https://tailwindcss.com)   | Utility-first styling    |
| [Motion](https://motion.dev) (Framer Motion) | Animations & transitions |
| [Lucide React](https://lucide.dev)           | Icon library             |

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org) ≥ 20

### Installation

```bash
# Clone the repository
git clone https://github.com/website-deployer/jjk-stat-clash.git
cd jjk-stat-clash

# Install dependencies
npm install

# Start the development server
npm run dev
```

The app will be available at **http://localhost:3000**

### Build for Production

```bash
npm run build
npm run preview
```

### Online Multiplayer Server

Online play connects to a PartyKit server. Set the Vite build variable `VITE_PARTYKIT_HOST` to the server host, without `ws://` or `https://`.

```bash
# Local development (with `npm run party` running)
VITE_PARTYKIT_HOST=localhost:1999

# Production build on Vercel
VITE_PARTYKIT_HOST=jjk-stat-clash.website-deployer.partykit.dev
```

If `VITE_PARTYKIT_HOST` is not set, non-local builds use `jjk-stat-clash.website-deployer.partykit.dev` and localhost uses `localhost:1999`. Rebuild or redeploy the frontend after changing the variable. See [`.env.example`](.env.example).

---

## 📁 Project Structure

```
jjk-stat-clash/
├── public/
│   ├── clash.gif          # Demo animation
│   └── favicon.svg        # App favicon
├── src/
│   ├── components/
│   │   ├── ClashRow.tsx              # Individual stat comparison row
│   │   ├── Comparison.tsx            # Full clash results view
│   │   ├── CursedConvergenceTransition.tsx  # Clash transition animation
│   │   ├── ErrorBoundary.tsx         # Error fallback UI
│   │   ├── HelpPage.tsx              # System archives / help modal
│   │   ├── PhaseTransition.tsx       # Phase change animations
│   │   └── PlayerCard.tsx            # Draft card with searchable selects
│   ├── data/
│   │   └── characters.ts            # Entity database & synergy pairings
│   ├── App.tsx                       # Main application
│   ├── index.css                     # Global styles & Tailwind config
│   └── main.tsx                      # Entry point
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## 🎯 Game Mechanics Reference

<details>
<summary><strong>Stat Categories (12 Slots + Optional Vow Pact)</strong></summary>

| Slot              | Category        | Source           |
| ----------------- | --------------- | ---------------- |
| Strength          | Character stat  | Character        |
| Speed             | Character stat  | Character        |
| Durability        | Character stat  | Character        |
| Cursed Energy     | Character stat  | Character        |
| Body              | Character stat  | Character        |
| Battle IQ         | Character stat  | Character        |
| Cursed Technique  | Technique power | Cursed Technique |
| Cursed Tool       | Tool power      | Tool             |
| Shikigami         | Summon power    | Shikigami        |
| Domain Expansion  | Domain power    | Domain Expansion |
| Special Power 1   | Ability power   | Special Power    |
| Special Power 2   | Ability power   | Special Power    |
| Vow Pact (optional) | Binding Vow modifier | Binding Vow special power unlocks it; adds no score |

</details>

<details>
<summary><strong>Rarity Tiers</strong></summary>

| Grade     | Tier | Non-zero Stat Range |
| --------- | ---- | ------------------- |
| Calamity  | EX   | 95–120              |
| Mythic    | S    | 96–120              |
| Legendary | A    | 48–120              |
| Epic      | B    | 48–120              |
| Rare      | C    | 60–102              |
| Uncommon  | D    | 48–102              |
| Common    | E    | 36–90               |

</details>

<details>
<summary><strong>Special Mechanics</strong></summary>

- **Black Flash** — 2.5× multiplier on a stat's final total (rare chance; physical stats have higher odds, boosted by Body stat; the Black Flash special power raises the base to 8% and guarantees at least one Black Flash per clash)
- **Domain Refinement** — 10% of IQ + 5% of CE added once as a hidden bonus to Domain Expansion (rounded down)
- **Heavenly Restriction** — CE/CT/DE forced to 0, +25 to Speed/Durability/IQ, +35 Durability vs. DE users
- **Binding Vows** — 8 different vows with unique risk/reward tradeoffs
- **Synergy Bonuses** — 16 public pairings + 7 secret pairings (23 total) with massive stat bonuses

</details>

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).

**Disclaimer:** Jujutsu Kaisen is created by Gege Akutami. This is a fan project and is not affiliated with or endorsed by Shueisha, MAPPA, or any official Jujutsu Kaisen entities. All character names and references are used under fair use for fan-made, non-commercial purposes.
