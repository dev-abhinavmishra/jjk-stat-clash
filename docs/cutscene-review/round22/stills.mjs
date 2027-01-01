// Round 22 stills: deterministic frames of the landing → game transition.
//
// Freezes the transition at chosen times by holding the cover timer (--freeze nav)
// or the reveal-finish timer (--freeze reveal) through an init-script override,
// then scrubs all CSS animations to the exact time and captures through CDP.
// A normal (unfrozen) run captures the settled game page.
//
// Usage:
//   node stills.mjs --base http://127.0.0.1:4176 --viewport 1440x900 --freeze nav --times 140,205 --outDir stills --prefix 1440
//   node stills.mjs --base http://127.0.0.1:4176 --viewport 1440x900 --freeze reveal --times 70,150 --outDir stills --prefix 1440
//   node stills.mjs --base http://127.0.0.1:4176 --viewport 1440x900 --freeze none --outDir stills --prefix 1440 --suffix game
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
const base = args.base || 'http://127.0.0.1:4176';
const [width, height] = (args.viewport || '1440x900').split('x').map(Number);
const freeze = args.freeze || 'none'; // nav | reveal | none
const times = (args.times || '140,205').split(',').map(Number);
const outDir = args.outDir || 'stills';
const prefix = args.prefix || String(width);
const suffix = args.suffix || freeze;

// Keep in sync with src/utils/landingTransition.ts (slash cover 210 ms, reveal 230 ms).
const FREEZE_MS = freeze === 'nav' ? 210 : freeze === 'reveal' ? 230 : 0;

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
  reducedMotion: 'no-preference',
});
await context.addInitScript((freezeMs) => {
  try {
    Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 4 });
    Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 });
  } catch {}
  const realSetTimeout = window.setTimeout.bind(window);
  const state = { freezeMs, armed: false };
  window.addEventListener(
    'click',
    () => {
      if (state.freezeMs) state.armed = true;
    },
    true
  );
  window.setTimeout = function (fn, ms, ...rest) {
    if (state.armed && Number(ms) === state.freezeMs) return 0;
    return realSetTimeout(fn, ms, ...rest);
  };
}, FREEZE_MS);
const page = await context.newPage();
const cdp = await context.newCDPSession(page);

mkdirSync(outDir, { recursive: true });

await page.goto(`${base}/`, { waitUntil: 'load' });
await page.waitForSelector('button:has-text("Start Playing")', { state: 'visible', timeout: 15000 });
await page.waitForTimeout(2600);
await page.locator('button:has-text("Start Playing")').click();

if (freeze === 'nav') {
  await page.waitForSelector('.lt-root[data-lt-phase="cover"]', { timeout: 4000 });
  await page.waitForTimeout(400);
  for (const t of times) {
    const info = await page.evaluate((time) => {
      let n = 0;
      document.getAnimations().forEach((a) => {
        try {
          a.pause();
          a.currentTime = time;
          n++;
        } catch {}
      });
      return { animations: n, phase: document.querySelector('.lt-root')?.getAttribute('data-lt-phase') };
    }, t);
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
    const file = `${outDir}/${prefix}-${suffix}-${t}ms.png`;
    writeFileSync(file, Buffer.from(data, 'base64'));
    console.log(`wrote ${file} ${JSON.stringify(info)}`);
  }
} else if (freeze === 'reveal') {
  await page.waitForSelector('.lt-root[data-lt-phase="reveal"]', { timeout: 6000 });
  await page.waitForTimeout(400);
  for (const t of times) {
    const info = await page.evaluate((time) => {
      let n = 0;
      document.getAnimations().forEach((a) => {
        try {
          a.pause();
          a.currentTime = time;
          n++;
        } catch {}
      });
      return { animations: n, phase: document.querySelector('.lt-root')?.getAttribute('data-lt-phase') };
    }, t);
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
    const file = `${outDir}/${prefix}-${suffix}-${t}ms.png`;
    writeFileSync(file, Buffer.from(data, 'base64'));
    console.log(`wrote ${file} ${JSON.stringify(info)}`);
  }
} else {
  await page.waitForFunction(
    () =>
      !document.querySelector('.lt-root') &&
      location.pathname.startsWith('/play') &&
      !!document.querySelector('[data-landing-arrival]'),
    null,
    { timeout: 8000, polling: 16 }
  );
  await page.waitForTimeout(350);
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
  const file = `${outDir}/${prefix}-${suffix}.png`;
  writeFileSync(file, Buffer.from(data, 'base64'));
  console.log(`wrote ${file}`);
}
await browser.close();
