// Round 22 frame-measurement harness: landing page Start Playing → game usable.
//
// Runs against a production build (`vite preview`) in headless Chromium.
// Measures click → game usable time, phase timestamps and rAF frame gaps at
// 1440x900 and 390x844. Also checks the reduced-motion / low-end fade path,
// direct /play links and Back to Home.
//
// Usage:
//   node measure.mjs --base http://127.0.0.1:4176 --viewport 1440x900 --out logs/after-1440.json
//   node measure.mjs --base http://127.0.0.1:4176 --viewport 390x844 --kind reduced --out logs/reduced-390.json
//   node measure.mjs --base http://127.0.0.1:4176 --viewport 1440x900 --kind lowend --out logs/lowend-1440.json
//   node measure.mjs --base http://127.0.0.1:4176 --viewport 1440x900 --kind direct --out logs/direct-1440.json
//   node measure.mjs --base http://127.0.0.1:4176 --viewport 1440x900 --kind back --out logs/back-1440.json
//   node measure.mjs --base http://127.0.0.1:4176 --viewport 1440x900 --cold 1 --out logs/cold-1440.json
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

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
const base = args.base || 'http://127.0.0.1:4176';
const [width, height] = (args.viewport || '1440x900').split('x').map(Number);
const kind = args.kind || 'full'; // full | reduced | lowend | direct | back
const cold = args.cold === '1';
const out = args.out || `logs/${kind}-${width}.json`;

function initScript(opts) {
  window.__r22 = (() => {
    const R = {
      start: performance.now(),
      frames: [],
      marks: [],
      clickT: null,
      usableT: null,
      usableInfo: null,
      click2T: null,
      usable2T: null,
      ltSeen: false,
      lastKey: '',
    };
    const now = () => Math.round(performance.now() * 10) / 10;
    const loop = (t) => {
      R.frames.push(Math.round(t * 10) / 10);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);

    window.addEventListener(
      'click',
      (e) => {
        const btn = e.target && e.target.closest && e.target.closest('button');
        if (!btn) return;
        const label = (btn.textContent || '').replace(/\s+/g, ' ').trim();
        if (/Start Playing/i.test(label)) {
          if (R.clickT === null) R.clickT = now();
          else if (R.click2T === null && R.usableT !== null) R.click2T = now();
        }
      },
      true
    );

    window.addEventListener(
      'pointerenter',
      () => {},
      true
    );

    const scan = () => {
      const root = document.querySelector('.lt-root');
      if (root) R.ltSeen = true;
      const phase = root ? root.getAttribute('data-lt-phase') : 'none';
      const mode = root ? root.getAttribute('data-lt-mode') : '';
      const game = document.querySelector('[data-landing-arrival]');
      const path = location.pathname;
      const key = [path, phase, mode, game ? 'game' : ''].join('|');
      if (key !== R.lastKey) {
        R.lastKey = key;
        R.marks.push({ t: now(), path, phase, mode, game: !!game });
      }
      const usableCheck = (targetField) => {
        if (!root && path.startsWith('/play') && game) {
          const btn = Array.from(document.querySelectorAll('button')).find((b) =>
            /Standard Protocol/i.test(b.textContent || '')
          );
          if (btn) {
            const r = btn.getBoundingClientRect();
            const el =
              r.width > 0 ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
            if (el && (el === btn || btn.contains(el))) {
              R[targetField] = now();
              R.usableInfo = {
                rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)],
                hit: (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 48),
              };
              return true;
            }
          }
        }
        return false;
      };
      if (R.clickT !== null && R.usableT === null) usableCheck('usableT');
      if (R.click2T !== null && R.usable2T === null) usableCheck('usable2T');
      requestAnimationFrame(scan);
    };
    requestAnimationFrame(scan);
    return R;
  })();
  // Optional test knobs.
  if (opts.reduced) {
    /* emulated through the browser context */
  }
  if (opts.back) {
    // Use the instant phase swap so the bottom navbar (Back to Home) is reached fast.
    try {
      localStorage.setItem('jjk.cutscenes.mode', 'off');
    } catch {}
  }
  if (opts.lowend) {
    try {
      Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 2 });
      Object.defineProperty(navigator, 'deviceMemory', { get: () => 2 });
    } catch {}
  } else {
    try {
      Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 4 });
      Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 });
    } catch {}
  }
}

const browser = await chromium.launch({
  args: [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--no-sandbox',
  ],
});
const context = await browser.newContext({
  viewport: { width, height },
  deviceScaleFactor: 1,
  reducedMotion: kind === 'reduced' ? 'reduce' : 'no-preference',
});
await context.addInitScript(initScript, {
  reduced: kind === 'reduced',
  lowend: kind === 'lowend',
  back: kind === 'back',
});
const page = await context.newPage();
const consoleErrors = [];
page.on('console', (m) => {
  if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 160));
});
page.on('pageerror', (e) => consoleErrors.push(String(e).slice(0, 160)));

const result = { kind, cold, viewport: `${width}x${height}`, base };

async function waitLandingReady() {
  await page.waitForSelector('button:has-text("Start Playing")', { state: 'visible', timeout: 15000 });
}

async function waitUsable(field = 'usableT', timeout = 8000) {
  await page.waitForFunction((f) => window.__r22 && window.__r22[f] !== null, field, {
    timeout,
    polling: 16,
  });
}

function summarize(R, t0, t1, marksFrom) {
  const frames = R.frames.filter((t) => t >= t0 - 20 && t <= t1 + 60);
  const gaps = [];
  for (let i = 1; i < frames.length; i++) gaps.push(frames[i] - frames[i - 1]);
  const sorted = [...gaps].sort((a, b) => a - b);
  const duration = Math.max(1, t1 - t0);
  const pct = (p) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] : 0);
  const rel = (t) => Math.round((t - t0) * 10) / 10;
  const marks = R.marks
    .filter((m) => m.t >= marksFrom)
    .map((m) => ({ ...m, dt: rel(m.t) }));
  return {
    frames: frames.length,
    durationMs: Math.round(duration),
    avgFps: Math.round((frames.length / duration) * 1000 * 10) / 10,
    avgGapMs: gaps.length ? Math.round((gaps.reduce((a, b) => a + b, 0) / gaps.length) * 10) / 10 : 0,
    medianGapMs: Math.round(pct(0.5) * 10) / 10,
    p95GapMs: Math.round(pct(0.95) * 10) / 10,
    longestGapMs: Math.round((sorted[sorted.length - 1] || 0) * 10) / 10,
    gapsOver50: gaps.filter((g) => g > 50).length,
    gapsOver100: gaps.filter((g) => g > 100).length,
    marks,
  };
}

try {
  if (kind === 'direct') {
    result.direct = {};
    for (const path of ['/play', '/play/local']) {
      await page.goto(`${base}${path}`, { waitUntil: 'load' });
      await page.waitForSelector('button:has-text("Standard Protocol")', { state: 'visible', timeout: 15000 });
      await page.waitForTimeout(1800);
      result.direct[path] = await page.evaluate(() => {
        const root = document.querySelector('[data-landing-arrival]');
        const btn = Array.from(document.querySelectorAll('button')).find((b) =>
          /Standard Protocol/i.test(b.textContent || '')
        );
        const title = document.querySelector('.text-7xl, [class*="text-[180px]"]');
        const style = title ? getComputedStyle(title) : null;
        return {
          path: location.pathname,
          ltSeen: !!(window.__r22 && window.__r22.ltSeen),
          ltMountedNow: !!document.querySelector('.lt-root'),
          landingArrivalAttr: root ? root.getAttribute('data-landing-arrival') : null,
          hasStandardButton: !!btn,
          titleTransform: style ? style.transform : null,
          titleOpacity: style ? style.opacity : null,
        };
      });
    }
  } else if (kind === 'back') {
    await page.goto(`${base}/`, { waitUntil: 'load' });
    await waitLandingReady();
    await page.waitForTimeout(2600);
    await page.locator('button:has-text("Start Playing")').click();
    await waitUsable('usableT');
    const firstUsable = await page.evaluate(() => window.__r22.usableT - window.__r22.clickT);
    // Open a mode so the bottom navbar (Back to Home = "Menu") is on screen.
    await page.locator('button:has-text("Standard Protocol")').click();
    const menu = page.locator('button:has-text("Menu")').first();
    await menu.waitFor({ state: 'visible', timeout: 10000 });
    await menu.click();
    await page.waitForFunction(() => location.pathname === '/', null, { timeout: 8000 });
    await waitLandingReady();
    await page.waitForTimeout(2600);
    await page.locator('button:has-text("Start Playing")').click();
    await waitUsable('usable2T');
    await page.waitForTimeout(200);
    const R = await page.evaluate(() => JSON.parse(JSON.stringify(window.__r22)));
    result.back = {
      firstUsableMs: Math.round(firstUsable * 10) / 10,
      secondUsableMs: Math.round((R.usable2T - R.click2T) * 10) / 10,
      path: await page.evaluate(() => location.pathname),
      secondOverlayGone: await page.evaluate(() => !document.querySelector('.lt-root')),
      secondGameReady: await page.evaluate(() => !!document.querySelector('[data-landing-arrival]')),
      backToHomeWorked: true,
    };
  } else {
    await page.goto(`${base}/`, { waitUntil: 'load' });
    await waitLandingReady();
    if (!cold) {
      // Typical visit: the idle preload has warmed the /play chunk before the click.
      await page.waitForTimeout(2600);
    }
    await page.locator('button:has-text("Start Playing")').click();
    await waitUsable('usableT');
    await page.waitForTimeout(450);
    const R = await page.evaluate(() => JSON.parse(JSON.stringify(window.__r22)));
    const summary = summarize(R, R.clickT, R.usableT, R.clickT - 5);
    result.clickToUsableMs = Math.round((R.usableT - R.clickT) * 10) / 10;
    result.clickAtMs = Math.round(R.clickT * 10) / 10;
    result.usableInfo = R.usableInfo;
    result.mode = R.marks.find((m) => m.phase !== 'none')?.mode || null;
    result.summary = summary;
    result.consoleErrors = consoleErrors.slice(0, 5);
  }
} catch (e) {
  result.error = String(e).slice(0, 300);
  try {
    result.debug = await page.evaluate(() => ({
      path: location.pathname,
      lt: document.querySelector('.lt-root')?.outerHTML.slice(0, 200) || null,
      r: window.__r22
        ? {
            clickT: window.__r22.clickT,
            usableT: window.__r22.usableT,
            marks: window.__r22.marks,
          }
        : null,
    }));
  } catch {}
}

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(result, null, 2));
console.log(`WROTE ${out}`);
console.log(
  kind === 'full' || kind === 'reduced' || kind === 'lowend'
    ? `${kind} ${width}x${height}: click→usable ${result.clickToUsableMs} ms, mode ${result.mode}, ` +
        `longest gap ${result.summary?.longestGapMs} ms, >50 ${result.summary?.gapsOver50}, >100 ${result.summary?.gapsOver100}, ` +
        `avgFps ${result.summary?.avgFps}${result.error ? ' ERROR ' + result.error : ''}`
    : `${kind} ${width}x${height}: ${JSON.stringify(result.direct || result.back || result.error)}`
);
await browser.close();
