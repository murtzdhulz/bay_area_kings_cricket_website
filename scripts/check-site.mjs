// Checks the built site before it is published (npm run build, then npm run check).
// Lists everything that is wrong and stops the publish. It doesn't visit other websites, so one being down can't block us.
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.resolve(process.argv[2] ?? path.join(root, 'dist'));
const site = 'https://bayareakings.anjuman-e-jamali.com';
const problems = [];
const problem = (where, what) => problems.push(`${where}: ${what}`);

if (!fs.existsSync(dist)) {
  console.error(`No built site at ${dist}. Run npm run build first.`);
  process.exit(1);
}

// ---------- Pages ----------
const pages = new Map();
for (const file of fs.readdirSync(dist, { recursive: true })) {
  if (file.endsWith('.html')) pages.set(`/${file.replaceAll(path.sep, '/')}`.replace(/index\.html$/, ''), fs.readFileSync(path.join(dist, file), 'utf8'));
}
const decode = (s) => s.replaceAll('&amp;', '&').replaceAll('&#38;', '&').replaceAll('&quot;', '"');
const attr = (tag, name) => {
  const found = tag.match(new RegExp(`\\s${name}(?:=(?:"([^"]*)"|'([^']*)'|([^\\s>]+)))?(?=[\\s/>])`, 'i'));
  return found ? decode(found[1] ?? found[2] ?? found[3] ?? '') : undefined;
};
const exists = (pathname) => {
  const file = path.join(dist, decodeURIComponent(pathname));
  return pathname.endsWith('/') ? fs.existsSync(path.join(file, 'index.html')) : fs.existsSync(file) && fs.statSync(file).isFile();
};

for (const [page, full] of pages) {
  if (/http-equiv="refresh"/i.test(full)) {
    // An old address that sends people on.
    const to = full.match(/url=([^"]+)"/i)?.[1];
    if (to && !exists(new URL(decode(to), site + page).pathname)) problem(page, `sends people to ${to}, which doesn't exist`);
    continue;
  }
  const html = full.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)\b([^>]*)>[\s\S]*?<\/\1>/gi, '<$1$2>');
  if (!/<title>[^<]+<\/title>/.test(html)) problem(page, 'has no title');
  const described = [...html.matchAll(/<meta\b[^>]*>/gi)].some(([tag]) => attr(tag, 'name') === 'description' && attr(tag, 'content'));
  if (!described) problem(page, 'has no description for search results');
  if (!/<h1\b/i.test(html)) problem(page, 'has no main heading');
  for (const [tag] of html.matchAll(/<(?:a|img|script|link|source|video|audio)\b[^>]*>/gi)) {
    if (/^<img/i.test(tag) && attr(tag, 'alt') === undefined) problem(page, `photo without a description: ${attr(tag, 'src')}`);
    const links = [attr(tag, 'href'), attr(tag, 'src'), ...(attr(tag, 'srcset') ?? '').split(/,\s+/).map((s) => s.trim().split(/\s/)[0])];
    for (const link of links) {
      if (!link || /^(mailto|tel|data|sms|blob):/.test(link)) continue;
      const to = new URL(link, site + page);
      if (to.origin !== site) continue;
      if (!exists(to.pathname)) problem(page, `broken link or missing file: ${link}`);
      // Links to a place on the same page. Player cards (#first-last on a team page) are opened by a script instead.
      else if (/^<a/i.test(tag) && to.hash.length > 1 && !/^\/calcup\/teams\/[^/]+\/$/.test(to.pathname)) {
        const id = decodeURIComponent(to.hash.slice(1));
        const target = pages.get(to.pathname);
        if (target && !target.includes(`id="${id}"`) && !target.includes(`id=${id}`)) problem(page, `nothing on ${to.pathname} is called #${id}`);
      }
    }
  }
}
if (pages.size < 20) problem('The site', `has only ${pages.size} pages`);

// ---------- Schedule ----------
const read = (file) => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
const raw = read('src/content/matches.json');
const matches = Array.isArray(raw) ? raw : Object.entries(raw).map(([id, m]) => ({ id, ...m }));
const teams = fs.readdirSync(path.join(root, 'src/content/teams')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
const league = matches.filter((m) => m.stage === 'League');
const minutes = (time) => {
  const [, h, m, half] = time.match(/^(\d+):(\d\d) ([AP]M)$/);
  return (Number(h) % 12) * 60 + Number(m) + (half === 'PM' ? 720 : 0);
};
for (const team of teams) {
  const opponents = league.filter((m) => [m.teamA, m.teamB].includes(team)).map((m) => (m.teamA === team ? m.teamB : m.teamA));
  if (opponents.length !== teams.length - 1 || new Set(opponents).size !== opponents.length) problem('Schedule', `${team} should play each of the other teams once`);
}
for (const m of league) for (const t of [m.teamA, m.teamB]) if (!teams.includes(t)) problem('Schedule', `match ${m.number} has an unknown team: ${t}`);
matches.forEach((m, i) => {
  for (const n of matches.slice(i + 1)) {
    if (m.date !== n.date || Math.abs(minutes(m.time) - minutes(n.time)) >= 100) continue;
    if (m.ground === n.ground) problem('Schedule', `matches ${m.number} and ${n.number} overlap on ${m.ground}`);
    const both = [m.teamA, m.teamB].find((t) => teams.includes(t) && [n.teamA, n.teamB].includes(t));
    if (both) problem('Schedule', `${both} is in matches ${m.number} and ${n.number} at the same time`);
  }
});

// ---------- League table and champion, with made-up scores ----------
const server = await createServer({ root, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true } });
try {
  const day = await server.ssrLoadModule('/src/lib/matchday.ts');
  const scores = read('src/data/scores.sample.json');
  const data = { teams: teams.map((id) => ({ id })), matches: matches.map((m) => ({ ...m, a: m.teamA, b: m.teamB })) };
  const name = (key) => key;
  const table = day.standings(data, scores);
  const points = table.reduce((n, r) => n + r.pts, 0);
  const expect = (ok, what) => ok || problem('Scores', what);
  expect(table.every((r) => r.p === teams.length - 1), 'every team should have played everyone in the league table');
  expect(points === league.length * 2, `the league table adds up to ${points} points, not ${league.length * 2}`);
  expect(table.every((r, i) => !i || table[i - 1].pts >= r.pts), 'the league table is not in order of points');
  const last = (s) => day.fillKnockouts(data, s).at(-1);
  const semi = day.fillKnockouts(data, scores).find((m) => m.id === 'sf1');
  expect(semi.a === table[1].id && semi.b === table[2].id, 'the semi-final should be 2nd against 3rd');
  expect([last(scores).a, last(scores).b].includes(table[0].id), 'the league leader should be in the final');
  expect(day.winner(scores.final) === 'a', 'the side with more runs should win the final');
  expect(day.fillKnockouts(data, {}).at(-1).a === matches.at(-1).teamA, 'the final should have no teams before the league is over');
  const tied = { ...scores.final, b: [scores.final.a[0], 7, '10'] };
  expect(day.winner(tied) === 'tie', 'a final with level scores should be a tie');
  expect(day.winner({ ...tied, winner: 'b' }) === 'b', 'a Super Over entered by hand should decide the final');
  expect(day.resultLine(last(scores), { ...tied, winner: 'b' }, name).endsWith('won the Super Over'), 'the result should say it was a Super Over');
} finally {
  await server.close();
}

if (problems.length) {
  const list = [...new Set(problems)];
  console.error(`${list.length} thing${list.length === 1 ? '' : 's'} to fix before this can be published:\n${list.map((p) => `- ${p}`).join('\n')}`);
  process.exit(1);
}
console.log(`All good: ${pages.size} pages, ${matches.length} matches, and the league table and final.`);
process.exit(0);
