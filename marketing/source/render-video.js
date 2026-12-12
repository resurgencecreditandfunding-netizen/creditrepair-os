// Renders video.html frame by frame and pipes JPEG frames to ffmpeg for a crisp H.264 MP4.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const [D, spec, out, fps = '30', only] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await p.goto(`file://${D}/video.html?spec=${spec}`); await p.evaluate(() => window.ready);
  const total = await p.evaluate(() => window.TOTAL);
  if (only) { // stills for review
    for (const t of only.split(',').map(Number)) { await p.evaluate((t) => window.render(t), t); await p.screenshot({ path: `${D}/still-${spec}-${t}.png` }); }
    await b.close(); return;
  }
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', fps, '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-r', fps, out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const n = Math.round(total * Number(fps));
  for (let i = 0; i < n; i++) {
    await p.evaluate((t) => window.render(t), i / Number(fps));
    const buf = await p.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r));
  console.log(spec, `${total.toFixed(1)}s`, n, 'frames ->', out);
  await b.close();
})().catch((e) => { console.error('FAIL', e.message); process.exit(1); });
