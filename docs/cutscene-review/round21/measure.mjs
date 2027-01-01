// Round 21 frame-measurement harness.
// Runs one full local match in headless Chromium (software WebGL) and records
// rAF frame gaps for the clip cutscene, Black Flash, phase transitions,
// face-off, domain and winner. Also checks Short / Off modes.
//
// Usage:
//   node measure.mjs --base http://127.0.0.1:4174 --viewport 1440x900 --mode full --out before-1440.json
//   node measure.mjs --base http://127.0.0.1:4174 --viewport 1440x900 --mode short --out short-1440.json
//   node measure.mjs --base http://127.0.0.1:4174 --viewport 1440x900 --mode off --out off-1440.json
//   node measure.mjs --base http://127.0.0.1:4174 --viewport 1440x900 --mode full --stills /path/dir --out stills.json
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';

const require = createRequire(
  process.env.PW_CORE_PATH ||
    '/workspace/homes/abe49b1a209a0c470556a554/.npm/_npx/01413e48729762bd/node_modules/'
);
const { chromium } = require('playwright-core');

const args = Object.fromEntries(
  process.argv
    .slice(2)
    .map((a, i, all) => (a.startsWith('--') ? [a.slice(2), all[i + 1]] : null))
    .filter(Boolean)
);
const base = args.base || 'http://127.0.0.1:4174';
const [width, height] = (args.viewport || '1440x900').split('x').map(Number);
const mode = args.mode || 'full';
const out = args.out || `/tmp/r21/out-${mode}-${width}.json`;
const stillsDir = args.stills || '';
const headless = args.headed !== '1';
// Simulate a modest 4-core / 8 GB laptop (the headless VM reports 2 cores,
// which would force the low-end tier on every run and hide the desktop path).
const HOSTILE = args.lowend === '1';

function savedDrafts() {
  const p0 = {
    playerName: 'SATORU',
    strength: 'gojo',
    speed: 'yuji',
    durability: 'maki',
    ce: 'yuta',
    ct: 'limitless',
    body: 'toji',
    tool: 'inverted-spear',
    specialPower1: 'six-eyes',
    specialPower2: 'black-flash',
    shikigami: 'mahoraga',
    domainExpansion: 'unlimited-void',
    iq: 'kenjaku',
    bindingVow: null,
  };
  const p1 = {
    playerName: 'RYOMEN',
    strength: 'sukuna',
    speed: 'yuki',
    durability: 'todo',
    ce: 'geto',
    ct: 'shrine',
    body: 'panda',
    tool: 'kamutoke',
    specialPower1: 'rct',
    specialPower2: 'maximum-output',
    shikigami: 'nue',
    domainExpansion: 'malevolent-shrine',
    iq: 'megumi',
    bindingVow: null,
  };
  return [
    {
      id: 'r21',
      name: 'R21 SATORU vs RYOMEN',
      timestamp: '2027-01-01T00:00:00.000Z',
      draft: p0,
      players: [p0, p1],
      bans: [
        ['nobara', 'toge'],
        ['junpei', 'miwa'],
      ],
    },
  ];
}

const browser = await chromium.launch({
  headless,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'],
});
const context = await browser.newContext({
  viewport: { width, height },
  deviceScaleFactor: 1,
  reducedMotion: 'no-preference',
});
await context.addInitScript(
  ({ mode, drafts, hostile }) => {
    try {
      localStorage.setItem('jjk.cutscenes.mode', mode);
      localStorage.removeItem('jjk.cutscenes.seen');
      localStorage.setItem('jjk-saved-drafts', JSON.stringify(drafts));
      localStorage.setItem('jjk-clash-renderer', 'clips');
    } catch {}
    try {
      if (!hostile) {
        Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 4 });
        Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 });
      }
    } catch {}
    const R = (window.__r21 = {
      start: performance.now(),
      frames: [],
      events: [],
      last: {},
    });
    const loop = (now) => {
      R.frames.push(Math.round(now * 10) / 10);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    const sels = {
      ph: '.ph-root',
      fo: '.fo-root',
      dm: '.dm-root',
      wr: '.wr-root',
      bf: '.bf-root',
      cc: '.cc-root',
      cd: '.cd-root',
      cs: '.cs-root',
      phaseHint: '[data-testid="phase-loading"]',
      loader: '[data-testid="cutscene-loading"]',
      spinner: '.animate-spin',
      wipe: '.cutscene-wipe',
      legacy: '.cs-legacy',
    };
    const desc = (el) =>
      el
        ? [
            String(el.className || '')
              .replace(/\s+/g, ' ')
              .trim(),
            el.getAttribute('data-clash-clips') || '',
            el.getAttribute('data-clash-clip-shot') || '',
            el.getAttribute('data-clash-duel-gate') || '',
            el.getAttribute('data-clash-renderer') || '',
            el.getAttribute('data-phase') || '',
            el.getAttribute('data-beat') || '',
            el.getAttribute('aria-label') || '',
          ].join('|')
        : '';
    const scan = () => {
      const now = Math.round((performance.now() - R.start) * 10) / 10;
      for (const [k, sel] of Object.entries(sels)) {
        const list = document.querySelectorAll(sel);
        let v = '';
        if (list.length === 1) v = desc(list[0]);
        else if (list.length > 1) v = list.length + 'x ' + [...list].map(desc).join(' || ');
        if (k === 'spinner' || k === 'wipe' || k === 'phaseHint' || k === 'loader' || k === 'legacy') {
          v = String(list.length);
        }
        if (R.last[k] !== v) {
          R.last[k] = v;
          R.events.push({ t: now, k, v });
        }
      }
    };
    const boot = () => {
      scan();
      new MutationObserver(scan).observe(document.documentElement, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: [
          'class',
          'data-clash-clips',
          'data-clash-clip-shot',
          'data-clash-clip-beat',
          'data-clash-duel-gate',
          'data-clash-renderer',
          'data-phase',
          'data-beat',
          'aria-label',
          'data-testid',
        ],
      });
      setInterval(scan, 100);
    };
    if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', boot);
    else boot();
  },
  { mode, drafts: savedDrafts(), hostile: HOSTILE }
);

const page = await context.newPage();
const cdpShot = await context.newCDPSession(page);
const consoleErrors = [];
const pageErrors = [];
const failedRequests = [];
page.on('console', (m) => {
  if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 300));
});
page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));
page.on('requestfailed', (r) => failedRequests.push(r.url().slice(-80) + ' ' + (r.failure()?.errorText || '')));

const marks = [];
const mark = (name) => {
  marks.push({ t: Date.now(), name });
  console.error('[mark]', name, new Date().toISOString().slice(11, 19));
};
page.on('crash', () => console.error('[page crash]'));
browser.on('disconnected', () => console.error('[browser disconnected]'));
const clickText = async (text, opts = {}) => {
  const loc = page.getByRole('button', { name: text, exact: opts.exact ?? false }).first();
  await loc.waitFor({ state: 'visible', timeout: opts.timeout ?? 30000 });
  // DOM click: React's synthetic handler runs even while a modal fade-out still covers the button.
  await loc.evaluate((el) => el.click());
  await page.waitForTimeout(60);
};
const waitGone = async (sel, timeout = 30000) => {
  await page.waitForFunction((s) => !document.querySelector(s), sel, { timeout, polling: 50 });
};
const waitSel = async (sel, timeout = 30000) => {
  await page.waitForSelector(sel, { timeout, state: 'attached' });
};
const shot = async (name) => {
  if (!stillsDir) return;
  mkdirSync(stillsDir, { recursive: true });
  // CDP capture: page.screenshot waits for document.fonts.ready, which hangs
  // when the Google Fonts import cannot resolve in the sandbox.
  const { data } = await cdpShot.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`${stillsDir}/${name}.png`, Buffer.from(data, 'base64'));
};

try {
  mark('goto');
  await page.goto(`${base}/play`, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await clickText('Load Saved Draft', { timeout: 30000, force: true });
  await page.getByRole('button', { name: 'Load', exact: true }).first().evaluate((el) => el.click());
  await page.getByText('Saved Drafts', { exact: true }).first().waitFor({ state: 'hidden', timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(150);
  mark('start-standard');
  // Standard Protocol -> sealing phase transition.
  await clickText('Standard Protocol', { force: true });
  await waitSel('.ph-root', 15000).catch(() => {});
  await waitGone('.ph-root', 20000).catch(() => {});
  await page.getByText('Ban Phase').first().waitFor({ timeout: 15000 });
  mark('banning');
  await clickText('Begin Draft', { exact: true, force: true });
  await waitSel('.ph-root', 15000).catch(() => {});
  await waitGone('.ph-root', 20000).catch(() => {});
  await clickText('Clash!', { exact: true, timeout: 20000, force: true });
  mark('clash-confirm');
  await clickText('Yes, Clash!', { exact: true, timeout: 10000, force: true });
  mark('clash-start');
  if (mode === 'off') {
    await clickText('Initiate Expansion', { exact: true, timeout: 20000, force: true });
    mark('comparison');
    await clickText('Yes, Expand!', { exact: true, timeout: 10000, force: true });
    mark('expand');
    await waitSel('.fo-root', 8000).catch(() => {});
    if (stillsDir) await shot(`${width}-06-faceoff`);
    for (const [sel, name, extraSel] of [
      ['.wr-root', `${width}-09-winner`, '.wr-winner, .wr-crest'],
    ]) {
      await waitSel(sel, 60000).catch(() => {});
      if (stillsDir) {
        await page.waitForSelector(extraSel, { timeout: 12000, state: 'attached' }).catch(() => {});
        await page.waitForTimeout(120);
        await shot(name);
      }
    }
  } else {
    // Clip cutscene: wait through the gate, then comparison.
    await waitSel('.cd-root', 15000).catch(() => {});
    await page
      .waitForFunction(
        () => {
          const cc = document.querySelector('.cc-root');
          const cd = document.querySelector('.cd-root');
          if (cc && cc.getAttribute('data-clash-clips') === 'playing') return true;
          if (cd && cd.getAttribute('data-clash-renderer') === '3d') return true;
          if (!cd) return true;
          return false;
        },
        null,
        { timeout: 60000, polling: 20 }
      )
      .catch(() => {});
    mark('clip-playing');
    if (stillsDir) {
      // Capture representative shots while the clip plays (separate from the measured run).
      const targets =
        mode === 'short'
          ? [
              ['clash-start-faceoff', '02-clip-faceoff', 700],
              ['red-slash-2', '03-clip-redslash', 700],
              ['impact-flash', '04-clip-impact', 700],
              ['purple-domain-2', '05-clip-void', 700],
              ['domain-clash-shrine', '06-clip-shrine', 700],
              ['domain-clash-end', '07-clip-end', 500],
            ]
          : [
              ['clash-start-open', '01-clip-open', 250],
              ['clash-start-faceoff', '02-clip-faceoff', 250],
              ['red-slash-2', '03-clip-redslash', 250],
              ['street-1', '04-clip-street', 250],
              ['impact-flash', '05-clip-impact', 250],
              ['purple-domain-1', '06-clip-void', 250],
              ['domain-clash-shrine', '07-clip-shrine', 250],
              ['domain-clash-hollow', '08-clip-purple', 250],
              ['domain-clash-end', '09-clip-end', 250],
            ];
      for (const [id, name, delay] of targets) {
        const ok = await page
          .waitForFunction(
            (sid) => {
              const cc = document.querySelector('.cc-root');
              return cc && cc.getAttribute('data-clash-clip-shot') === sid;
            },
            id,
            { timeout: 7000, polling: 50 }
          )
          .then(() => true)
          .catch(() => false);
        if (ok) {
          await page.waitForTimeout(delay);
          await shot(`${width}-${name}`);
        }
      }
    }
    // Wait for the clip to finish. If the clip player errors out and the gate
    // swaps to another renderer (the old fallback bug), press Escape to skip
    // the gate so the rest of the match can still be measured.
    let gateOutcome = 'complete';
    for (let i = 0; i < 700; i++) {
      const st = await page.evaluate(() => {
        const cc = document.querySelector('.cc-root');
        const cd = document.querySelector('.cd-root');
        return {
          cc: cc ? cc.getAttribute('data-clash-clips') || 'x' : 'none',
          cd: cd ? cd.getAttribute('data-clash-renderer') || 'x' : 'none',
          gate: !!cd,
        };
      });
      if (!st.gate) break;
      if (st.cc === 'none' && st.cd === 'clips' && i > 5) {
        // Clip root unmounted while the gate is still on screen, or renderer not set yet.
      }
      if (st.cc === 'none' && st.cd !== 'clips' && st.cd !== 'x') {
        gateOutcome = `fallback-${st.cd}`;
        mark('clip-failed-to-' + st.cd);
        await page.keyboard.press('Escape');
        await waitGone('.cd-root', 5000).catch(() => {});
        break;
      }
      if (i > 550) {
        gateOutcome = 'timeout-skip';
        await page.keyboard.press('Escape');
        await waitGone('.cd-root', 5000).catch(() => {});
        break;
      }
      await page.waitForTimeout(100);
    }
    mark('clip-done:' + gateOutcome);
    await waitGone('.cd-root', 5000).catch(() => {});
    await clickText('Initiate Expansion', { exact: true, timeout: 30000, force: true });
    await clickText('Yes, Expand!', { exact: true, timeout: 10000, force: true });
    mark('expand');
    await waitSel('.fo-root', 15000).catch(() => {});
    if (stillsDir) {
      await page
        .waitForFunction(() => !!document.querySelector('.fo-clash'), null, {
          timeout: 15000,
          polling: 30,
        })
        .catch(() => {});
      await shot(`${width}-06-faceoff`);
    }
    await waitGone('.fo-root', 30000);
    mark('faceoff-done');
    // Rows run; capture BF / domain / winner stills and wait for the match end.
    for (const [sel, name, extraSel] of [
      ['.bf-root', `${width}-07-blackflash`, '.bf-title, .bf-impact'],
      ['.dm-root', `${width}-08-domain`, '.dm-root .dm-title-block, .dm-root .dm-lockup, .dm-root .dm-crest'],
      ['.wr-root', `${width}-09-winner`, '.wr-winner, .wr-crest'],
    ]) {
      await waitSel(sel, 60000).catch(() => {});
      if (stillsDir) {
        await page.waitForSelector(extraSel, { timeout: 12000, state: 'attached' }).catch(() => {});
        await page.waitForTimeout(120);
        await shot(name);
      }
    }
  }
  // Wait for the match to finish (winner banner or New Matchup button).
  await page.getByText('WINNER!', { exact: false }).first().waitFor({ timeout: 90000 }).catch(() => {});
  await page.waitForTimeout(600);
  mark('match-end');
} catch (err) {
  mark('error');
  console.error('FLOW ERROR:', String(err).slice(0, 500));
  try {
    await page.screenshot({ path: `/tmp/r21/error-${mode}-${width}.png` });
  } catch {}
}

const data = await page.evaluate(() => {
  const R = window.__r21;
  const loadedClips = [...document.querySelectorAll('video')].map((v) => ({
    src: (v.currentSrc || v.src || '').split('/').pop(),
    readyState: v.readyState,
    paused: v.paused,
  }));
  const resources = performance
    .getEntriesByType('resource')
    .filter((r) => /\.mp4(\?|$)/.test(r.name))
    .map((r) => ({
      name: r.name.split('/').pop().slice(0, 48),
      ms: Math.round(r.duration),
      bytes: r.transferSize,
      start: Math.round(r.startTime),
    }));
  return {
    frames: R.frames,
    events: R.events,
    start: R.start,
    now: performance.now(),
    loadedClips,
    resources,
    bodyTail: document.body.innerText.slice(-160),
  };
});

function metrics(frames, start, end) {
  const f = frames.filter((t) => t >= start && t <= end);
  if (f.length < 2) return { frames: f.length, durationMs: Math.round(end - start) };
  const gaps = [];
  for (let i = 1; i < f.length; i++) gaps.push(f[i] - f[i - 1]);
  const sorted = [...gaps].sort((a, b) => a - b);
  const p = (q) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))];
  const sum = gaps.reduce((a, b) => a + b, 0);
  const span = f[f.length - 1] - f[0];
  return {
    frames: f.length,
    durationMs: Math.round(end - start),
    spanMs: Math.round(span),
    avgFps: +(1000 / (sum / gaps.length)).toFixed(1),
    avgGapMs: +(sum / gaps.length).toFixed(1),
    medianGapMs: +p(0.5).toFixed(1),
    p95GapMs: +p(0.95).toFixed(1),
    longestStallMs: +Math.max(...gaps).toFixed(1),
    gapsOver50: gaps.filter((g) => g > 50).length,
    gapsOver100: gaps.filter((g) => g > 100).length,
  };
}

// Build root visibility intervals from events.
function intervals(events, key) {
  const list = [];
  let open = null;
  for (const e of events) {
    if (e.k !== key) continue;
    const present = e.v !== '' && e.v !== '0';
    if (present && !open) open = { start: e.t, end: null, values: [e.v] };
    else if (present && open) open.values.push(e.v);
    else if (!present && open) {
      open.end = e.t;
      list.push(open);
      open = null;
    }
  }
  if (open) list.push({ ...open, end: events[events.length - 1]?.t ?? open.start });
  return list;
}

const ev = data.events;
const targets = {};
for (const key of ['ph', 'fo', 'dm', 'wr', 'bf']) {
  const list = intervals(ev, key);
  list.forEach((iv, i) => {
    const label = key === 'ph' ? (i === 0 ? 'phase-seal' : 'phase-draft') : key;
    targets[label] = {
      ...metrics(data.frames, iv.start, iv.end),
      windowMs: [iv.start, iv.end],
      rootValues: iv.values.slice(0, 6),
    };
  });
}
// cc: playing window
{
  let start = null;
  let end = null;
  let shotCount = 0;
  let lastV = '';
  for (const e of ev) {
    if (e.k !== 'cc') continue;
    const playing = e.v.includes('playing|');
    if (playing && start === null) start = e.t;
    if (start !== null && end === null) {
      if (!playing && e.t > start) {
        end = e.t;
        lastV = e.v;
      }
    }
    if (start !== null && playing) {
      const shot = e.v.split('|')[2];
      if (shot && shot !== lastV) {
        shotCount++;
        lastV = shot;
      }
    }
  }
  if (start !== null) {
    targets['clip'] = {
      ...metrics(data.frames, start, end ?? data.now),
      windowMs: [start, end ?? data.now],
      shotsSeen: shotCount,
      endState: lastV.slice(0, 60),
    };
  }
}
// per-shot metrics inside the clip playing window
{
  const shotSpans = [];
  let cur = null;
  let clipStart = null;
  for (const e of ev) {
    if (e.k !== 'cc') continue;
    const parts = e.v.split('|');
    const playing = parts[1] === 'playing';
    if (!playing) {
      if (cur) {
        shotSpans.push({ ...cur, end: e.t });
        cur = null;
      }
      if (clipStart !== null) clipStart = null;
      continue;
    }
    if (clipStart === null) clipStart = e.t;
    const shot = parts[2] || '?';
    if (!cur || cur.shot !== shot) {
      if (cur) shotSpans.push({ ...cur, end: e.t });
      cur = { shot, start: e.t };
    }
  }
  if (cur) shotSpans.push({ ...cur, end: data.now });
  targets.shots = shotSpans.map((s) => ({
    shot: s.shot,
    windowMs: [s.start, s.end],
    ...metrics(data.frames, s.start, s.end),
  }));
}
// cd gate window
for (const [i, iv] of intervals(ev, 'cd').entries()) {
  targets[`clash-gate${i ? '-' + i : ''}`] = {
    ...metrics(data.frames, iv.start, iv.end),
    windowMs: [iv.start, iv.end],
    rootValues: iv.values.slice(0, 4),
  };
}
// other signals
const signals = {};
for (const k of ['spinner', 'wipe', 'phaseHint', 'loader', 'legacy', 'cs']) {
  const es = ev.filter((e) => e.k === k);
  signals[k] = {
    events: es.length,
    nonZeroMs: es.filter((e) => e.v !== '0' && e.v !== '').length,
    sample: es.slice(0, 8).map((e) => ({ t: e.t, v: e.v.slice(0, 80) })),
  };
}
const phEvents = ev.filter((e) => e.k === 'ph').map((e) => ({ t: e.t, v: e.v.slice(0, 150) }));
const result = {
  base,
  viewport: `${width}x${height}`,
  mode,
  lowEndSimulated: HOSTILE,
  startedAt: new Date().toISOString(),
  marks: marks.map((m) => ({ name: m.name, t: m.t - marks[0].t })),
  targets,
  signals,
  phEvents,
  consoleErrors,
  pageErrors,
  failedRequests,
  loadedClips: data.loadedClips,
  clipResources: data.resources,
  totalFrames: data.frames.length,
  bodyTail: data.bodyTail,
  events: data.events,
};
writeFileSync(out, JSON.stringify(result, null, 2));
console.log(`WROTE ${out}`);
for (const [k, v] of Object.entries(targets)) {
  if (k === 'shots') continue;
  console.log(
    k.padEnd(14),
    `fps=${v.avgFps ?? '-'}`,
    `frames=${v.frames}`,
    `dur=${v.durationMs}ms`,
    `avg=${v.avgGapMs ?? '-'}ms`,
    `p95=${v.p95GapMs ?? '-'}ms`,
    `>50=${v.gapsOver50 ?? '-'}`,
    `>100=${v.gapsOver100 ?? '-'}`,
    `max=${v.longestStallMs ?? '-'}ms`
  );
}
if (targets.shots) {
  for (const s of targets.shots) {
    console.log(
      ('  shot ' + s.shot).padEnd(28),
      `fps=${s.avgFps ?? '-'}`,
      `dur=${s.durationMs}ms`,
      `>50=${s.gapsOver50 ?? '-'}`,
      `>100=${s.gapsOver100 ?? '-'}`,
      `max=${s.longestStallMs ?? '-'}ms`
    );
  }
}
console.log('signals', JSON.stringify(signals));
console.log('errors', JSON.stringify({ consoleErrors, pageErrors, failedRequests }));
await browser.close();
