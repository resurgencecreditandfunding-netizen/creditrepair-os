// Renders a list reel as transparent PNG frames for compositing over a clip.
const { chromium } = require('playwright');
const [D, spec, dur, outDir, fps = '30'] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto(`file://${D}/video.html?spec=${spec}&bg=none&dur=${dur}`); await p.evaluate(() => window.ready);
  const n = Math.round(Number(dur) * Number(fps));
  for (let i = 0; i < n; i++) {
    await p.evaluate((t) => window.render(t), i / Number(fps));
    await p.screenshot({ path: `${outDir}/f${String(i).padStart(4, '0')}.png`, omitBackground: true });
  }
  console.log(spec, n, 'frames'); await b.close();
})().catch((e) => { console.error('FAIL', e.message); process.exit(1); });
