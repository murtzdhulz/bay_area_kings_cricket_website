// Builds the site and captures every page on desktop, tablet and phone, for checking it against the designs in design/.
// Used by the "Check site against design" workflow (.agents/elyx/workflows/check-site-against-design.md).
//
//   node scripts/capture-site.mjs [output folder]
//
// Writes <layer>-<width>.png and <layer>-<width>.json (the visible text, with its size and color) for each page, plus
// pages.json. Needs Google Chrome; set CHROME to its path if it isn't in /Applications.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const out = path.resolve(process.argv[2] ?? path.join(os.tmpdir(), 'compare'));
const site = path.join(out, 'site');
const base = '/';
const calcup = 'calcup/';
const widths = { desktop: 1440, tablet: 820, mobile: 390 };

// Each page and the layer that shows it in the desktop, tablet and phone overview boards.
const pages = {
  [calcup]: 'calcupOverview',
  [`${calcup}schedule/`]: 'calcupSchedule',
  [`${calcup}teams/`]: 'calcupTeams',
  [`${calcup}format/`]: 'calcupFormat',
  [`${calcup}info/`]: 'calcupInfo',
  [`${calcup}partners/`]: 'calcupPartners',
  [`${calcup}teams/giants/`]: 'teamGiants',
  [`${calcup}teams/sharks/`]: 'teamSharks',
  [`${calcup}teams/valkyries/`]: 'teamValkyries',
  [`${calcup}teams/warriors/`]: 'teamWarriors',
  [`${calcup}teams/la-royals/`]: 'teamRoyals',
  [`${calcup}teams/oc-titans/`]: 'teamTitans',
  '': 'kingsHome',
  'team/': 'kingsTeam',
  'journey/': 'kingsJourney',
  'tournaments/': 'kingsTournaments',
  'gallery/': 'kingsGallery',
  'support/': 'kingsSupport',
  'tournaments/chicago-2025/': 'storyChicago2025',
  'tournaments/houston-2026/': 'storyHouston2026',
  'tournaments/chicago-2026/': 'storyChicago2026',
  '404.html': 'notFound',
};

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const build = spawnSync('npx', ['astro', 'build', '--outDir', site], { cwd: root, encoding: 'utf8' });
if (build.status !== 0) {
  console.error(build.stdout, build.stderr);
  process.exit(1);
}

// A page with no design, or a design with no page. Astro's static redirects aren't screens.
const built = fs
  .readdirSync(site, { recursive: true })
  .filter((f) => path.basename(f) === 'index.html' || f === '404.html')
  .filter((f) => !/<meta\s+http-equiv="refresh"\s+content="0;url=/i.test(fs.readFileSync(path.join(site, f), 'utf8')))
  .map((f) => (f === '404.html' ? f : f.slice(0, -'index.html'.length).split(path.sep).join('/')));
const noDesign = built.filter((p) => !pages[p]);
const noPage = Object.keys(pages).filter((p) => !built.includes(p));

const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  let file = path.join(site, url.startsWith(base) ? url.slice(base.length) : 'missing');
  if (file.endsWith(path.sep) || url.endsWith('/')) file = path.join(file, 'index.html');
  if (!file.startsWith(site) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' }).end(fs.readFileSync(file));
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const origin = `http://127.0.0.1:${server.address().port}${base}`;

// Chrome opens only the build served above. Its own sandbox can't start inside the one Elyx runs commands in.
const profile = fs.mkdtempSync(path.join(out, 'chrome-'));
const chrome = spawn(
  process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'],
  { env: { ...process.env, MAC_CHROMIUM_TMPDIR: out }, stdio: ['ignore', 'ignore', 'pipe'] },
);
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const port = await new Promise((done, fail) => {
  let log = '';
  chrome.stderr.on('data', (d) => {
    log += d;
    const m = log.match(/DevTools listening on ws:\/\/[^:]+:(\d+)\//);
    if (m) done(m[1]);
  });
  chrome.on('error', fail);
  setTimeout(() => fail(new Error(`Chrome did not start.\n${log}`)), 20_000).unref();
});

const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((done) => (ws.onopen = done));
let id = 0;
const pending = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (!m.id) return;
  const { done, fail } = pending.get(m.id);
  pending.delete(m.id);
  if (m.error) fail(new Error(m.error.message));
  else done(m.result);
};
const send = (method, params = {}) =>
  new Promise((done, fail) => {
    pending.set(++id, { done, fail });
    ws.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async (fn) => {
  const r = await send('Runtime.evaluate', { expression: `(${fn})()`, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result.value;
};

// Runs in the page: load everything, then return its full height.
const settle = async () => {
  document.querySelectorAll('img').forEach((i) => (i.loading = 'eager'));
  const images = Promise.all([...document.images].map((i) => i.complete || new Promise((r) => (i.onload = i.onerror = r))));
  await Promise.race([Promise.all([document.fonts.ready, images]), new Promise((r) => setTimeout(r, 4000))]);
  return document.documentElement.scrollHeight;
};
// Runs in the page: every piece of text a visitor can see.
const readText = () => {
  const list = [];
  const add = (el, text, pseudo) => {
    const c = getComputedStyle(el, pseudo);
    let opacity = 1;
    for (let e = el; e; e = e.parentElement) opacity *= Number(getComputedStyle(e).opacity);
    const shown = c.textTransform === 'uppercase' ? text.toUpperCase() : text;
    // Text inside an SVG scales with the drawing.
    const scale = el instanceof SVGElement ? el.getScreenCTM().a : 1;
    list.push({ text: shown.replace(/\s+/g, ' ').trim(), size: parseFloat(c.fontSize) * scale, color: c.color, opacity: Math.round(opacity * 100) / 100, live: el.matches('[data-unit]') });
  };
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    return el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && r.width > 1 && r.height > 1;
  };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.nodeType === Node.TEXT_NODE) {
      const el = n.parentElement;
      if (n.textContent.trim() && !el.closest('script,style,select,noscript') && visible(el)) add(el, n.textContent);
    } else if (n.matches('select') && visible(n)) add(n, n.selectedOptions[0]?.textContent ?? '');
    else if (n.matches('input') && visible(n)) n.value ? add(n, n.value) : add(n, n.placeholder, '::placeholder');
  }
  return list;
};

try {
  await send('Page.enable');
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  const index = [];
  for (const [device, width] of Object.entries(widths)) {
    for (const [page, layer] of Object.entries(pages)) {
      if (noPage.includes(page)) continue;
      const size = (height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
      await size(1000);
      await send('Page.navigate', { url: origin + page });
      await wait(600);
      const height = await evaluate(settle);
      const text = await evaluate(readText);
      await size(height);
      await wait(200);
      const shot = await send('Page.captureScreenshot', { format: 'png' });
      const name = `${layer}-${width}`;
      fs.writeFileSync(path.join(out, `${name}.png`), Buffer.from(shot.data, 'base64'));
      fs.writeFileSync(path.join(out, `${name}.json`), `[\n${text.map((t) => JSON.stringify(t)).join(',\n')}\n]\n`);
      index.push({ device, page, layer, file: name, height });
    }
  }
  fs.writeFileSync(path.join(out, 'pages.json'), JSON.stringify(index));
  console.log(`Captured ${index.length} screens in ${out}`);
  if (noDesign.length) console.log(`Pages with no design: ${noDesign.join(', ')}`);
  if (noPage.length) console.log(`Designs with no page: ${noPage.join(', ')}`);
} finally {
  ws.close();
  chrome.kill();
  server.close();
}
process.exit(0);
