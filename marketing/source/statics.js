const { chromium } = require('playwright');
(async () => { const D = process.argv[2]; const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
  for (const ad of ['1d', '2d', '3d']) { await p.goto(`file://${D}/ads.html?ad=${ad}`); await p.evaluate(() => window.ready); await p.screenshot({ path: `${D}/out/liq-ad-${ad}-4x5.png` }); }
  await b.close(); })();
