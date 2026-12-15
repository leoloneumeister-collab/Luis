// Requires Playwright and a local server: node serve.mjs
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const paths = [...fs.readFileSync('dist/sitemap.xml', 'utf8').matchAll(/<loc>.*?<\\/loc>/g)]
  .map(([loc]) => new URL(loc.replace(/<\\/?loc>/g, '')).pathname);
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [320, 390, 768, 1440]) for (const scale of [1, 2]) {
      for (const reducedMotion of [false, true]) for (const javascriptEnabled of [false, true]) {
        const viewport = { width: Math.floor(width / scale), height: Math.floor(900 / scale) };
        const context = await browser.newContext({ viewport, reducedMotion: reducedMotion ? 'reduce' : 'no-preference', javaScriptEnabled });
        const page = await context.newPage();
        for (const path of paths) {
          const response = await page.goto('http://127.0.0.1:4321' + path);
          assert.equal(response.status(), 200, path);
          assert.equal(await page.locator('main h1').count(), 1, path);
          const initial = await page.evaluate(() => ({
            overflow: document.documentElement.scrollWidth > innerWidth + 1,
            jsClass: document.documentElement.classList.contains('js'),
            opening: document.querySelectorAll('.opening').length,
            firstOpacity: getComputedStyle(document.querySelector('.screen').firstElementChild).opacity,
            reduced: matchMedia('(prefers-reduced-motion: reduce)').matches
          }));
          assert.equal(initial.overflow, false, `${path} overflow at ${viewport.width}px`);
          assert.equal(initial.jsClass, javascriptEnabled, `${path} JS fallback`);
          assert.equal(initial.opening, path === '/' ? 1 : 0, `${path} opening screen`);
          assert.equal(initial.reduced, reducedMotion);
          if (!javascriptEnabled || reducedMotion) assert.equal(initial.firstOpacity, '1', `${path} content remains visible`);
          if (javascriptEnabled && !reducedMotion && path !== '/') {
            await page.waitForFunction(() => document.querySelector('.screen.is-visible'), null, { timeout: 3000 });
          }
          await page.keyboard.press('Tab');
          const skip = await page.evaluate(() => {
            const el = document.activeElement;
            return el?.classList.contains('skip-link') && el.getBoundingClientRect().top >= 0;
          });
          assert.equal(skip, true, `${path} keyboard skip link`);
          await page.keyboard.press('Enter');
          if (path === '/') await page.waitForFunction(() => scrollY > 0, null, { timeout: 3000 });
          if (javascriptEnabled && !reducedMotion) await page.waitForFunction(() => document.querySelector('.screen.is-visible'), null, { timeout: 3000 });
          await page.keyboard.press('Tab');
          const focus = await page.evaluate(() => {
            const el = document.activeElement;
            const style = getComputedStyle(el);
            return el?.tagName === 'A' && !el.classList.contains('skip-link') && style.outlineStyle !== 'none';
          });
          assert.equal(focus, true, `${path} visible keyboard focus`);
          console.log('OK', path, `${width}px`, `zoom~${scale * 100}%`, reducedMotion ? 'reduced' : 'motion', javascriptEnabled ? 'JS' : 'no-JS');
        }
        await context.close();
      }
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
