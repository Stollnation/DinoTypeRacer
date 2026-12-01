const assert = require('node:assert/strict');
const { chromium, executablePath } = require('./chrome.cjs');
const localGame = require('./local-game.cjs');

async function fittingsPage(context) {
  const page = await context.newPage();
  await page.route('**/mount-test', route => route.fulfill({
    contentType: 'text/html',
    body: '<base href="/"><canvas width="560" height="320"></canvas>',
  }));
  await page.goto('http://127.0.0.1:4187/mount-test');
  return page;
}

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath });
  try {
    const context = await browser.newContext();
    await localGame(context);
    const page = await fittingsPage(context);
    const catalog = await page.evaluate(async () => {
      const { RIDERS, MOUNT_FITS, renderMountPreview } = await import('/src/mounts.js');
      const { REWARDS } = await import('/src/adventure.js');
      const canvas = document.querySelector('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const ids = REWARDS.map(dino => dino.id);
      for (const id of ids) {
        const looks = new Set();
        for (const choice of [null, 'saddle', ...RIDERS.map(rider => rider.id)]) {
          if (!(await renderMountPreview(canvas, id, choice))) throw Error('Missing art for ' + id + '/' + choice);
          const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          const hash = await crypto.subtle.digest('SHA-256', pixels);
          looks.add(Array.from(new Uint8Array(hash)).join(','));
        }
        if (looks.size !== RIDERS.length + 2) throw Error('Indistinguishable fitting on ' + id);
      }
      return { ids, fittings: Object.keys(MOUNT_FITS), riders: RIDERS.length };
    });
    assert.deepEqual(catalog.fittings.sort(), catalog.ids.sort());
    assert.ok(catalog.ids.length >= 10);
    assert.ok(catalog.riders >= 3);

    // A slow first choice must not repaint over a later choice on the same canvas.
    const pending = await fittingsPage(context);
    const riderRequest = new Promise(resolve => pending.route('**/rider-courier.webp', resolve));
    await pending.evaluate(async () => {
      const { renderMountPreview } = await import('/src/mounts.js');
      window.firstPaint = renderMountPreview(document.querySelector('canvas'), 'fernflash', 'courier');
    });
    const route = await riderRequest;
    const later = await pending.evaluate(async () => {
      const { renderMountPreview } = await import('/src/mounts.js');
      return renderMountPreview(document.querySelector('canvas'), 'mossback', null);
    });
    assert.equal(later, true);
    await route.fallback();
    assert.equal(await pending.evaluate(() => window.firstPaint), false);
    console.log('PASS ' + catalog.ids.length + ' mounts with bare, saddle-only, and ' + catalog.riders + ' illustrated riders; stale previews are discarded.');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});

